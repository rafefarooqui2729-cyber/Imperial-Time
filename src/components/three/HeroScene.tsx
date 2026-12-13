"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF, useProgress } from "@react-three/drei";
import { ACESFilmicToneMapping, MathUtils, type Group, type PerspectiveCamera } from "three";
import { HERO_WATCH } from "@/lib/watch-assets";
import WatchModel from "./WatchModel";

useGLTF.preload(HERO_WATCH.modelUrl);

/**
 * Mobile framing constants. On phones the chronograph is the campaign image:
 * it fills almost the entire width, stays centred behind the editorial copy and
 * lets the bracelet run behind the eyebrow, headline and description while the
 * CTAs stay clear. A slightly longer lens keeps perspective natural and the
 * whole case/crown in frame.
 */
const MOBILE_FOV = 28;
const MOBILE_CAM_Z = 14;
/** Reserve the fixed 4.5rem header band. */
const MOBILE_TOP_SAFE = 72;
/** Leave the CTA row unobstructed. */
const MOBILE_BOTTOM_SAFE = 12;
/** Fraction of the viewport width the watch should span. */
const MOBILE_WIDTH_SHARE = 0.86;
/** Nudge the silhouette right; the oblique dial pose projects slightly left. */
const MOBILE_CENTER_SHIFT = 0.09;
/** Approximate projected height / width of the normalised watch. */
const MOBILE_WATCH_ASPECT = 1.34;
/** Hard ceiling so very tall phones do not turn the watch into a column. */
const MOBILE_MAX_HEIGHT_SHARE = 0.74;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Desktop keeps its original caps exactly; its rendering quality is unchanged.
 *
 * Phones render at their native pixel ratio so the compositor never has to
 * upscale the canvas, which is what softens every dial marking, index and edge.
 * The mobile ceilings sit above every common phone DPR (3x iOS, up to 4x
 * Android), so `min(physical, cap)` resolves to the device's full native ratio
 * on real hardware. Low-power phones still throttle to a 30 fps demand loop
 * with MSAA disabled, but no longer blur the watch by downscaling the buffer.
 */
const DESKTOP_DPR_CAP = 1.85;
const LOW_POWER_DESKTOP_DPR_CAP = 1.4;
/** Highest practical phone DPR; covers 3x iPhones and 4x Android flagships. */
const MOBILE_DPR_CAP = 4;
const LOW_POWER_MOBILE_DPR_CAP = 4;

function heroDpr(lowPower: boolean): [number, number] {
  if (typeof window === "undefined") {
    return [1, lowPower ? LOW_POWER_DESKTOP_DPR_CAP : DESKTOP_DPR_CAP];
  }
  const physical = Math.max(1, window.devicePixelRatio || 1);
  const mobile = window.matchMedia("(max-width: 767px)").matches;
  const cap = mobile
    ? lowPower
      ? LOW_POWER_MOBILE_DPR_CAP
      : MOBILE_DPR_CAP
    : lowPower
      ? LOW_POWER_DESKTOP_DPR_CAP
      : DESKTOP_DPR_CAP;
  return [1, Math.min(physical, cap)];
}

function useHeroDpr(lowPower: boolean) {
  const [dpr, setDpr] = useState<[number, number]>(() => heroDpr(lowPower));

  useEffect(() => {
    const update = () => {
      const next = heroDpr(lowPower);
      setDpr((prev) => (prev[0] === next[0] && prev[1] === next[1] ? prev : next));
    };
    update();
    const mq = window.matchMedia("(max-width: 767px)");
    mq.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      mq.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, [lowPower]);

  return dpr;
}

type MediaFrame = { top: number; bottom: number; ctaTop: number };

/**
 * Frame the chronograph as a near-full-bleed mobile hero image. The watch is
 * sized from the viewport width, then clamped between the header and the CTA
 * row. The dial is kept above the copy line so it reads clearly, while the
 * lower bracelet extends behind the eyebrow, headline and description.
 *
 * All framing is done in world units (rather than CSS scale) so perspective,
 * materials and reflections stay correct at every phone size.
 */
function frameMobileWatch(width: number, height: number, mediaFrame: MediaFrame | null) {
  const visibleHeight = 2 * MOBILE_CAM_Z * Math.tan((MOBILE_FOV * Math.PI) / 360);
  const worldPerPx = visibleHeight / Math.max(height, 1);

  const copyTop = clamp(mediaFrame?.bottom ?? height * 0.58, height * 0.3, height * 0.86);
  const ctaTop = clamp(
    mediaFrame?.ctaTop ?? copyTop + height * 0.26,
    copyTop + 40,
    height - 8,
  );

  // Width drives the scale; the header/CTA bounds and hero cap can only reduce
  // it, never crop the case, crown or bracelet.
  const byWidth = width * MOBILE_WIDTH_SHARE * MOBILE_WATCH_ASPECT;
  const byBounds = ctaTop - MOBILE_BOTTOM_SAFE - MOBILE_TOP_SAFE;
  const heightPx = Math.max(
    1,
    Math.min(byWidth, byBounds, height * MOBILE_MAX_HEIGHT_SHARE),
  );

  const half = heightPx / 2;
  const minCenter = MOBILE_TOP_SAFE + half;
  const maxCenter = ctaTop - MOBILE_BOTTOM_SAFE - half;
  // Prefer a dial slightly above the copy line, but never let the watch sink so
  // low that it stops feeling centred in the hero.
  const desiredCenter = copyTop - heightPx * 0.16;
  const centeredCap = height / 2 + height * 0.07;
  const hi = Math.max(minCenter, Math.min(maxCenter, centeredCap));
  const centerPx = clamp(desiredCenter, minCenter, hi);

  const targetSize = heightPx * worldPerPx;
  const y = (0.5 - centerPx / Math.max(height, 1)) * visibleHeight;

  return { targetSize, x: MOBILE_CENTER_SHIFT, y };
}

function ProgressBridge() {
  const { active, progress, item } = useProgress();
  const modelFile = HERO_WATCH.modelUrl.split("/").pop() ?? "";

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!active && progress === 0) return;
    if (item && modelFile && !item.includes(modelFile)) return;
    window.dispatchEvent(
      new CustomEvent("itl:hero-progress", {
        detail: { progress: Math.min(100, Math.max(0, Math.round(progress))), active },
      }),
    );
  }, [active, progress, item, modelFile]);

  return null;
}

/**
 * Phones render at 30 fps on a demand frameloop. The hero motion is a slow
 * ambient sway, so halving frame rate is visually identical while cutting GPU
 * work, battery drain and heat on real devices.
 */
function FrameGovernor({ active, fps = 30 }: { active: boolean; fps?: number }) {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = 0;
    const interval = 1000 / fps;
    const tick = (now: number) => {
      if (now - last >= interval - 1) {
        last = now;
        invalidate();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, fps, invalidate]);

  return null;
}

function ResponsiveRig({
  active,
  animate,
  lowPower,
  mediaFrame,
  onReady,
}: {
  active: boolean;
  animate: boolean;
  lowPower: boolean;
  mediaFrame: MediaFrame | null;
  onReady: () => void;
}) {
  const group = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);
  const [prepared, setPrepared] = useState(false);
  const framesPainted = useRef(0);
  const readySent = useRef(false);
  const readyRef = useRef(onReady);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    readyRef.current = onReady;
  }, [onReady]);

  const handlePrepared = useCallback(() => {
    setPrepared(true);
    invalidate();
  }, [invalidate]);

  // For reduced-motion ("demand" frameloop), ensure ready fires after a painted frame.
  useEffect(() => {
    if (!prepared || animate || readySent.current) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (!readySent.current) {
          readySent.current = true;
          readyRef.current();
        }
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [prepared, animate]);

  // Desktop/tablet keep the monumental macro dial backdrop. On mobile the watch
  // becomes a near-full-bleed campaign image framed behind the editorial copy.
  const aspect = width / Math.max(height, 1);
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const mobile = isMobile ? frameMobileWatch(width, height, mediaFrame) : null;
  const fov = isMobile ? MOBILE_FOV : 26;

  const targetSize = mobile?.targetSize ?? (isTablet ? 5.5 : 5.7);
  const baseCamZ = isMobile ? MOBILE_CAM_Z : isTablet ? 8.6 : 8.4;
  const baseX = mobile?.x ?? (isTablet ? 0.78 : Math.min(1.35, Math.max(0.85, aspect * 0.65)));
  const baseY = mobile?.y ?? 0.0;
  const cameraInitialized = useRef(false);

  // Keep the camera's field of view in sync when crossing the mobile breakpoint.
  // Done inside the render loop because the camera is owned by R3F.

  useEffect(() => {
    if (!animate) return;
    let vh = Math.max(window.innerHeight, 1);
    const updateScroll = () => {
      scrollRef.current = Math.min(window.scrollY / vh, 1.2);
    };
    const updateResize = () => {
      vh = Math.max(window.innerHeight, 1);
      updateScroll();
    };
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    updateScroll();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateResize, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateResize);
    };
  }, [animate]);

  useFrame((state, rawDt) => {
    if (prepared && !readySent.current) {
      framesPainted.current += 1;
      if (framesPainted.current >= 2) {
        readySent.current = true;
        readyRef.current();
      }
    }

    const g = group.current;
    if (!g) return;

    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    const scroll = scrollRef.current;
    // Phones use a quieter parallax so the product stays the subject.
    const intensity = isMobile ? 0.42 : 1;

    // Gentle dial-forward campaign orientation. The mobile sway is deliberately
    // slow and small enough that the dial never turns away from the viewer.
    const restRotY = isMobile ? -0.16 : -0.28;
    const swayY = isMobile ? 0.12 : 0.06;
    const targetRotY = restRotY + Math.sin(t * 0.22) * swayY + pointer.current.x * 0.12 * intensity;
    const targetRotX = (isMobile ? 0.03 : 0.05) - pointer.current.y * 0.06 * intensity;
    const targetRotZ = (isMobile ? 0.02 : 0.05) + Math.sin(t * 0.24) * (isMobile ? 0.012 : 0.01) * intensity;

    const cam = state.camera as PerspectiveCamera;
    if (cam.isPerspectiveCamera && cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    if (!cameraInitialized.current) {
      cameraInitialized.current = true;
      cam.position.z = baseCamZ;
    }

    if (animate) {
      g.rotation.y = MathUtils.damp(g.rotation.y, targetRotY, 2.2, dt);
      g.rotation.x = MathUtils.damp(g.rotation.x, targetRotX, 2.2, dt);
      g.rotation.z = MathUtils.damp(g.rotation.z, targetRotZ, 2.0, dt);
      g.position.x = MathUtils.damp(g.position.x, baseX, 2.6, dt);
      g.position.y = MathUtils.damp(
        g.position.y,
        baseY + Math.sin(t * 0.5) * (isMobile ? 0.045 : 0.018) - scroll * (isMobile ? 0.02 : 0.08),
        2.2,
        dt,
      );
      state.camera.position.z = MathUtils.damp(state.camera.position.z, baseCamZ, 2.6, dt);
    } else {
      g.rotation.set(isMobile ? 0.03 : 0.05, restRotY, isMobile ? 0.02 : 0.05);
      g.position.set(baseX, baseY, 0);
      state.camera.position.z = baseCamZ;
    }
  });

  return (
    <group
      ref={group}
      rotation={[isMobile ? 0.03 : 0.05, isMobile ? -0.16 : -0.3, isMobile ? 0.02 : 0.05]}
      position={[baseX, baseY, 0]}
    >
      <WatchModel
        url={HERO_WATCH.modelUrl}
        targetSize={targetSize}
        envMapIntensity={1.4}
        onReady={handlePrepared}
        showTime
        reducedMotion={!animate}
        lowPower={lowPower}
        active={active}
      />
    </group>
  );
}

export default function HeroScene({
  active,
  animate,
  lowPower,
  mediaFrame,
  onReady,
}: {
  active: boolean;
  animate: boolean;
  lowPower: boolean;
  mediaFrame: MediaFrame | null;
  onReady: () => void;
}) {
  const dpr = useHeroDpr(lowPower);

  return (
    <Canvas
      frameloop={animate ? (active ? (lowPower ? "demand" : "always") : "never") : "demand"}
      dpr={dpr}
      camera={{ position: [0, 0, 8.4], fov: 26 }}
      gl={{
        antialias: !lowPower,
        alpha: true,
        powerPreference: lowPower ? "default" : "high-performance",
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
      }}
      style={{ pointerEvents: "none" }}
      data-hero-canvas="true"
      aria-hidden
    >
      <ProgressBridge />
      {lowPower && animate && <FrameGovernor active={active} fps={30} />}
      <ambientLight intensity={0.24} />
      <spotLight position={[4.5, 5.5, 6]} angle={0.42} penumbra={1} intensity={95} color="#fff0d8" />
      <directionalLight position={[-5, 2.5, 2]} intensity={1.25} color="#c46a7a" />
      <directionalLight position={[0, -3.5, 4]} intensity={0.4} color="#e6ebf2" />
      <Environment resolution={lowPower ? 32 : 128} frames={1}>
        <Lightformer form="rect" intensity={5.2} position={[1, 5, 4]} scale={[10, 3, 1]} color="#fff3df" />
        <Lightformer form="rect" intensity={2.8} position={[-6, 0.5, 2.5]} scale={[2.5, 8, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={2.4} position={[6, 1, -2]} scale={[2, 8, 1]} color="#d98a98" />
        <Lightformer form="circle" intensity={2.2} position={[0, -4, 3]} scale={4} color="#ffffff" />
      </Environment>
      <Suspense fallback={null}>
        <ResponsiveRig active={active} animate={animate} lowPower={lowPower} mediaFrame={mediaFrame} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
