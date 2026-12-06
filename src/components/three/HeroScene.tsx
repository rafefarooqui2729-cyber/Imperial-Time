"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF, useProgress } from "@react-three/drei";
import { ACESFilmicToneMapping, MathUtils, type Group, type PerspectiveCamera } from "three";
import { HERO_WATCH } from "@/lib/watch-assets";
import WatchModel from "./WatchModel";

useGLTF.preload(HERO_WATCH.modelUrl);

/**
 * Mobile framing constants. The watch is a product study above the editorial
 * copy on phones: a wider, slightly longer lens keeps the full bracelet and
 * crown in frame while avoiding the macro crop used as a desktop backdrop.
 */
const MOBILE_FOV = 28;
const MOBILE_CAM_Z = 14;
const MOBILE_MEDIA_TOP = 84;
const MOBILE_MEDIA_GAP = 18;
/** Never let the watch take more than this share of the hero's height. */
const MOBILE_HERO_SHARE = 0.42;
/** Approximate projected width of the rotated watch / its longest edge. */
const MOBILE_WIDTH_RATIO = 0.7;
const MOBILE_X = 0.08;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Convert the measured space between the fixed header and the copy into camera
 * framing. Doing this in world units (rather than CSS scale) keeps perspective,
 * materials and reflections correct at every phone size.
 */
function frameMobileWatch(width: number, height: number, mediaFrame: { top: number; bottom: number } | null) {
  const visibleHeight = 2 * MOBILE_CAM_Z * Math.tan((MOBILE_FOV * Math.PI) / 360);
  const worldPerPx = visibleHeight / Math.max(height, 1);

  const top = clamp(mediaFrame?.top ?? MOBILE_MEDIA_TOP, 0, height * 0.35);
  const measuredBottom = mediaFrame?.bottom ?? height * 0.58;
  const bottom = clamp(measuredBottom - MOBILE_MEDIA_GAP, top + 112, height);
  const zoneHeight = Math.max(bottom - top, 96);

  const desiredPx = Math.min(zoneHeight * 0.94, height * MOBILE_HERO_SHARE);
  const byHeight = desiredPx * worldPerPx;
  const byWidth = (width * 0.8 * worldPerPx) / MOBILE_WIDTH_RATIO;
  const targetSize = Math.max(0.9, Math.min(byHeight, byWidth));

  const centerPx = top + zoneHeight / 2;
  const y = (0.5 - centerPx / Math.max(height, 1)) * visibleHeight;

  return { targetSize, x: MOBILE_X, y };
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
  animate,
  mediaFrame,
  onReady,
}: {
  animate: boolean;
  mediaFrame: { top: number; bottom: number } | null;
  onReady: () => void;
}) {
  const group = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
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
  // is framed inside the measured zone above the copy: full bracelet, case and
  // crown visible, with the camera pulled back and a wider lens.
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
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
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
    const scroll = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.2);
    // Phones use a quieter parallax so the product stays the subject.
    const intensity = isMobile ? 0.38 : 1;

    // Gentle dial-forward campaign orientation with subtle pointer parallax and
    // restrained scroll depth, keeping the dial centered in its background zone.
    const restRotY = isMobile ? -0.22 : -0.28;
    const targetRotY = restRotY + Math.sin(t * 0.18) * 0.06 * intensity + pointer.current.x * 0.12 * intensity;
    const targetRotX = (isMobile ? 0.04 : 0.05) - pointer.current.y * 0.06 * intensity;
    const targetRotZ = (isMobile ? 0.03 : 0.05) + Math.sin(t * 0.24) * (isMobile ? 0.008 : 0.01) * intensity;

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
        baseY + Math.sin(t * 0.5) * 0.018 * intensity - scroll * (isMobile ? 0.03 : 0.08),
        2.2,
        dt,
      );
      state.camera.position.z = MathUtils.damp(state.camera.position.z, baseCamZ, 2.6, dt);
    } else {
      g.rotation.set(isMobile ? 0.04 : 0.05, restRotY, isMobile ? 0.03 : 0.05);
      g.position.set(baseX, baseY, 0);
      state.camera.position.z = baseCamZ;
    }
  });

  return (
    <group
      ref={group}
      rotation={[isMobile ? 0.04 : 0.05, isMobile ? -0.22 : -0.3, isMobile ? 0.03 : 0.05]}
      position={[baseX, baseY, 0]}
    >
      <WatchModel
        url={HERO_WATCH.modelUrl}
        targetSize={targetSize}
        envMapIntensity={1.35}
        onReady={handlePrepared}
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
  mediaFrame: { top: number; bottom: number } | null;
  onReady: () => void;
}) {
  return (
    <Canvas
      frameloop={animate ? (active ? (lowPower ? "demand" : "always") : "never") : "demand"}
      dpr={lowPower ? [1, 2] : [1, 1.85]}
      camera={{ position: [0, 0, 8.4], fov: 26 }}
      gl={{
        antialias: true,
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
      <Environment resolution={lowPower ? 128 : 256} frames={1}>
        <Lightformer form="rect" intensity={5.2} position={[1, 5, 4]} scale={[10, 3, 1]} color="#fff3df" />
        <Lightformer form="rect" intensity={2.8} position={[-6, 0.5, 2.5]} scale={[2.5, 8, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={2.4} position={[6, 1, -2]} scale={[2, 8, 1]} color="#d98a98" />
        <Lightformer form="circle" intensity={2.2} position={[0, -4, 3]} scale={4} color="#ffffff" />
      </Environment>
      <Suspense fallback={null}>
        <ResponsiveRig animate={animate} mediaFrame={mediaFrame} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
