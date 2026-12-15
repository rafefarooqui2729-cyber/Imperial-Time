"use client";

import { useEffect, useState, type CSSProperties } from "react";

type Variant = "fullscreen" | "inline" | "panel" | "product";
type Tone = "dark" | "light";

type ClockAngles = {
  hour: number;
  minute: number;
  second: number;
  formatted: string;
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function readClock(now: Date): ClockAngles {
  const s = now.getSeconds() + now.getMilliseconds() / 1000;
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  return {
    hour: h * 30,
    minute: m * 6,
    second: s * 6,
    formatted: `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`,
  };
}

/**
 * Luxury watch-dial loader powered by the user's real-time local clock.
 * Renders cleanly during SSR using CSS keyframes and switches to exact
 * wall-clock hand angles + live HH:MM:SS readout immediately on mount.
 */
export default function WatchLoader({
  variant = "inline",
  tone = "dark",
  label = "Preparing the gallery",
  detail,
  progress,
  showClockTime = true,
  className = "",
}: {
  variant?: Variant;
  tone?: Tone;
  label?: string;
  detail?: string;
  progress?: number | null;
  showClockTime?: boolean;
  className?: string;
}) {
  const [clock, setClock] = useState<ClockAngles | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let interval = 0;

    const sync = () => {
      setClock(readClock(new Date()));
    };

    sync();

    if (reduced) {
      interval = window.setInterval(sync, 1000);
    } else {
      const tick = () => {
        sync();
        raf = window.requestAnimationFrame(tick);
      };
      raf = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(interval);
    };
  }, []);

  const percent =
    typeof progress === "number" && Number.isFinite(progress)
      ? Math.min(100, Math.max(0, Math.round(progress)))
      : null;

  const meta =
    detail ??
    (percent !== null
      ? showClockTime && clock
        ? `${percent}% · ${clock.formatted}`
        : `${percent}%`
      : showClockTime && clock
        ? clock.formatted
        : "A moment");

  const showNumerals = variant === "fullscreen" || variant === "product" || variant === "panel";

  return (
    <div
      className={`watch-loader watch-loader--${variant} watch-loader--${tone} ${className}`}
      data-watch-loader={variant}
      data-realtime={clock ? "true" : "false"}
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
        <span className="watch-loader__minute-track" />
        <span className="watch-loader__ticks" />
        {showNumerals && (
          <span className="watch-loader__numerals">
            <span className="watch-loader__num watch-loader__num--12">XII</span>
            <span className="watch-loader__num watch-loader__num--3">III</span>
            <span className="watch-loader__num watch-loader__num--6">VI</span>
            <span className="watch-loader__num watch-loader__num--9">IX</span>
          </span>
        )}
        <span
          className="watch-loader__hand watch-loader__hand--hour"
          style={clock ? { transform: `translateX(-50%) rotate(${clock.hour.toFixed(2)}deg)` } : undefined}
        />
        <span
          className="watch-loader__hand watch-loader__hand--minute"
          style={clock ? { transform: `translateX(-50%) rotate(${clock.minute.toFixed(2)}deg)` } : undefined}
        />
        <span
          className="watch-loader__hand watch-loader__hand--second"
          style={clock ? { transform: `translateX(-50%) rotate(${clock.second.toFixed(2)}deg)` } : undefined}
        />
        <span className="watch-loader__pin" />
      </div>

      <div className="watch-loader__copy">
        <p className="watch-loader__label eyebrow">{label}</p>
        <p className="watch-loader__detail eyebrow tabular-nums">{meta}</p>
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
