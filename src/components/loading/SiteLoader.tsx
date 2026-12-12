"use client";

import { useEffect } from "react";

/**
 * Marks the initial gallery load as complete immediately so hero animations
 * trigger without blocking first paint, LCP, or user interactions behind an
 * opaque fullscreen curtain.
 */
export default function SiteLoader() {
  useEffect(() => {
    try {
      sessionStorage.setItem("itl:site-loader-shown", "1");
    } catch {
      // Ignore storage failures.
    }
    document.documentElement.dataset.loaderSeen = "1";
    window.__itlLoaderLeaving = true;
    window.dispatchEvent(new Event("itl:loader-leaving"));
  }, []);

  return null;
}
