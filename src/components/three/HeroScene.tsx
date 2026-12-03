"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF, useProgress } from "@react-three/drei";
import { ACESFilmicToneMapping, MathUtils, type Group } from "three";
import { HERO_WATCH } from "@/lib/watch-assets";
import WatchModel from "./WatchModel";

useGLTF.preload(HERO_WATCH.modelUrl);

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

function ResponsiveRig({ animate, onReady }: { animate: boolean; onReady: () => void }) {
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

  // Desktop/tablet keep the monumental macro dial backdrop. On mobile portrait
  // (< 768px), zoom out and center slightly higher so the full watch case,
  // dial, crown, and bracelet sit uncropped with generous surrounding space.
  const aspect = width / Math.max(height, 1);
  const isPortrait = width < 768;
  const isTablet = width >= 768 && width < 1024;

  const targetSize = isPortrait ? 3.65 : isTablet ? 5.5 : 5.7;
  const baseCamZ = isPortrait ? (width < 360 ? 14.8 : width < 400 ? 13.1 : 12.5) : isTablet ? 8.6 : 8.4;
  const baseX = isPortrait ? (width < 360 ? 0.27 : 0.2) : isTablet ? 0.78 : Math.min(1.35, Math.max(0.85, aspect * 0.65));
  const baseY = isPortrait ? 0.62 : 0.0;
  const cameraInitialized = useRef(false);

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
    const intensity = isPortrait ? 0.45 : 1;

    // Gentle dial-forward campaign orientation with subtle pointer parallax and
    // restrained scroll depth, keeping the dial centered in its background zone.
    const restRotY = isPortrait ? -0.2 : -0.28;
    const targetRotY = restRotY + Math.sin(t * 0.18) * 0.06 * intensity + pointer.current.x * 0.12 * intensity;
    const targetRotX = 0.05 - pointer.current.y * 0.07 * intensity;
    const targetRotZ = 0.05 + Math.sin(t * 0.24) * 0.01 * intensity;

    if (!cameraInitialized.current) {
      cameraInitialized.current = true;
      state.camera.position.z = baseCamZ;
    }

    if (animate) {
      g.rotation.y = MathUtils.damp(g.rotation.y, targetRotY, 2.2, dt);
      g.rotation.x = MathUtils.damp(g.rotation.x, targetRotX, 2.2, dt);
      g.rotation.z = MathUtils.damp(g.rotation.z, targetRotZ, 2.0, dt);
      g.position.x = MathUtils.damp(g.position.x, baseX, 2.6, dt);
      g.position.y = MathUtils.damp(
        g.position.y,
        baseY + Math.sin(t * 0.5) * 0.018 * intensity - scroll * 0.08,
        2.2,
        dt,
      );
      state.camera.position.z = MathUtils.damp(state.camera.position.z, baseCamZ, 2.6, dt);
    } else {
      g.rotation.set(0.05, restRotY, 0.05);
      g.position.set(baseX, baseY, 0);
      state.camera.position.z = baseCamZ;
    }
  });

  return (
    <group ref={group} rotation={[0.05, isPortrait ? -0.22 : -0.3, 0.05]} position={[baseX, baseY, 0]}>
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
  onReady,
}: {
  active: boolean;
  animate: boolean;
  lowPower: boolean;
  onReady: () => void;
}) {
  return (
    <Canvas
      frameloop={animate ? (active ? "always" : "never") : "demand"}
      dpr={lowPower ? [1, 1.4] : [1, 1.85]}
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
        <ResponsiveRig animate={animate} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
