/**
 * Central registry for 3D watch assets.
 *
 * `modelUrl` must point at a genuine GLB/GLTF model. The bundled model is a
 * generic, unbranded steel chronograph released under CC0 — see
 * `public/models/LICENSE.md`. It must never be presented as a specific
 * branded product.
 */

export const HERO_WATCH = {
  modelUrl: "/models/imperial-chronograph-v2.glb",
  poster: "/images/hero-watch-poster.webp",
  posterAlt:
    "Polished stainless-steel chronograph with a silver dial, three blue counters and a three-link bracelet",
  label: "The Steel Chronograph",
  detail: "41 mm · Stainless steel · Chronograph",
  credit: "3D model: Innerscene, CC0 1.0",
} as const;

export type WatchAssetMeta = {
  label: string;
  poster?: string;
  posterAlt?: string;
  credit?: string;
};

const KNOWN_ASSETS: Record<string, WatchAssetMeta> = {
  [HERO_WATCH.modelUrl]: {
    label: HERO_WATCH.label,
    poster: HERO_WATCH.poster,
    posterAlt: HERO_WATCH.posterAlt,
    credit: HERO_WATCH.credit,
  },
  "/models/imperial-chronograph.glb": {
    label: HERO_WATCH.label,
    poster: HERO_WATCH.poster,
    posterAlt: HERO_WATCH.posterAlt,
    credit: HERO_WATCH.credit,
  },
};

/** Metadata for a known licensed asset, if one is registered. */
export function getWatchAssetMeta(modelUrl: string | null | undefined): WatchAssetMeta | null {
  if (!modelUrl) return null;
  return KNOWN_ASSETS[modelUrl] ?? null;
}

/**
 * Only real, loadable model URLs should ever produce a public 3D tab.
 * The procedural development placeholder is available in development only.
 */
export function isPlayableModel(modelUrl: string | null | undefined): modelUrl is string {
  if (!modelUrl) return false;
  const value = modelUrl.trim();
  if (!value) return false;
  if (value === "dev:placeholder") return process.env.NODE_ENV !== "production";
  if (value.startsWith("/models/") || value.startsWith("/api/media/")) {
    return /\.(glb|gltf)(\?.*)?$/i.test(value);
  }
  if (/^https:\/\//i.test(value)) return /\.(glb|gltf)(\?.*)?$/i.test(value);
  return false;
}

/** Fallback image for a model: registered poster, then the product photograph. */
export function getModelPoster(
  modelUrl: string | null | undefined,
  productImage?: string | null,
): string {
  return getWatchAssetMeta(modelUrl)?.poster ?? productImage ?? HERO_WATCH.poster;
}
