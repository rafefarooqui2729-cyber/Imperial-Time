import { NextResponse } from "next/server";
import { apiError, withAdmin } from "@/lib/api";
import {
  blobStoreConfigured,
  clientUploadConfigured,
  DIRECT_UPLOAD_THRESHOLD,
  MAX_IMAGE_BYTES,
  MAX_MODEL_BYTES,
  saveImage,
  saveModel,
  UploadError,
} from "@/lib/media";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Tells the admin UI whether uploads go through the function or straight to Blob. */
export const GET = withAdmin(async () => {
  return NextResponse.json({
    mode: blobStoreConfigured() ? "blob" : "filesystem",
    clientUploads: clientUploadConfigured(),
    threshold: DIRECT_UPLOAD_THRESHOLD,
  });
});

export const POST = withAdmin(async (req, _ctx, session) => {
  const limit = rateLimit(`upload:${session.id}`, 60, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return apiError(400, "Expected multipart form data");
  }
  const file = form.get("file");
  const kind = form.get("kind") === "model" ? "model" : "image";
  if (!(file instanceof File)) return apiError(400, "No file provided");
  const max = kind === "model" ? MAX_MODEL_BYTES : MAX_IMAGE_BYTES;
  if (file.size > max) return apiError(413, `File exceeds the ${Math.round(max / 1024 / 1024)} MB limit`);
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const url = kind === "model" ? await saveModel(buf) : await saveImage(buf);
    return NextResponse.json({ url }, { status: 201 });
  } catch (e) {
    if (e instanceof UploadError) return apiError(e.status, e.message);
    throw e;
  }
});
