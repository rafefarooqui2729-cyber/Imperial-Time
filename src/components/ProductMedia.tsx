"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Box, ChevronLeft, ChevronRight, Images } from "lucide-react";
import type { ColorOption } from "@/lib/colors";
import { imageSrcSet, resolveColorImageUrl } from "@/lib/utils";
import WatchLoader from "@/components/loading/WatchLoader";
import { HERO_WATCH, getModelPoster, getWatchAssetMeta, isPlayableModel } from "@/lib/watch-assets";
import SmoothImageCrossfade from "./SmoothImageCrossfade";

const loadProductViewer = () => import("./three/ProductViewer");

const ProductViewer = dynamic(loadProductViewer, {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[22rem] place-items-center bg-[radial-gradient(ellipse_at_50%_40%,#3a1a21_0%,#1b1a19_70%)] text-ivory">
      <WatchLoader variant="product" label="Preparing 3D viewer" />
    </div>
  ),
});

const DETAIL_IMAGE_SIZES = "(min-width: 1024px) 50vw, 100vw";

function preloadResponsiveImage(url: string) {
  if (typeof window === "undefined" || !url) return;
  const img = new window.Image();
  const srcSet = imageSrcSet(url);
  if (srcSet) {
    img.sizes = DETAIL_IMAGE_SIZES;
    img.srcset = srcSet;
  }
  img.src = url;
}

export default function ProductMedia({
  name,
  images,
  model3d,
  preferredImage,
  colors = [],
  activeColorSlug = null,
  colorImages = {},
  onSelectColor,
}: {
  name: string;
  images: string[];
  model3d: string | null;
  preferredImage?: string;
  colors?: readonly ColorOption[];
  activeColorSlug?: string | null;
  colorImages?: Readonly<Record<string, string>>;
  onSelectColor?: (slug: string) => void;
}) {
  const [view, setView] = useState<"photo" | "3d">("photo");
  const [opened3d, setOpened3d] = useState(false);
  const selectionKey = `${activeColorSlug ?? ""}::${preferredImage ?? ""}`;
  const [manualPick, setManualPick] = useState<{ forKey: string; url: string } | null>(null);
  const photoTabRef = useRef<HTMLButtonElement>(null);
  const threeDTabRef = useRef<HTMLButtonElement>(null);
  const swipeStageRef = useRef<HTMLDivElement>(null);
  const prefetched3dRef = useRef(false);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastDx: number;
    startTime: number;
    lock: "h" | "v" | null;
  } | null>(null);

  const galleryImages =
    preferredImage && !images.includes(preferredImage) ? [preferredImage, ...images] : images;
  const current =
    manualPick && manualPick.forKey === selectionKey && galleryImages.includes(manualPick.url)
      ? manualPick.url
      : preferredImage && galleryImages.includes(preferredImage)
        ? preferredImage
        : galleryImages[0];
  const index = current ? Math.max(0, galleryImages.indexOf(current)) : 0;

  const playable = isPlayableModel(model3d);
  const meta = getWatchAssetMeta(model3d);
  const poster = getModelPoster(model3d, images[0]);
  const note =
    model3d === HERO_WATCH.modelUrl
      ? "Studio model — a generic chronograph, not an exact representation of this piece."
      : undefined;

  const viewer = view === "3d" && playable;
  const activeColorIndex = Math.max(
    0,
    colors.findIndex((c) => c.slug === activeColorSlug),
  );
  const activeColor = colors[activeColorIndex] ?? null;
  const canSwipeColors = !viewer && colors.length > 1 && Boolean(onSelectColor);

  const stepColor = useCallback(
    (delta: -1 | 1) => {
      if (!onSelectColor || colors.length <= 1) return;
      const nextIndex = (activeColorIndex + delta + colors.length) % colors.length;
      const target = colors[nextIndex];
      if (target) onSelectColor(target.slug);
    },
    [activeColorIndex, colors, onSelectColor],
  );

  const prefetch3d = useCallback(() => {
    if (!playable || !model3d || prefetched3dRef.current) return;
    prefetched3dRef.current = true;
    void loadProductViewer();
    if (model3d !== "dev:placeholder") {
      void import("@react-three/drei").then(({ useGLTF }) => {
        useGLTF.preload(model3d);
      });
    }
  }, [model3d, playable]);

  // Warm adjacent colour images immediately and the remaining ones during idle
  // so horizontal colour swiping never stalls or flickers.
  useEffect(() => {
    if (viewer || colors.length <= 1) return;
    const prevColor = colors[(activeColorIndex - 1 + colors.length) % colors.length];
    const nextColor = colors[(activeColorIndex + 1) % colors.length];
    const immediateUrls = new Set<string>();
    for (const c of [prevColor, nextColor]) {
      const u = resolveColorImageUrl(images, colorImages, c?.slug);
      if (u && u !== current) immediateUrls.add(u);
    }
    for (const u of immediateUrls) preloadResponsiveImage(u);

    const restUrls = colors
      .map((c) => resolveColorImageUrl(images, colorImages, c.slug))
      .filter((u): u is string => Boolean(u && u !== current && !immediateUrls.has(u)));
    if (restUrls.length === 0) return;

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId = 0;
    const timer = window.setTimeout(() => {
      const run = () => {
        for (const u of restUrls) preloadResponsiveImage(u);
      };
      if (typeof w.requestIdleCallback === "function") {
        idleId = w.requestIdleCallback(run, { timeout: 800 });
      } else {
        run();
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      if (idleId && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
    };
  }, [activeColorIndex, colorImages, colors, current, images, viewer]);

  const openView = (next: "photo" | "3d") => {
    if (next === "3d") setOpened3d(true);
    setView(next);
  };

  const onTabKey = (e: React.KeyboardEvent) => {
    let next: "photo" | "3d" | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") next = view === "photo" ? "3d" : "photo";
    else if (e.key === "Home") next = "photo";
    else if (e.key === "End") next = "3d";
    if (!next) return;
    e.preventDefault();
    openView(next);
    (next === "photo" ? photoTabRef : threeDTabRef).current?.focus();
  };

  const resetSwipeTransform = (animate = true) => {
    const stage = swipeStageRef.current;
    if (!stage) return;
    stage.style.transition = animate
      ? "transform 180ms cubic-bezier(0.2, 0.7, 0.2, 1)"
      : "none";
    stage.style.transform = "translate3d(0, 0, 0)";
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canSwipeColors) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest("button, a, input, select, textarea")) return;
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastDx: 0,
      startTime: performance.now(),
      lock: null,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId || g.lock === "v") return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    g.lastDx = dx;

    if (g.lock === null) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.05) {
        g.lock = "v";
        gestureRef.current = null;
        return;
      }
      g.lock = "h";
      if (e.pointerType !== "touch") {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events.
        }
      }
    }

    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && swipeStageRef.current) {
      const damped = Math.max(-72, Math.min(72, dx * 0.45));
      swipeStageRef.current.style.transition = "none";
      swipeStageRef.current.style.transform = `translate3d(${damped}px, 0, 0)`;
    }
  };

  const finishSwipe = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = Number.isFinite(e.clientX) && e.clientX !== 0 ? e.clientX - g.startX : g.lastDx;
    const lock = g.lock;
    const elapsed = Math.max(1, performance.now() - g.startTime);
    gestureRef.current = null;
    resetSwipeTransform(true);

    if (cancelled || lock !== "h") return;
    const velocity = Math.abs(dx) / elapsed;
    if (Math.abs(dx) >= 36 || (Math.abs(dx) >= 18 && velocity >= 0.35)) {
      stepColor(dx < 0 ? 1 : -1);
    }
  };

  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!canSwipeColors) return;
    if ((e.target as HTMLElement | null)?.closest("button, a")) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepColor(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepColor(1);
    }
  };

  return (
    <div>
      {playable && model3d && (
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Product media">
          {(
            [
              ["photo", "Photographs", Images, photoTabRef],
              ["3d", "3D view", Box, threeDTabRef],
            ] as const
          ).map(([key, label, Icon, tabRef]) => (
            <button
              key={key}
              ref={tabRef}
              id={`media-tab-${key}`}
              role="tab"
              type="button"
              aria-selected={view === key}
              aria-controls="media-panel"
              tabIndex={view === key ? 0 : -1}
              onClick={() => openView(key)}
              onMouseEnter={key === "3d" ? prefetch3d : undefined}
              onFocus={key === "3d" ? prefetch3d : undefined}
              onKeyDown={onTabKey}
              className={`btn min-h-11 gap-2 px-5 ${view === key ? "btn-solid" : "btn-line"}`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      )}

      <div
        id="media-panel"
        role={playable ? "tabpanel" : undefined}
        aria-labelledby={playable ? `media-tab-${view}` : undefined}
        aria-roledescription={canSwipeColors ? "colour gallery" : undefined}
        tabIndex={canSwipeColors ? 0 : undefined}
        onKeyDown={onPanelKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => finishSwipe(e, false)}
        onPointerCancel={(e) => finishSwipe(e, true)}
        style={canSwipeColors ? { touchAction: "pan-y" } : undefined}
        className={`relative aspect-[4/5] w-full overflow-hidden bg-bone sm:aspect-square lg:aspect-[4/5] ${
          canSwipeColors ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        {opened3d && playable && model3d && (
          <div className={viewer ? "h-full w-full" : "hidden"} aria-hidden={!viewer}>
            <ProductViewer
              modelUrl={model3d}
              name={name}
              poster={poster}
              note={note}
              credit={meta?.credit}
              active={viewer}
            />
          </div>
        )}

        {!viewer && (
          <div ref={swipeStageRef} className="h-full w-full">
            {current ? (
              <SmoothImageCrossfade
                src={current}
                srcSet={imageSrcSet(current)}
                sizes={DETAIL_IMAGE_SIZES}
                alt={`${name}${activeColor ? ` in ${activeColor.name}` : ""} — view ${index + 1} of ${galleryImages.length}`}
                loading="eager"
                fetchPriority="high"
              />
            ) : (
              <div className="grid h-full place-items-center text-stone">
                <p className="serif text-2xl italic">Photography to follow</p>
              </div>
            )}
          </div>
        )}

        {canSwipeColors && (
          <div
            data-color-swipe-bar
            className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-2 border border-charcoal/15 bg-paper/90 px-2.5 py-1.5 text-charcoal backdrop-blur-sm sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:gap-3 sm:px-3"
          >
            <button
              type="button"
              onClick={() => stepColor(-1)}
              aria-label="Previous colour"
              className="grid h-8 w-8 shrink-0 place-items-center text-charcoal/80 transition-colors hover:text-burgundy"
            >
              <ChevronLeft size={15} aria-hidden />
            </button>

            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex items-center gap-1.5" role="group" aria-label="Swipe or select watch colour">
                {colors.map((c) => {
                  const selected = c.slug === activeColor?.slug;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => onSelectColor?.(c.slug)}
                      aria-label={`View ${c.name} colour`}
                      aria-pressed={selected}
                      title={c.name}
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-transform ${
                        selected
                          ? "scale-110 ring-1 ring-burgundy ring-offset-1 ring-offset-paper"
                          : "opacity-75 hover:opacity-100"
                      }`}
                    >
                      <span
                        aria-hidden
                        className="block h-3.5 w-3.5 rounded-full ring-1 ring-inset ring-charcoal/30"
                        style={{ backgroundColor: c.hex }}
                      />
                    </button>
                  );
                })}
              </div>
              {activeColor && (
                <span className="hidden truncate text-[0.65rem] uppercase tracking-[0.16em] text-stone sm:inline">
                  {activeColor.name} · {activeColorIndex + 1}/{colors.length}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => stepColor(1)}
              aria-label="Next colour"
              className="grid h-8 w-8 shrink-0 place-items-center text-charcoal/80 transition-colors hover:text-burgundy"
            >
              <ChevronRight size={15} aria-hidden />
            </button>
          </div>
        )}
      </div>

      {!viewer && galleryImages.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-3">
          {galleryImages.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setManualPick({ forKey: selectionKey, url: src })}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index}
                className={`block aspect-square w-full overflow-hidden bg-bone transition-opacity ${
                  i === index ? "opacity-100 ring-1 ring-burgundy ring-offset-2 ring-offset-paper" : "opacity-60 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src.replace(/-1600\.webp$/, "-480.webp")} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
