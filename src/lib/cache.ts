import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  products: "products",
  brands: "brands",
  categories: "categories",
  colors: "colors",
  settings: "settings",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * Immediately expires tagged cache entries and refreshes Next.js route caches
 * after admin mutations so both admin and storefront see changes at once.
 */
export function invalidateCache(tags: readonly CacheTag[], paths: readonly string[] = []) {
  for (const tag of tags) {
    try {
      revalidateTag(tag, { expire: 0 });
    } catch (error) {
      // Revalidation can throw outside a Next.js request context (e.g. CLI scripts).
      // Log it server-side rather than surfacing internal errors to the caller.
      console.error("[cache] failed to invalidate tag", tag, error);
    }
  }
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch (error) {
      console.error("[cache] failed to invalidate path", p, error);
    }
  }
}
