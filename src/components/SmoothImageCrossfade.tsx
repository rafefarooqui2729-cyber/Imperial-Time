"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type ImageSpec = {
  src: string;
  srcSet?: string;
  alt: string;
};

/**
 * Crossfades cleanly between watch images with a subtle settle scale while keeping
 * the previous image visible until the incoming asset has finished loading.
 * Automatically accelerates when switching rapidly (e.g. during colour swipes)
 * and prevents stale timers from reverting to an earlier asset.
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
  const [rapid, setRapid] = useState(false);
  const incomingRef = useRef<HTMLImageElement>(null);
  const latestSrcRef = useRef(src);
  const lastChangeRef = useRef(0);
  const rafRef = useRef<number | null>(null);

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
    const now = performance.now();
    const isRapid = lastChangeRef.current > 0 && now - lastChangeRef.current < 320;
    lastChangeRef.current = now;
    latestSrcRef.current = src;

    if (!isTransitioning) {
      cancelPendingRaf();
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (latestSrcRef.current === src) {
          setReadySrc(null);
          setRapid(false);
        }
      });
      return cancelPendingRaf;
    }

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (latestSrcRef.current !== src) return;
      setRapid(isRapid);
      const img = incomingRef.current;
      if (img?.complete && img.naturalWidth > 0) {
        setReadySrc(src);
      }
    });

    return cancelPendingRaf;
  }, [cancelPendingRaf, isTransitioning, src]);

  useEffect(() => {
    if (!isIncomingReady) return;
    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 0 : rapid ? 120 : 200;
    const timer = window.setTimeout(() => {
      if (latestSrcRef.current === src) {
        setDisplayed({ src, srcSet, alt });
        setReadySrc(null);
        setRapid(false);
      }
    }, duration);
    return () => window.clearTimeout(timer);
  }, [isIncomingReady, rapid, src, srcSet, alt]);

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
        decoding="async"
        className={`h-full w-full select-none object-cover ${className}`}
        draggable={false}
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
          decoding="async"
          draggable={false}
          onLoad={() => scheduleReady(src)}
          className={`pointer-events-none absolute inset-0 h-full w-full select-none object-cover transition-[opacity,transform] ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:scale-100 motion-reduce:transition-none ${
            rapid ? "duration-[120ms]" : "duration-[200ms]"
          } ${isIncomingReady ? "scale-100 opacity-100" : "scale-[1.025] opacity-0"} ${className}`}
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
