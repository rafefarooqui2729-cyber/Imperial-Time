"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HERO_WATCH } from "@/lib/watch-assets";
import { ErrorBoundary } from "./ErrorBoundary";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

type Mode = "pending" | "loading" | "ready" | "static";

/** Live hero geometry measured in px from the hero top. */
type MediaFrame = { top: number; bottom: number; ctaTop: number };

declare global {
  interface Window {
    __itlHeroReady?: boolean;
    __itlLoaderLeaving?: boolean;
  }
}

/** Tells the first-paint loader that the hero has something real to show. */
function announceHeroReady() {
  if (typeof window === "undefined" || window.__itlHeroReady) return;
  window.__itlHeroReady = true;
  window.dispatchEvent(new Event("itl:hero-ready"));
}

let cachedEnv: string | null = null;
/** Encodes device capabilities as a stable string: [reducedMotion][lowPower][unsupported]. */
function readEnv(): string {
  if (cachedEnv) return cachedEnv;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const cores = navigator.hardwareConcurrency ?? 8;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const lowPower = cores <= 4 || deviceMemory <= 4 || (coarse && deviceMemory <= 6 && cores <= 6);
  const unsupported = !!conn?.saveData || !webglAvailable();
  cachedEnv = `${reduced ? 1 : 0}${lowPower ? 1 : 0}${unsupported ? 1 : 0}`;
  return cachedEnv;
}
const subscribeNoop = () => () => {};

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Hero 3D: device-aware interactive Three.js watch showcase. Initializes
 * immediately so the genuine 3D watch is already rendered when the initial
 * site loader reveals the homepage, falling back to a static poster only if
 * WebGL is unavailable or the GLB fails to load.
 */
export default function Hero3D() {
  const env = useSyncExternalStore(subscribeNoop, readEnv, () => "ssr");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mount3d, setMount3d] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [poster, setPoster] = useState<string>(HERO_WATCH.poster);
  const box = useRef<HTMLDivElement>(null);
  const [mediaFrame, setMediaFrame] = useState<MediaFrame | null>(null);

  const animate = env !== "ssr" && env[0] === "0";
  const lowPower = env !== "ssr" && env[1] === "1";
  const unsupported = env !== "ssr" && env[2] === "1";
  const started = env !== "ssr" && !unsupported && mount3d;
  const mode: Mode = unsupported || failed ? "static" : started ? (ready ? "ready" : "loading") : "pending";

  const handleReady = useCallback(() => {
    setReady(true);
  }, []);

  const handleError = useCallback(() => {
    setFailed(true);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    const vis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  // Measure the live hero so the 3D watch and the text scrim follow the real
  // layout. This reacts to wrapping text, font swaps and viewport changes
  // rather than hard-coding per-breakpoint offsets. The measured copy/CTA
  // positions are published as CSS variables for the scrim gradient.
  useEffect(() => {
    const el = box.current;
    const section = el?.closest("section");
    const copy = section?.querySelector<HTMLElement>("[data-hero-copy]");
    const cta = section?.querySelector<HTMLElement>("[data-hero] a.btn");
    if (!el || !copy || !section) return;

    let cancelled = false;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (cancelled) return;
        const boxRect = el.getBoundingClientRect();
        const copyRect = copy.getBoundingClientRect();
        const ctaRect = cta?.getBoundingClientRect();
        const top = 84; // fixed 4.5rem header + breathing room
        const bottom = copyRect.top - boxRect.top;
        const ctaTop = ctaRect ? ctaRect.top - boxRect.top : bottom + boxRect.height * 0.4;
        section.style.setProperty("--hero-copy-top", `${Math.round(bottom)}px`);
        section.style.setProperty("--hero-cta-top", `${Math.round(ctaTop)}px`);
        setMediaFrame((prev) =>
          prev &&
          Math.abs(prev.top - top) < 1 &&
          Math.abs(prev.bottom - bottom) < 1 &&
          Math.abs(prev.ctaTop - ctaTop) < 1
            ? prev
            : { top, bottom, ctaTop },
        );
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(copy);
    if (cta) ro.observe(cta);
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Defer Three.js / WebGL initialization until after initial paint & load/idle so
  // the poster + headline paint immediately without blocking user interactions.
  useEffect(() => {
    if (env === "ssr" || unsupported) return;
    let cancelled = false;
    let timer = 0;
    let idleId = 0;
    const start = () => {
      if (!cancelled) setMount3d(true);
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const schedule = () => {
      const delay = lowPower ? 700 : 180;
      timer = window.setTimeout(() => {
        if (typeof w.requestIdleCallback === "function") {
          idleId = w.requestIdleCallback(start, { timeout: 1000 });
        } else {
          start();
        }
      }, delay);
    };
    if (document.readyState === "complete") {
      schedule();
    } else {
      window.addEventListener("load", schedule, { once: true });
    }
    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      window.clearTimeout(timer);
      if (idleId && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
    };
  }, [env, lowPower, unsupported]);

  // The poster is a safe fallback, so a stalled GLB stops blocking rather
  // than leaving the hero in limbo.
  useEffect(() => {
    if (!started || ready || failed || unsupported) return;
    const id = window.setTimeout(() => setFailed(true), 20_000);
    return () => window.clearTimeout(id);
  }, [started, ready, failed, unsupported]);

  // Release the initial site loader once the real 3D watch (or static fallback)
  // is ready. Never fires twice or on ordinary re-renders.
  useEffect(() => {
    if (ready || failed || unsupported) announceHeroReady();
  }, [ready, failed, unsupported]);

  // Mobile text scrim, anchored to the measured copy line. Kept inline so the
  // gradient always matches the live layout instead of a fixed breakpoint.
  const scrimStyle = mediaFrame
    ? {
        backgroundImage: [
          "linear-gradient(180deg, rgba(27,26,25,0.55) 0%, rgba(27,26,25,0.18) 8%, rgba(27,26,25,0) 18%)",
          `linear-gradient(180deg, rgba(27,26,25,0) ${Math.max(0, mediaFrame.bottom - 140)}px, rgba(27,26,25,0.40) ${Math.max(0, mediaFrame.bottom - 64)}px, rgba(27,26,25,0.82) ${mediaFrame.bottom}px, rgba(27,26,25,0.94) ${mediaFrame.bottom + 96}px, rgba(27,26,25,0.98) ${mediaFrame.bottom + 220}px, rgba(27,26,25,0.99) 100%)`,
        ].join(", "),
      }
    : undefined;

  return (
    <div
      ref={box}
      className="relative h-full w-full"
      data-hero-3d={mode}
      data-hero-model={HERO_WATCH.modelUrl}
    >
      {/* Always render the lightweight poster immediately for instant LCP while
          the interactive 3D watch prepares asynchronously, then crossfade out. */}
      <div
        className={`hero-poster-frame transition-opacity duration-500 ${
          ready && !failed ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={poster}
          alt={HERO_WATCH.posterAlt}
          onError={() => setPoster("/images/hero-poster.jpg")}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-contain object-center p-4 md:object-[72%_50%] md:p-8"
        />
      </div>

      {started && !failed && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
          role="img"
          aria-label="A 3D studio study of a polished stainless-steel chronograph with a silver dial"
        >
          <ErrorBoundary fallback={null} onError={handleError}>
            <HeroScene
              active={inView && tabVisible}
              animate={animate}
              lowPower={lowPower}
              mediaFrame={mediaFrame}
              onReady={handleReady}
            />
          </ErrorBoundary>
        </div>
      )}

      {/* Mobile readability scrim, anchored to the measured copy line so the
          oversized watch stays clear above the eyebrow while the text and CTAs
          keep strong contrast. Inline because the gradient depends on the live
          layout; desktop uses its own side-weighted scrim in the page. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 md:hidden"
        style={scrimStyle}
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 hidden justify-end md:flex">
        <div className="container-x flex items-center justify-end gap-6 text-ivory/70 drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)]">
          <p className="eyebrow text-[0.54rem] tracking-[0.24em]">{HERO_WATCH.detail}</p>
          <p className="eyebrow hidden text-[0.52rem] tracking-[0.22em] lg:block">{HERO_WATCH.credit}</p>
        </div>
      </div>
    </div>
  );
}
