import { NextResponse } from "next/server";
import { apiError, readJson, withAdmin } from "@/lib/api";
import { finalizeClientUpload, UploadError } from "@/lib/media";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * After a browser uploads a large file straight to Blob, the client sends the
 * temporary URL here. The file is re-validated and optimised server-side, then
 * the temporary copy is deleted.
 */
export const POST = withAdmin(async (req, _ctx, session) => {
  const limit = rateLimit(`upload:${session.id}`, 60, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let payload: unknown;
  try {
    payload = await readJson(req);
  } catch {
    return apiError(400, "Invalid JSON body");
  }
  const { url, kind } = (payload ?? {}) as { url?: unknown; kind?: unknown };
  if (typeof url !== "string" || url.length > 1000 || (kind !== "image" && kind !== "model")) {
    return apiError(400, "Expected a temporary upload URL and a valid kind");
  }

  try {
    const finalUrl = await finalizeClientUpload(url, kind);
    return NextResponse.json({ url: finalUrl }, { status: 201 });
  } catch (e) {
    if (e instanceof UploadError) return apiError(e.status, e.message);
    throw e;
  }
});
