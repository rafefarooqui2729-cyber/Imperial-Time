"use client";

import { Suspense, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { ACESFilmicToneMapping, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import WatchModel from "./WatchModel";
import { PlaceholderWatch } from "./PlaceholderWatch";

export type ViewerApi = {
  rotate: (radians: number) => void;
  zoom: (factor: number) => void;
  reset: () => void;
};

const HOME = new Vector3(0, 0.2, 9.6);
const MIN_DISTANCE = 5.4;
const MAX_DISTANCE = 13.5;

function Bridge({ apiRef }: { apiRef: Ref<ViewerApi> }) {
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);

  useImperativeHandle(
    apiRef,
    () => ({
      rotate: (r) => {
        controls?.setAzimuthalAngle(controls.getAzimuthalAngle() + r);
        controls?.update();
        invalidate();
      },
      zoom: (f) => {
        const target = controls?.target ?? new Vector3();
        const dir = camera.position.clone().sub(target);
        const len = Math.min(Math.max(dir.length() * f, MIN_DISTANCE), MAX_DISTANCE);
        camera.position.copy(target).add(dir.setLength(len));
        controls?.update();
        invalidate();
      },
      reset: () => {
        controls?.reset();
        camera.position.copy(HOME);
        controls?.update();
        invalidate();
      },
    }),
    [controls, camera, invalidate],
  );
  return null;
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

/**
 * The product viewer is portrait on phones and tablets, so the same world-space
 * model can fill more of the frame than it does on desktop. Scale it with the
 * canvas width instead of letting it crop at the bracelet.
 */
function ResponsiveWatch({ url, onReady }: { url: string; onReady: () => void }) {
  const width = useThree((s) => s.size.width);
  const targetSize = width < 420 ? 3.9 : width < 768 ? 4.35 : 5;

  return (
    <WatchModel
      url={url}
      targetSize={targetSize}
      rotation={[0.02, -0.18, 0.02]}
      envMapIntensity={1.3}
      onReady={onReady}
    />
  );
}

function ResponsiveShadow({ lowPower }: { lowPower: boolean }) {
  const width = useThree((s) => s.size.width);
  const y = width < 420 ? -2.08 : width < 768 ? -2.32 : -2.58;

  return (
    <ContactShadows
      position={[0, y, 0]}
      opacity={0.45}
      scale={12}
      blur={3}
      far={5}
      frames={1}
      resolution={lowPower ? 256 : 512}
    />
  );
}

export default function ProductScene({
  modelUrl,
  interactive,
  reducedMotion,
  lowPower,
  active,
  apiRef,
  onReady,
}: {
  modelUrl: string;
  interactive: boolean;
  reducedMotion: boolean;
  lowPower: boolean;
  active: boolean;
  apiRef: Ref<ViewerApi>;
  onReady: () => void;
}) {
  const isPlaceholder = modelUrl === "dev:placeholder";
  const [spinning, setSpinning] = useState(!reducedMotion);
  const resume = useRef<number | null>(null);

  const stopSpin = () => {
    if (resume.current) {
      window.clearTimeout(resume.current);
      resume.current = null;
    }
    setSpinning(false);
  };

  const scheduleSpin = () => {
    if (reducedMotion) return;
    if (resume.current) window.clearTimeout(resume.current);
    resume.current = window.setTimeout(() => {
      resume.current = null;
      setSpinning(true);
    }, 4500);
  };

  useEffect(
    () => () => {
      if (resume.current) window.clearTimeout(resume.current);
    },
    [],
  );

  const autorotate = interactive && spinning && !reducedMotion;

  return (
    <Canvas
      frameloop={autorotate && active ? "always" : "demand"}
      dpr={lowPower ? [1, 1.3] : [1, 1.75]}
      camera={{ position: [HOME.x, HOME.y, HOME.z], fov: 32 }}
      gl={{
        antialias: !lowPower,
        alpha: true,
        powerPreference: lowPower ? "default" : "high-performance",
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1.12,
      }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      data-product-canvas="true"
    >
      <ambientLight intensity={0.24} />
      <spotLight position={[4, 6, 6]} angle={0.46} penumbra={1} intensity={95} color="#ffe9c9" />
      <directionalLight position={[-5, 2, -3]} intensity={1.1} color="#c46a7a" />
      <Environment resolution={lowPower ? 128 : 256} frames={1}>
        <Lightformer form="rect" intensity={5} position={[0, 5, 4]} scale={[10, 3, 1]} color="#fff3df" />
        <Lightformer form="rect" intensity={2.6} position={[-6, 0, 2]} scale={[2, 8, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={2.4} position={[6, 1, -2]} scale={[2, 8, 1]} color="#d98a98" />
        <Lightformer form="circle" intensity={2.2} position={[0, -4, 3]} scale={4} color="#ffffff" />
      </Environment>
      <Suspense fallback={null}>
        {isPlaceholder ? (
          <group rotation={[-0.15, -0.3, 0.12]}>
            <PlaceholderWatch live={false} />
            <ReadySignal onReady={onReady} />
          </group>
        ) : (
          <ResponsiveWatch url={modelUrl} onReady={onReady} />
        )}
      </Suspense>
      <ResponsiveShadow lowPower={lowPower} />
      <OrbitControls
        makeDefault
        enabled={interactive}
        enablePan={false}
        enableDamping
        dampingFactor={0.075}
        rotateSpeed={0.7}
        zoomSpeed={0.65}
        minDistance={MIN_DISTANCE}
        maxDistance={MAX_DISTANCE}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI - 0.35}
        target={[0, 0, 0]}
        autoRotate={autorotate}
        autoRotateSpeed={0.55}
        onStart={stopSpin}
        onEnd={scheduleSpin}
      />
      <Bridge apiRef={apiRef} />
    </Canvas>
  );
}
