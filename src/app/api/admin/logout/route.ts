import { NextResponse } from "next/server";
import { apiError, sameOrigin } from "@/lib/api";
import { destroySession } from "@/lib/auth";

export async function POST(req: Request) {
  if (process.env.DEMO_MODE === "true") {
    return apiError(503, "Admin operations are unavailable in demo mode");
  }
  if (!sameOrigin(req)) return apiError(403, "Cross-origin request rejected");
  await destroySession();
  return NextResponse.json({ ok: true });
}
