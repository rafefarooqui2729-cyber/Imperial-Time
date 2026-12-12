"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Maximize2, Minimize2, Minus, Plus, RotateCcw, RotateCw, Undo2 } from "lucide-react";
import { useGLTF, useProgress } from "@react-three/drei";
import ProductScene, { type ViewerApi } from "./ProductScene";
import { ErrorBoundary } from "./ErrorBoundary";
import WatchLoader from "@/components/loading/WatchLoader";
import { getModelPoster, getWatchAssetMeta } from "@/lib/watch-assets";

function Btn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="grid h-10 w-10 place-items-center border border-ivory/25 bg-charcoal/60 text-ivory backdrop-blur transition-colors hover:bg-burgundy disabled:pointer-events-none disabled:opacity-40 sm:h-11 sm:w-11"
    >
      {children}
    </button>
  );
}

function useMedia(query: string, fallback: boolean) {
  return useSyncExternalStore(
    useCallback(
      (onChange: () => void) => {
        const mql = window.matchMedia(query);
        mql.addEventListener("change", onChange);
        return () => mql.removeEventListener("change", onChange);
      },
      [query],
    ),
    () => window.matchMedia(query).matches,
    () => fallback,
  );
}

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function ProductViewer({
  modelUrl,
  name,
  poster,
  note,
  credit,
  active: viewerActive = true,
}: {
  modelUrl: string;
  name: string;
  poster?: string;
  note?: string;
  credit?: string;
  active?: boolean;
}) {
  const api = useRef<ViewerApi>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [activated, setActivated] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [full, setFull] = useState(false);
  const { active, progress, item } = useProgress();

  const coarse = useMedia("(pointer: coarse)", false);
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)", false);
  const webgl = useSyncExternalStore(
    () => () => {},
    webglAvailable,
    () => true,
  );

  const asset = getWatchAssetMeta(modelUrl);
  const image = poster ?? getModelPoster(modelUrl);
  const placeholder = modelUrl === "dev:placeholder";
  // On touch devices the viewer stays inert (so the page can scroll) until the user opts in.
  const interactive = !coarse || activated;
  const activeForRender = inView && tabVisible && viewerActive;

  // `useProgress` is global to drei; only surface it when the tracked item is
  // actually this model, and never invent a percentage if none is available.
  const modelFile = modelUrl.split("/").pop()?.split("?")[0] ?? "";
  const showProgress = active && progress > 0 && modelFile.length > 0 && item.includes(modelFile);
  const loadingProgress = showProgress ? progress : null;

  const handleReady = useCallback(() => {
    setReady(true);
    setFailed(false);
    setTimedOut(false);
  }, []);

  // Never leave the viewer on an endless spinner if the GLB request stalls.
  useEffect(() => {
    if (ready || failed) return;
    const id = window.setTimeout(() => {
      setTimedOut(true);
      setFailed(true);
    }, 25_000);
    return () => window.clearTimeout(id);
  }, [attempt, ready, failed]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    const vis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void wrap.current?.requestFullscreen?.();
  }, []);

  const retry = useCallback(() => {
    // A failed useLoader promise is cached; clear it or the retry would fail instantly.
    useGLTF.clear(modelUrl);
    setFailed(false);
    setTimedOut(false);
    setReady(false);
    setAttempt((n) => n + 1);
  }, [modelUrl]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") api.current?.rotate(0.3);
    else if (e.key === "ArrowRight") api.current?.rotate(-0.3);
    else if (e.key === "+" || e.key === "=") api.current?.zoom(0.85);
    else if (e.key === "-") api.current?.zoom(1.15);
    else if (e.key === "0") api.current?.reset();
    else if (e.key.toLowerCase() === "f") toggleFull();
    else return;
    e.preventDefault();
  };

  if (!webgl) {
    return (
      <div className="on-dark relative h-full min-h-[22rem] w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#3a1a21_0%,#1b1a19_70%)] text-ivory">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={`${name} — static view`} className="absolute inset-0 h-full w-full object-contain p-6" />
        <div className="absolute inset-x-4 bottom-4 border border-ivory/20 bg-charcoal/80 p-4 text-center backdrop-blur">
          <p className="serif text-xl">3D viewing is not available in this browser.</p>
          <p className="mt-1 text-sm text-ivory/65">The photograph remains available above.</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={wrap}
      tabIndex={0}
      onKeyDown={onKey}
      role="group"
      aria-label={`Interactive 3D viewer for ${name}. Drag to rotate, scroll to zoom. Use arrow keys to rotate, plus and minus to zoom, zero to reset, F for fullscreen.`}
      className="on-dark relative h-full min-h-[22rem] w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#3a1a21_0%,#1b1a19_70%)] text-ivory"
      data-product-viewer={failed ? "error" : ready ? "ready" : "loading"}
      data-product-model={modelUrl}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt={ready ? "" : asset?.posterAlt ?? `${name} — still view`}
        className={`absolute inset-0 h-full w-full object-contain p-6 transition-opacity duration-700 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
      />

      {!failed && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
          <ErrorBoundary
            key={attempt}
            fallback={<div className="absolute inset-0" />}
            onError={() => setFailed(true)}
          >
            <ProductScene
              modelUrl={modelUrl}
              interactive={interactive}
              reducedMotion={reducedMotion}
              lowPower={coarse}
              active={activeForRender}
              apiRef={api}
              onReady={handleReady}
            />
          </ErrorBoundary>
        </div>
      )}

      {!ready && !failed && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-charcoal/20 px-4 backdrop-blur-[1px]">
          <WatchLoader
            variant="product"
            label={
              loadingProgress !== null
                ? loadingProgress >= 100
                  ? "Finishing 3D model"
                  : "Loading 3D model"
                : active
                  ? "Loading 3D model"
                  : "Preparing 3D viewer"
            }
            progress={loadingProgress}
          />
        </div>
      )}

      {failed && (
        <div className="absolute inset-0 grid place-items-center overflow-y-auto p-6 text-center sm:p-8">
          <div className="max-w-sm border border-ivory/20 bg-charcoal/85 p-5 backdrop-blur sm:p-6">
            <p className="serif text-2xl">
              {timedOut ? "The 3D model took too long to load." : "The 3D view could not be loaded."}
            </p>
            <p className="mt-2 text-sm text-ivory/65">
              {timedOut
                ? "The connection may be slow. The photograph remains available while you continue browsing."
                : "The photograph is still available, or you can try the model again."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={retry} className="btn btn-line">
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {ready && !interactive && (
        <button
          type="button"
          onClick={() => {
            setActivated(true);
            wrap.current?.focus();
          }}
          className="absolute bottom-16 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap border border-ivory/30 bg-charcoal/70 px-4 py-2 eyebrow"
        >
          Tap to explore in 3D
        </button>
      )}

      {ready && (
        <p className="eyebrow pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 text-[0.58rem] text-ivory/50 sm:block">
          {coarse ? "Drag to rotate · pinch to zoom" : "Drag to rotate · scroll to zoom"}
        </p>
      )}

      <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1 sm:inset-x-4 sm:bottom-4">
        <div className="flex gap-1 sm:gap-2">
          <Btn label="Rotate left" onClick={() => api.current?.rotate(0.4)} disabled={!ready}>
            <RotateCcw size={16} />
          </Btn>
          <Btn label="Rotate right" onClick={() => api.current?.rotate(-0.4)} disabled={!ready}>
            <RotateCw size={16} />
          </Btn>
          <Btn label="Zoom in" onClick={() => api.current?.zoom(0.85)} disabled={!ready}>
            <Plus size={16} />
          </Btn>
          <Btn label="Zoom out" onClick={() => api.current?.zoom(1.15)} disabled={!ready}>
            <Minus size={16} />
          </Btn>
          <Btn label="Reset view" onClick={() => api.current?.reset()} disabled={!ready}>
            <Undo2 size={16} />
          </Btn>
        </div>

        <Btn label={full ? "Exit fullscreen" : "Enter fullscreen"} onClick={toggleFull} disabled={!ready}>
          {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </Btn>
      </div>

      {(note || credit) && (
        <div className="pointer-events-none absolute left-3 top-3 max-w-[78%] space-y-1 text-ivory/70 sm:left-4 sm:top-4 sm:max-w-[72%]">
          {note && <p className="eyebrow bg-burgundy/90 px-3 py-2 text-[0.58rem] leading-relaxed text-ivory">{note}</p>}
          {credit && <p className="eyebrow text-[0.55rem] leading-relaxed">{credit}</p>}
        </div>
      )}

      {placeholder && (
        <p className="eyebrow absolute right-3 top-3 max-w-[55%] bg-burgundy px-3 py-2 text-[0.58rem] leading-relaxed sm:right-4 sm:top-4 sm:max-w-[70%]">
          Development placeholder — generic model, not an accurate representation of this watch
        </p>
      )}
    </div>
  );
}
