import { NextResponse } from "next/server";
import { apiError, withAdmin } from "@/lib/api";
import { MAX_IMAGE_BYTES, MAX_MODEL_BYTES, saveImage, saveModel, UploadError } from "@/lib/media";

export const runtime = "nodejs";

export const POST = withAdmin(async (req) => {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return apiError(400, "Expected multipart form data");
  }
  const file = form.get("file");
  const kind = form.get("kind") === "model" ? "model" : "image";
  if (!(file instanceof File)) return apiError(400, "No file provided");
  const limit = kind === "model" ? MAX_MODEL_BYTES : MAX_IMAGE_BYTES;
  if (file.size > limit) return apiError(413, `File exceeds the ${Math.round(limit / 1024 / 1024)} MB limit`);
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const url = kind === "model" ? await saveModel(buf) : await saveImage(buf);
    return NextResponse.json({ url }, { status: 201 });
  } catch (e) {
    if (e instanceof UploadError) return apiError(415, e.message);
    throw e;
  }
});
