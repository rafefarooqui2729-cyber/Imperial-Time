"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import WatchLoader from "./WatchLoader";

const SESSION_KEY = "itl:site-loader-shown";

/** Read once per page load so the curtain can never pop back during a fade. */
let seenThisLoad: boolean | null = null;
function readSeen(): boolean {
  if (seenThisLoad === null) {
    try {
      seenThisLoad = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      seenThisLoad = false;
    }
  }
  return seenThisLoad;
}
const subscribeNoop = () => () => {};

/**
 * First-paint loading curtain. It waits for the real document load, web fonts,
 * one painted frame, and on the homepage the genuine 3D watch — never a fixed
 * fake delay — then fades away cleanly. Mounted once in the root layout so
 * client-side navigation never re-shows it.
 */
export default function SiteLoader() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const seen = useSyncExternalStore(subscribeNoop, readSeen, () => false);
  const [hidden, setHidden] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    if (isAdmin || seen) return;

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage failures; the loader simply shows again next time.
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    let hideTimer = 0;
    const cleanups: Array<() => void> = [];

    const onProgress = (event: Event) => {
      const detail = (event as CustomEvent<{ progress?: number }>).detail;
      if (typeof detail?.progress === "number" && Number.isFinite(detail.progress)) {
        setProgress((prev) => Math.max(prev ?? 0, Math.min(99, detail.progress!)));
      }
    };
    window.addEventListener("itl:hero-progress", onProgress);
    cleanups.push(() => window.removeEventListener("itl:hero-progress", onProgress));

    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      setProgress(100);
      setLeaving(true);
      window.__itlLoaderLeaving = true;
      window.dispatchEvent(new Event("itl:loader-leaving"));
      hideTimer = window.setTimeout(() => setHidden(true), reduced ? 0 : 480);
    };

    const safety = window.setTimeout(finish, 7000);
    const load =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
    const fonts = document.fonts?.ready ?? Promise.resolve();
    const paint = new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );

    // On the homepage the curtain waits for the real 3D watch (or its static
    // fallback). Other routes never wait for it, and a hard cap prevents stall.
    const hero = new Promise<void>((resolve) => {
      if (window.location.pathname !== "/" || window.__itlHeroReady) return resolve();
      const done = () => {
        window.clearTimeout(timer);
        window.removeEventListener("itl:hero-ready", done);
        resolve();
      };
      const timer = window.setTimeout(done, 5800);
      window.addEventListener("itl:hero-ready", done, { once: true });
      cleanups.push(() => {
        window.clearTimeout(timer);
        window.removeEventListener("itl:hero-ready", done);
      });
    });

    void Promise.allSettled([load, fonts, paint, hero]).then(() => {
      window.clearTimeout(safety);
      finish();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safety);
      window.clearTimeout(hideTimer);
      for (const cleanup of cleanups) cleanup();
    };
  }, [isAdmin, seen]);

  if (isAdmin || seen || hidden) return null;

  const detail = leaving
    ? "Ready"
    : pathname === "/"
      ? progress !== null && progress > 0
        ? "Calibrating timepiece"
        : "Initializing atelier"
      : "The first impression";

  return (
    <WatchLoader
      variant="fullscreen"
      label="Preparing the gallery"
      detail={detail}
      progress={pathname === "/" ? progress : null}
      className={`transition-opacity duration-500 ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`}
    />
  );
}
