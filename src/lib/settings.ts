import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { settings } from "@/db/schema";

const isDemoMode = process.env.DEMO_MODE === "true";

export async function getSetting(key: string): Promise<string | null> {
  if (isDemoMode) return null;
  const { db } = await import("@/db");

  const rows = await db
    .select()
    .from(settings)
    .where(eq(settings.key, key))
    .limit(1);

  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  if (isDemoMode) {
    throw new Error("Settings cannot be modified in demo mode");
  }
  const { db } = await import("@/db");

  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}

/** Business WhatsApp number (digits only). */
export async function getWhatsappNumber(): Promise<string> {
  let stored: string | null = null;

  // Demo mode deliberately avoids all database access.
  if (!isDemoMode) {
    try {
      stored = await getSetting("whatsapp_number");
    } catch {
      stored = null;
    }
  }

  const raw = stored !== null ? stored : (process.env.WHATSAPP_NUMBER ?? "");
  return raw.replace(/\D/g, "");
}

export async function getSiteUrl(): Promise<string> {
  const env = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (env) return env;

  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");

    if (host) {
      const proto =
        h.get("x-forwarded-proto") ??
        (host.startsWith("localhost") ? "http" : "https");

      return `${proto}://${host}`;
    }
  } catch {
    // Outside a request scope.
  }

  return "http://localhost:3000";
}

export function buildWhatsappLink(number: string, message: string): string {
  const text = encodeURIComponent(message);
  return number
    ? `https://wa.me/${number}?text=${text}`
    : `https://wa.me/?text=${text}`;
}