"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
type ImageSpec = {
  src: string;
  srcSet?: string;
  alt: string;
};

/**
 * Crossfades cleanly between watch images with a subtle settle scale while keeping
 * the previous image visible until the incoming asset has finished loading.
 */
export default function SmoothImageCrossfade({
  src,
  srcSet,
  sizes,
  alt,
  loading = "lazy",
  fetchPriority,
  className = "",
}: {
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
}) {
  const [displayed, setDisplayed] = useState<ImageSpec>({ src, srcSet, alt });
  const [readySrc, setReadySrc] = useState<string | null>(null);
  const incomingRef = useRef<HTMLImageElement>(null);
  const latestSrcRef = useRef(src);
  const rafRef = useRef<number | null>(null);
  useLayoutEffect(() => {
}, [src]);

  const isTransitioning = src !== displayed.src;
  const isIncomingReady = isTransitioning && readySrc === src;

  const cancelPendingRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const scheduleReady = useCallback(
    (targetSrc: string) => {
      if (latestSrcRef.current !== targetSrc) return;
      cancelPendingRaf();
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (latestSrcRef.current === targetSrc) {
          setReadySrc(targetSrc);
        }
      });
    },
    [cancelPendingRaf],
  );

  useEffect(() => {
    latestSrcRef.current = src;
    if (!isTransitioning) {
      cancelPendingRaf();
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (latestSrcRef.current === src) {
          setReadySrc(null);
        }
      });
      return cancelPendingRaf;
    }

    const img = incomingRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      scheduleReady(src);
    }

    return cancelPendingRaf;
  }, [cancelPendingRaf, isTransitioning, scheduleReady, src]);

  useEffect(() => {
    if (!isIncomingReady) return;
    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => {
        if (latestSrcRef.current === src) {
          setDisplayed({ src, srcSet, alt });
          setReadySrc(null);
        }
      },
      reduced ? 0 : 380,
    );
    return () => window.clearTimeout(timer);
  }, [isIncomingReady, src, srcSet, alt]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={displayed.src}
        srcSet={displayed.srcSet}
        sizes={sizes}
        alt={displayed.alt}
        loading={loading}
        fetchPriority={fetchPriority}
        className={`h-full w-full object-cover ${className}`}
      />
      {isTransitioning && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={incomingRef}
          key={src}
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          fetchPriority="high"
          onLoad={() => scheduleReady(src)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:scale-100 motion-reduce:transition-none ${
            isIncomingReady ? "scale-100 opacity-100" : "scale-[1.035] opacity-0"
          } ${className}`}
          onError={() => {
  if (latestSrcRef.current === src) {
    cancelPendingRaf();
    setReadySrc(null);
  }
}}
        />
      )}
    </div>
  );
}
