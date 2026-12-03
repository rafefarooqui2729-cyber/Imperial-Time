import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const MAX_MODEL_BYTES = 30 * 1024 * 1024;
const WIDTHS = [480, 960, 1600] as const;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);

export function uploadDir(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./storage/uploads");
}

export const MEDIA_NAME = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}(-(480|960|1600)\.webp|\.glb)$/;

export class UploadError extends Error {}

/**
 * Validates the *content* (not the client-declared type) with sharp, strips metadata,
 * auto-orients and writes optimised WebP variants. Returns the URL of the largest variant.
 */
export async function saveImage(buf: Buffer): Promise<string> {
  if (buf.length === 0) throw new UploadError("Empty file");
  if (buf.length > MAX_IMAGE_BYTES) throw new UploadError("Image exceeds the 12 MB limit");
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
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  for (const w of WIDTHS) {
    const out = await sharp(buf, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    await writeFile(path.join(dir, `${id}-${w}.webp`), out);
  }
  return `/api/media/${id}-1600.webp`;
}

export async function saveModel(buf: Buffer): Promise<string> {
  if (buf.length > MAX_MODEL_BYTES) throw new UploadError("3D model exceeds the 30 MB limit");
  // Binary glTF magic number: "glTF"
  if (buf.length < 12 || buf.subarray(0, 4).toString("ascii") !== "glTF") {
    throw new UploadError("File is not a valid binary glTF (.glb) model");
  }
  const id = randomUUID();
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${id}.glb`), buf);
  return `/api/media/${id}.glb`;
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
  for (const url of urls) {
    if (!url) continue;
    const m = url.match(/^\/api\/media\/([a-f0-9-]{36})(-1600\.webp|\.glb)$/);
    if (!m) continue;
    const names = m[2] === ".glb" ? [`${m[1]}.glb`] : WIDTHS.map((w) => `${m[1]}-${w}.webp`);
    for (const n of names) await unlink(path.join(uploadDir(), n)).catch(() => {});
  }
}
