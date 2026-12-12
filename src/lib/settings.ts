import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { settings } from "@/db/schema";
import { CACHE_TAGS, invalidateCache } from "@/lib/cache";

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

export type SiteSettings = {
  /** Digits only, international format. */
  whatsappNumber: string;
  contactEmail: string;
  instagramUrl: string;
  facebookUrl: string;
  seoDescription: string;
  heroIntro: string;
};

const DEFAULT_SEO_DESCRIPTION =
  "An exceptional collection of timepieces for those who appreciate precision, design, and timeless craftsmanship. Enquire and order via WhatsApp.";
const DEFAULT_HERO_INTRO =
  "An exceptional collection of timepieces for those who appreciate precision, design, and timeless craftsmanship.";

const SETTING_KEYS = {
  whatsapp_number: "whatsappNumber",
  contact_email: "contactEmail",
  instagram_url: "instagramUrl",
  facebook_url: "facebookUrl",
  seo_description: "seoDescription",
  hero_intro: "heroIntro",
} as const;

type SettingKey = keyof typeof SETTING_KEYS;

function defaults(): SiteSettings {
  return {
    whatsappNumber: (process.env.WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),
    contactEmail: (process.env.CONTACT_EMAIL ?? "").trim(),
    instagramUrl: "",
    facebookUrl: "",
    seoDescription: DEFAULT_SEO_DESCRIPTION,
    heroIntro: DEFAULT_HERO_INTRO,
  };
}

const loadCachedSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const result = defaults();
    if (isDemoMode) return result;

    try {
      const { db } = await import("@/db");
      const rows = await db
        .select({ key: settings.key, value: settings.value })
        .from(settings)
        .where(inArray(settings.key, Object.keys(SETTING_KEYS) as SettingKey[]));

      for (const row of rows) {
        const field = SETTING_KEYS[row.key as SettingKey];
        if (!field) continue;
        if (row.key === "whatsapp_number") result.whatsappNumber = row.value.replace(/\D/g, "");
        else if (row.key === "seo_description") result.seoDescription = row.value.trim() || DEFAULT_SEO_DESCRIPTION;
        else if (row.key === "hero_intro") result.heroIntro = row.value.trim() || DEFAULT_HERO_INTRO;
        else result[field] = row.value.trim();
      }
    } catch {
      // Keep environment defaults; the catalogue shows its own connection error.
    }

    return result;
  },
  ["site-settings"],
  { tags: [CACHE_TAGS.settings], revalidate: 300 },
);

/**
 * All public-site settings in one per-request + cross-request cached query.
 * Database failures fall back to environment defaults so the storefront stays
 * readable while the catalogue itself still surfaces its own error state.
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (isDemoMode) return defaults();
  return loadCachedSettings();
});

/** Persist the complete settings form in a single transaction. */
export async function saveSiteSettings(input: {
  whatsappNumber: string;
  contactEmail: string;
  instagramUrl: string;
  facebookUrl: string;
  seoDescription: string;
  heroIntro: string;
}): Promise<void> {
  if (isDemoMode) throw new Error("Settings cannot be modified in demo mode");
  const { db } = await import("@/db");

  const rows: { key: SettingKey; value: string }[] = [
    { key: "whatsapp_number", value: input.whatsappNumber },
    { key: "contact_email", value: input.contactEmail },
    { key: "instagram_url", value: input.instagramUrl },
    { key: "facebook_url", value: input.facebookUrl },
    { key: "seo_description", value: input.seoDescription },
    { key: "hero_intro", value: input.heroIntro },
  ];

  await db.transaction(async (tx) => {
    for (const row of rows) {
      await tx
        .insert(settings)
        .values({ key: row.key, value: row.value })
        .onConflictDoUpdate({ target: settings.key, set: { value: row.value } });
    }
  });
  invalidateCache([CACHE_TAGS.settings], ["/", "/contact", "/admin/settings", "/admin/dashboard"]);
}

/** Business WhatsApp number (digits only). */
export async function getWhatsappNumber(): Promise<string> {
  return (await getSiteSettings()).whatsappNumber;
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

import { buildWhatsappLink } from "@/lib/utils";

export { buildWhatsappLink };
