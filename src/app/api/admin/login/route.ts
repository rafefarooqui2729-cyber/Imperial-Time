import { NextResponse } from "next/server";
import { apiError, handleError, readJson, sameOrigin } from "@/lib/api";
import { createSession, verifyCredentials } from "@/lib/auth";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { loginInput } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    if (process.env.DEMO_MODE === "true") {
      return apiError(503, "Admin login is unavailable in demo mode");
    }
    if (!sameOrigin(req)) return apiError(403, "Cross-origin request rejected");
    const ipKey = `login:ip:${clientIp(req)}`;
    const ipLimit = rateLimit(ipKey, 8, 15 * 60_000);
    if (!ipLimit.ok) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfter) } },
      );
    }
    const body = loginInput.safeParse(await readJson(req));
    if (!body.success) return apiError(400, "Enter a valid email and password");
    const emailKey = `login:email:${body.data.email.toLowerCase()}`;
    const emailLimit = rateLimit(emailKey, 8, 15 * 60_000);
    if (!emailLimit.ok) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(emailLimit.retryAfter) } },
      );
    }
    const user = await verifyCredentials(body.data.email, body.data.password);
    if (!user) return apiError(401, "Invalid email or password");
    resetRateLimit(ipKey);
    resetRateLimit(emailKey);
    await createSession(user);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
