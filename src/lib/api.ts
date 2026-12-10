import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSession, type Session } from "@/lib/auth";

export function apiError(status: number, message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

/** CSRF defence-in-depth (cookie is also SameSite=Strict): mutating requests must carry a matching Origin. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))?.split(",")[0]?.trim();
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    if (url.host !== host) return false;
    const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    if (proto && url.protocol !== `${proto}:`) return false;
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function pgCode(e: unknown): string | undefined {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code ?? err?.cause?.code;
}

function pgConstraint(e: unknown): string | undefined {
  const err = e as { constraint?: string; cause?: { constraint?: string } };
  return err?.constraint ?? err?.cause?.constraint;
}

export function handleError(e: unknown) {
  if (e instanceof ZodError) {
    const first = e.issues[0];
    return apiError(400, first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input", e.issues);
  }
  const code = pgCode(e);
  if (code === "23505") return apiError(409, "That name or slug is already in use.");
  if (code === "23503") {
    const constraint = pgConstraint(e);
    if (constraint === "products_brand_id_brands_id_fk") {
      return apiError(400, "Selected brand does not exist. Choose an existing brand.");
    }
    if (constraint === "products_category_id_categories_id_fk") {
      return apiError(400, "Selected category does not exist. Choose an existing category or leave it empty.");
    }
    return apiError(409, "This item is still referenced by other records.");
  }
  console.error("[api]", e);
  return apiError(500, "Unexpected server error");
}

type Ctx<P> = { params: Promise<P> };

/** Wraps an admin-only route handler: origin check, session check, uniform error handling. */
export function withAdmin<P = Record<string, never>>(
  handler: (req: Request, ctx: Ctx<P>, session: Session) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      if (process.env.DEMO_MODE === "true") {
        return apiError(503, "Admin operations are unavailable in demo mode");
      }
      if (!["GET", "HEAD"].includes(req.method) && !sameOrigin(req)) {
        return apiError(403, "Cross-origin request rejected");
      }
      const session = await getSession();
      if (!session) return apiError(401, "Authentication required");
      return await handler(req, ctx, session);
    } catch (e) {
      return handleError(e);
    }
  };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ZodError([{ code: "custom", path: [], message: "Invalid JSON body" }]);
  }
}

export function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}
