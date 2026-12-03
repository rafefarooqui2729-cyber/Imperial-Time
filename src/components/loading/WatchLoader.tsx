"use client";

import type { CSSProperties } from "react";

type Variant = "fullscreen" | "inline" | "panel" | "product";
type Tone = "dark" | "light";

/**
 * A CSS-only watch-dial loader. It never renders a canvas, so it is cheap enough
 * to use as a Suspense fallback and as the first-paint site loader. Motion is
 * disabled entirely under prefers-reduced-motion.
 */
export default function WatchLoader({
  variant = "inline",
  tone = "dark",
  label = "Preparing the gallery",
  detail,
  progress,
  className = "",
}: {
  variant?: Variant;
  tone?: Tone;
  label?: string;
  detail?: string;
  progress?: number | null;
  className?: string;
}) {
  const percent =
    typeof progress === "number" && Number.isFinite(progress)
      ? Math.min(100, Math.max(0, Math.round(progress)))
      : null;
  const meta = detail ?? (percent !== null ? `${percent}%` : "A moment");

  return (
    <div
      className={`watch-loader watch-loader--${variant} watch-loader--${tone} ${className}`}
      data-watch-loader={variant}
      role="status"
      aria-live="polite"
    >
      <div className="watch-loader__dial" aria-hidden>
        {percent !== null && (
          <span
            className="watch-loader__progress"
            style={{ "--watch-progress": `${percent}%` } as CSSProperties}
          />
        )}
        <span className="watch-loader__bezel" />
        <span className="watch-loader__ticks" />
        <span className="watch-loader__hand watch-loader__hand--hour" />
        <span className="watch-loader__hand watch-loader__hand--minute" />
        <span className="watch-loader__hand watch-loader__hand--second" />
        <span className="watch-loader__pin" />
      </div>

      <div className="watch-loader__copy">
        <p className="watch-loader__label eyebrow">{label}</p>
        <p className="watch-loader__detail eyebrow">{meta}</p>
        {percent !== null && (
          <span
            className="watch-loader__track"
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <span style={{ width: `${percent}%` }} />
          </span>
        )}
      </div>

      {variant === "fullscreen" && <p className="watch-loader__house eyebrow">Imperial Time Luxe</p>}
    </div>
  );
}
