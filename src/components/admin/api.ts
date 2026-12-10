import { upload } from "@vercel/blob/client";

export async function apiRequest<T = unknown>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data: { error?: string } | null = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (res.status === 401 && typeof window !== "undefined") {
    window.location.replace(new URL("/admin/login", window.location.origin).toString());
  }
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`);
  return data as T;
}

type UploadKind = "image" | "model";

type UploadConfig = {
  mode: "blob" | "filesystem";
  clientUploads: boolean;
  threshold: number;
};

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_MODEL_BYTES = 30 * 1024 * 1024;
const MULTIPART_THRESHOLD = 8 * 1024 * 1024;

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const IMAGE_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

let configPromise: Promise<UploadConfig> | null = null;

function redirectToLogin() {
  if (typeof window !== "undefined") {
    window.location.replace(new URL("/admin/login", window.location.origin).toString());
  }
}

async function fetchUploadConfig(): Promise<UploadConfig> {
  const res = await fetch("/api/admin/upload", { cache: "no-store" });
  const data = (await res.json().catch(() => null)) as (Partial<UploadConfig> & { error?: string }) | null;
  if (res.status === 401) {
    redirectToLogin();
    throw new Error("Authentication required");
  }
  if (!res.ok || (data?.mode !== "blob" && data?.mode !== "filesystem")) {
    throw new Error(data?.error ?? "Could not prepare uploads");
  }
  return {
    mode: data.mode,
    clientUploads: Boolean(data.clientUploads),
    threshold: typeof data.threshold === "number" ? data.threshold : 4 * 1024 * 1024,
  };
}

function uploadConfig(): Promise<UploadConfig> {
  if (!configPromise) {
    configPromise = fetchUploadConfig().catch((e) => {
      configPromise = null;
      throw e;
    });
  }
  return configPromise;
}

function extensionFor(file: File, kind: UploadKind): string {
  if (kind === "model") return "glb";
  const byType = IMAGE_EXTENSIONS[file.type];
  if (byType) return byType;
  const byName = file.name.toLowerCase().match(/\.(jpe?g|png|webp|avif)$/);
  if (byName) return byName[1] === "jpeg" ? "jpg" : byName[1];
  throw new Error("Only JPEG, PNG, WebP and AVIF images are allowed");
}

/** `crypto.randomUUID` is unavailable in insecure contexts (e.g. LAN dev origins). */
function randomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function readUrl(res: Response): Promise<string> {
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (res.status === 401) {
    redirectToLogin();
    throw new Error("Authentication required");
  }
  if (!res.ok) throw new Error(data.error ?? "Upload failed");
  if (!data.url) throw new Error("Upload did not return a file URL");
  return data.url;
}

/** Upload an image or GLB through the authenticated admin endpoints. */
export async function uploadFile(file: File, kind: UploadKind): Promise<string> {
  const limit = kind === "model" ? MAX_MODEL_BYTES : MAX_IMAGE_BYTES;
  if (file.size > limit) {
    throw new Error(`${file.name} exceeds the ${Math.round(limit / 1024 / 1024)} MB limit`);
  }

  const config = await uploadConfig();

  // Large files bypass the 4.5 MB function limit by going straight to Blob.
  if (config.mode === "blob" && file.size > config.threshold) {
    if (!config.clientUploads) {
      throw new Error("Large uploads are not configured. Add BLOB_READ_WRITE_TOKEN to the environment.");
    }
    const extension = extensionFor(file, kind);
    const pathname = `tmp/${kind}/${randomId()}.${extension}`;
    const contentType = kind === "model" ? "model/gltf-binary" : file.type || IMAGE_MIME[extension];
    let blobUrl: string;
    try {
      const blob = await upload(pathname, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload/blob",
        clientPayload: kind,
        contentType,
        multipart: file.size > MULTIPART_THRESHOLD,
      });
      blobUrl = blob.url;
    } catch (e) {
      throw new Error(e instanceof Error ? e.message : "Upload failed");
    }
    const res = await fetch("/api/admin/upload/finalize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: blobUrl, kind }),
    });
    return readUrl(res);
  }

  const fd = new FormData();
  fd.set("file", file);
  fd.set("kind", kind);
  return readUrl(await fetch("/api/admin/upload", { method: "POST", body: fd }));
}
