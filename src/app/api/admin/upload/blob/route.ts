import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { apiError, sameOrigin } from "@/lib/api";
import { getSession } from "@/lib/auth";
import {
  allowedContentTypes,
  cleanupStaleTempUploads,
  clientUploadConfigured,
  isTempPathname,
  MAX_IMAGE_BYTES,
  MAX_MODEL_BYTES,
} from "@/lib/media";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * Issues short-lived client tokens so the browser can upload large files
 * directly to Vercel Blob. Called by `upload()` from `@vercel/blob/client`.
 */
export async function POST(req: Request) {
  if (process.env.DEMO_MODE === "true") return apiError(503, "Admin operations are unavailable in demo mode");
  if (!sameOrigin(req)) return apiError(403, "Cross-origin request rejected");

  const session = await getSession();
  if (!session) return apiError(401, "Authentication required");
  if (!clientUploadConfigured()) {
    return apiError(503, "Large uploads are not configured. Add BLOB_READ_WRITE_TOKEN to the environment.");
  }

  const limit = rateLimit(`upload:${session.id}`, 60, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: HandleUploadBody;
  try {
    body = (await req.json()) as HandleUploadBody;
  } catch {
    return apiError(400, "Invalid JSON body");
  }

  try {
    await cleanupStaleTempUploads();
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!isTempPathname(pathname)) throw new Error("Invalid upload path");
        const kind = pathname.startsWith("tmp/model/") ? "model" : "image";
        if (kind === "model" && !pathname.endsWith(".glb")) throw new Error("3D models must be .glb files");
        if (kind === "image" && pathname.endsWith(".glb")) throw new Error("Invalid image path");
        return {
          allowedContentTypes: allowedContentTypes(kind),
          maximumSizeInBytes: kind === "model" ? MAX_MODEL_BYTES : MAX_IMAGE_BYTES,
          addRandomSuffix: false,
          tokenPayload: JSON.stringify({ adminId: session.id, kind }),
        };
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    return apiError(400, e instanceof Error ? e.message : "Upload rejected");
  }
}
