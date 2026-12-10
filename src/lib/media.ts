import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { del, head, list, put } from "@vercel/blob";

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const MAX_MODEL_BYTES = 30 * 1024 * 1024;

/**
 * Vercel Functions cap request bodies at 4.5 MB. Larger files are uploaded
 * straight from the browser to Blob and then finalised on the server.
 */
export const DIRECT_UPLOAD_THRESHOLD = 4 * 1024 * 1024;
export const TEMP_UPLOAD_PREFIX = "tmp/";
export const TEMP_UPLOAD_MAX_AGE_MS = 60 * 60 * 1000;

const WIDTHS = [480, 960, 1600] as const;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);

const BLOB_HOST = /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/;
const BLOB_URL =
  /^(https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/media\/[a-f0-9-]{36})(-(?:480|960|1600)\.webp|\.glb)$/;
const LOCAL_URL = /^(\/api\/media\/[a-f0-9-]{36})(-(?:480|960|1600)\.webp|\.glb)$/;
const TEMP_PATHNAME = /^tmp\/(image|model)\/[a-f0-9-]{36}\.(jpg|jpeg|png|webp|avif|glb)$/;

const IMAGE_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
const MODEL_CONTENT_TYPES = ["model/gltf-binary", "application/octet-stream"] as const;

export function uploadDir(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./storage/uploads");
}

export const MEDIA_NAME = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}(-(480|960|1600)\.webp|\.glb)$/;

export class UploadError extends Error {
  constructor(
    message: string,
    readonly status = 415,
  ) {
    super(message);
  }
}

/** True when a Blob store credential is available (static token or Vercel OIDC). */
export function blobStoreConfigured(): boolean {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) return true;
  return Boolean(process.env.BLOB_STORE_ID?.trim() && process.env.VERCEL_OIDC_TOKEN?.trim());
}

/**
 * Browser uploads exchange a token with the server, which requires the static
 * read-write token. OIDC alone can read/write from the server but cannot mint
 * client tokens.
 */
export function clientUploadConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export function allowedContentTypes(kind: "image" | "model"): string[] {
  return kind === "model" ? [...MODEL_CONTENT_TYPES] : [...IMAGE_CONTENT_TYPES];
}

/** True for media URLs this application owns and may delete. */
export function isManagedMediaUrl(url: string): boolean {
  return LOCAL_URL.test(url) || BLOB_URL.test(url);
}

/** True for a temporary direct-upload pathname. */
export function isTempPathname(pathname: string): boolean {
  return TEMP_PATHNAME.test(pathname);
}

function variantNames(kindSuffix: string): string[] {
  return kindSuffix === ".glb" ? [] : WIDTHS.map((w) => `-${w}.webp`);
}

/**
 * Validates the *content* (not the client-declared type) with sharp, strips metadata,
 * auto-orients and writes optimised WebP variants. Returns the URL of the largest variant.
 */
export async function saveImage(buf: Buffer): Promise<string> {
  if (buf.length === 0) throw new UploadError("Empty file");
  if (buf.length > MAX_IMAGE_BYTES) throw new UploadError("Image exceeds the 12 MB limit", 413);
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(buf, { limitInputPixels: 80_000_000 }).metadata();
  } catch {
    throw new UploadError("File is not a valid image");
  }
  if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) {
    throw new UploadError("Only JPEG, PNG, WebP and AVIF images are allowed");
  }
  const id = randomUUID();
  const variants: { width: number; data: Buffer }[] = [];
  for (const width of WIDTHS) {
    const data = await sharp(buf, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    variants.push({ width, data });
  }

  if (blobStoreConfigured()) {
    const uploaded = await Promise.all(
      variants.map((v) =>
        put(`media/${id}-${v.width}.webp`, v.data, {
          access: "public",
          addRandomSuffix: false,
          contentType: "image/webp",
          cacheControlMaxAge: 31_536_000,
        }),
      ),
    );
    return uploaded[uploaded.length - 1].url;
  }

  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  for (const v of variants) {
    await writeFile(path.join(dir, `${id}-${v.width}.webp`), v.data);
  }
  return `/api/media/${id}-1600.webp`;
}

export async function saveModel(buf: Buffer): Promise<string> {
  if (buf.length > MAX_MODEL_BYTES) throw new UploadError("3D model exceeds the 30 MB limit", 413);
  // Binary glTF magic number: "glTF"
  if (buf.length < 12 || buf.subarray(0, 4).toString("ascii") !== "glTF") {
    throw new UploadError("File is not a valid binary glTF (.glb) model");
  }
  const id = randomUUID();

  if (blobStoreConfigured()) {
    const blob = await put(`media/${id}.glb`, buf, {
      access: "public",
      addRandomSuffix: false,
      contentType: "model/gltf-binary",
      cacheControlMaxAge: 31_536_000,
    });
    return blob.url;
  }

  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${id}.glb`), buf);
  return `/api/media/${id}.glb`;
}

/**
 * Downloads a browser-uploaded temporary blob, validates and optimises its
 * content server-side, stores the final media, and always removes the temp copy.
 */
export async function finalizeClientUpload(tempUrl: string, kind: "image" | "model"): Promise<string> {
  let parsed: URL;
  try {
    parsed = new URL(tempUrl);
  } catch {
    throw new UploadError("Invalid upload URL", 400);
  }
  if (parsed.protocol !== "https:" || !BLOB_HOST.test(parsed.hostname)) {
    throw new UploadError("Invalid upload URL", 400);
  }
  if (!blobStoreConfigured()) throw new UploadError("Blob storage is not configured", 503);

  let meta: Awaited<ReturnType<typeof head>>;
  try {
    meta = await head(tempUrl);
  } catch {
    throw new UploadError("Uploaded file was not found or has expired", 400);
  }
  if (!TEMP_PATHNAME.test(meta.pathname)) throw new UploadError("Invalid temporary upload path", 400);
  if (meta.pathname.startsWith("tmp/model/") !== (kind === "model")) {
    throw new UploadError("Upload type mismatch", 400);
  }
  const max = kind === "model" ? MAX_MODEL_BYTES : MAX_IMAGE_BYTES;
  if (meta.size > max) {
    await del(tempUrl).catch(() => {});
    throw new UploadError(`File exceeds the ${Math.round(max / 1024 / 1024)} MB limit`, 413);
  }

  const res = await fetch(meta.url, { cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) {
    await del(tempUrl).catch(() => {});
    throw new UploadError("Could not read the uploaded file", 400);
  }
  try {
    const buf = Buffer.from(await res.arrayBuffer());
    return kind === "model" ? await saveModel(buf) : await saveImage(buf);
  } finally {
    await del(tempUrl).catch(() => {});
  }
}

/** Removes abandoned temporary browser uploads older than one hour. */
let lastCleanupAt = 0;

export async function cleanupStaleTempUploads(): Promise<void> {
  if (!blobStoreConfigured()) return;
  const now = Date.now();
  if (now - lastCleanupAt < 10 * 60 * 1000) return;
  lastCleanupAt = now;
  try {
    let cursor: string | undefined;
    for (let page = 0; page < 5; page++) {
      const result = await list({ prefix: TEMP_UPLOAD_PREFIX, limit: 100, cursor });
      const stale = result.blobs
        .filter((b) => now - new Date(b.uploadedAt).getTime() > TEMP_UPLOAD_MAX_AGE_MS)
        .map((b) => b.url);
      if (stale.length > 0) await del(stale);
      if (!result.hasMore || !result.cursor) break;
      cursor = result.cursor;
    }
  } catch (e) {
    console.error("[media] temporary upload cleanup failed", e);
  }
}

export async function readMedia(name: string): Promise<Buffer | null> {
  if (!MEDIA_NAME.test(name)) return null;
  try {
    return await readFile(path.join(uploadDir(), name));
  } catch {
    return null;
  }
}

/** Best-effort removal of uploaded files for the given media URLs. */
export async function deleteMediaUrls(urls: (string | null | undefined)[]) {
  const localNames: string[] = [];
  const blobUrls: string[] = [];

  for (const url of urls) {
    if (!url) continue;
    const local = url.match(LOCAL_URL);
    if (local) {
      if (local[2] === ".glb") localNames.push(`${local[1].slice("/api/media/".length)}.glb`);
      else {
        const id = local[1].slice("/api/media/".length);
        for (const suffix of variantNames(local[2])) localNames.push(`${id}${suffix}`);
      }
      continue;
    }
    const blob = url.match(BLOB_URL);
    if (blob) {
      if (blob[2] === ".glb") blobUrls.push(`${blob[1]}.glb`);
      else {
        for (const suffix of variantNames(blob[2])) blobUrls.push(`${blob[1]}${suffix}`);
      }
    }
  }

  for (const name of localNames) await unlink(path.join(uploadDir(), name)).catch(() => {});
  if (blobUrls.length > 0) await del(blobUrls).catch(() => {});
}
