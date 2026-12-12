import "server-only";
import { cache } from "react";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { adminUsers, settings } from "@/db/schema";
import { getSetting } from "@/lib/settings";

const COOKIE = "itl_admin";
const MAX_AGE = 60 * 60 * 8; // 8 hours

let cachedSecret: Uint8Array | null = null;

async function getSecret(): Promise<Uint8Array> {
  if (process.env.DEMO_MODE === "true") {
    throw new Error("Admin session signing is disabled in demo mode");
  }
  if (cachedSecret) return cachedSecret;
  let secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    secret = (await getSetting("session_secret")) ?? undefined;
    if (!secret) {
      const { db } = await import("@/db");
      await db
        .insert(settings)
        .values({ key: "session_secret", value: randomBytes(48).toString("hex") })
        .onConflictDoNothing();
      secret = (await getSetting("session_secret")) ?? undefined;
    }
  }
  if (!secret) throw new Error("Unable to obtain session secret");
  cachedSecret = new TextEncoder().encode(secret);
  return cachedSecret;
}

// Pre-computed hash used to keep response timing similar when the user does not exist.
const DUMMY_HASH = bcrypt.hashSync("not-the-password", 12);

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD env vars if none exists. */
async function bootstrapAdmin() {
  if (process.env.DEMO_MODE === "true") return;
  const { db } = await import("@/db");
  const emailRaw = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const email = emailRaw?.trim().toLowerCase();

  // No bootstrap configured: normal runtime path.
  if (!emailRaw && !password) return;

  // Partial or invalid configuration must fail loudly instead of being silently ignored.
  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must both be set when admin bootstrap is configured");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL must be a valid email address");
  }
  if (password.length < 10) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters");
  }

  const existing = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
  if (existing.length) return;
  await db
    .insert(adminUsers)
    .values({ email, passwordHash: await hashPassword(password) })
    .onConflictDoNothing();
}

export async function verifyCredentials(email: string, password: string) {
  if (process.env.DEMO_MODE === "true") return null;
  const { db } = await import("@/db");
  await bootstrapAdmin();
  const rows = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email.trim().toLowerCase()))
    .limit(1);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  return user && ok ? user : null;
}

export async function createSession(user: { id: number; email: string }) {
  if (process.env.DEMO_MODE === "true") {
    throw new Error("Admin sessions are disabled in demo mode");
  }
  const token = await new SignJWT({ email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(await getSecret());
  const h = await headers();
  const secure = (h.get("x-forwarded-proto") ?? "").includes("https") || process.env.COOKIE_SECURE === "true";
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export type Session = { id: number; email: string };

export const getSession = cache(async (): Promise<Session | null> => {
  if (process.env.DEMO_MODE === "true") return null;
  const { db } = await import("@/db");
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await getSecret(), { algorithms: ["HS256"] });
    const id = Number(payload.sub);
    if (!Number.isInteger(id)) return null;
    const rows = await db
      .select({ id: adminUsers.id, email: adminUsers.email })
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);
    return rows[0] ?? null;
  } catch {
    return null;
  }
});

/** For server components / pages inside /admin. */
export async function requireAdminPage(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  return s;
}
