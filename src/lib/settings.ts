import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { settings } from "@/db/schema";

export async function getSetting(key: string): Promise<string | null> {
  const rows = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}

/** Business WhatsApp number (digits only). DB setting wins over env. Empty string = not configured. */
export async function getWhatsappNumber(): Promise<string> {
  let stored: string | null = null;
  try {
    stored = await getSetting("whatsapp_number");
  } catch {
    stored = null;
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
      const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch {
    // outside a request scope
  }
  return "http://localhost:3000";
}

export function buildWhatsappLink(number: string, message: string): string {
  const text = encodeURIComponent(message);
  return number ? `https://wa.me/${number}?text=${text}` : `https://wa.me/?text=${text}`;
}
