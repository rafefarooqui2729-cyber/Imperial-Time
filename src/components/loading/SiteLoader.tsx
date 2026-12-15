"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import WatchLoader from "./WatchLoader";

type Phase = "visible" | "leaving" | "done";

const MIN_DISPLAY_MS = 1000;
const MAX_WAIT_MS = 2200;
const FADE_DURATION_MS = 420;

/**
 * Full-page real-time watch-clock loader rendered on initial document load /
 * browser refresh for storefront routes. Never blocks admin pages, never
 * re-triggers on client navigation, and always releases on a bounded timeout.
 */
export default function SiteLoader() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin") ?? false;
  const [phase, setPhase] = useState<Phase>(() => (isAdmin ? "done" : "visible"));

  useEffect(() => {
    if (isAdmin) {
      document.documentElement.dataset.loaderSeen = "1";
      window.__itlLoaderLeaving = true;
      window.dispatchEvent(new Event("itl:loader-leaving"));
      return;
    }

    if (document.documentElement.dataset.loaderSeen === "1") {
      window.__itlLoaderLeaving = true;
      window.dispatchEvent(new Event("itl:loader-leaving"));
      const id = window.setTimeout(() => setPhase("done"), 0);
      return () => window.clearTimeout(id);
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minWait = reduced ? 180 : MIN_DISPLAY_MS;
    const maxWait = reduced ? 500 : MAX_WAIT_MS;
    const hasHero = Boolean(document.querySelector("[data-hero-3d]"));

    let minElapsed = false;
    let docReady = document.readyState === "complete";
    let heroReady = !hasHero || Boolean(window.__itlHeroReady);
    let released = false;
    let fadeTimer = 0;

    const leave = () => {
      if (released) return;
      released = true;
      window.__itlLoaderLeaving = true;
      document.documentElement.dataset.loaderSeen = "1";
      window.dispatchEvent(new Event("itl:loader-leaving"));
      setPhase("leaving");
      fadeTimer = window.setTimeout(() => {
        setPhase("done");
      }, reduced ? 80 : FADE_DURATION_MS);
    };

    const maybeLeave = () => {
      if (minElapsed && docReady && heroReady) {
        leave();
      }
    };

    const minTimer = window.setTimeout(() => {
      minElapsed = true;
      maybeLeave();
    }, minWait);

    const maxTimer = window.setTimeout(leave, maxWait);

    const onLoad = () => {
      docReady = true;
      maybeLeave();
    };
    const onHeroReady = () => {
      heroReady = true;
      maybeLeave();
    };

    if (!docReady) window.addEventListener("load", onLoad, { once: true });
    if (!heroReady) window.addEventListener("itl:hero-ready", onHeroReady, { once: true });

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
      window.clearTimeout(fadeTimer);
      window.removeEventListener("load", onLoad);
      window.removeEventListener("itl:hero-ready", onHeroReady);
    };
  }, [isAdmin]);

  if (phase === "done") return null;

  return (
    <WatchLoader
      variant="fullscreen"
      label="Synchronising horology"
      className={phase === "leaving" ? "watch-loader--leaving" : ""}
    />
  );
}
