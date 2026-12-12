"use client";

import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Box3, Group, type Material, type Mesh, type Object3D, Vector3 } from "three";
import { HERO_WATCH } from "@/lib/watch-assets";
import { disposeWatchClock, installWatchClock, setWatchClockTime, type WatchClock } from "./watchClock";

type WatchModelProps = {
  url: string;
  /** Longest bounding-box edge, in world units. */
  targetSize?: number;
  /** Applied to the normalised wrapper (radians). */
  rotation?: [number, number, number];
  envMapIntensity?: number;
  onReady?: () => void;
  /** Drive the hour/minute/second hands from the visitor's local clock. */
  showTime?: boolean;
  /** Tick once per second instead of sweeping continuously. */
  reducedMotion?: boolean;
  /** Cap anisotropy on low-power devices. */
  lowPower?: boolean;
  /** Whether the viewer is visible, so the reduced-motion ticker may run. */
  active?: boolean;
};

type CacheRef = {
  count: number;
  scene: Object3D | null;
  timer: ReturnType<typeof setTimeout> | null;
};

const cacheRefs = new Map<string, CacheRef>();

function retain(url: string, scene: Object3D) {
  const entry = cacheRefs.get(url) ?? { count: 0, scene, timer: null };
  if (entry.timer) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }
  entry.count += 1;
  entry.scene = scene;
  cacheRefs.set(url, entry);
}

/** Dispose cached GPU resources only after every viewer using this URL has gone. */
function release(url: string) {
  const entry = cacheRefs.get(url);
  if (!entry) return;
  entry.count = Math.max(0, entry.count - 1);
  if (entry.count > 0) return;

  // Keep the lightweight hero watch cached across client-side navigations so
  // returning to the homepage renders immediately without re-decoding.
  if (url === HERO_WATCH.modelUrl) return;

  // Give React Strict Mode (and Suspense remounts) a moment before tearing down.
  entry.timer = setTimeout(() => {
    const current = cacheRefs.get(url);
    if (!current || current.count > 0) return;
    cacheRefs.delete(url);
    if (current.scene) disposeScene(current.scene);
    useGLTF.clear(url);
  }, 800);
}

function disposeScene(root: Object3D) {
  root.traverse((object) => {
    const mesh = object as Mesh;
    mesh.geometry?.dispose?.();
    const material = mesh.material as Material | Material[] | undefined;
    if (!material) return;
    const materials = Array.isArray(material) ? material : [material];
    for (const item of materials) {
      for (const value of Object.values(item)) {
        const maybeTexture = value as { isTexture?: boolean; dispose?: () => void } | null;
        if (maybeTexture?.isTexture) maybeTexture.dispose?.();
      }
      item.dispose();
    }
  });
}

function tuneMaterials(root: Object3D, envMapIntensity: number, anisotropy: number) {
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const material = mesh.material as Material | Material[] | undefined;
    if (!material) return;
    const materials = Array.isArray(material) ? material : [material];
    for (const item of materials) {
      const standard = item as Material & { envMapIntensity?: number };
      if (typeof standard.envMapIntensity === "number") standard.envMapIntensity = envMapIntensity;
      // Dial printing and brushed normal maps are viewed at oblique angles.
      // Anisotropic filtering keeps those fine lines legible on phone screens.
      for (const value of Object.values(item)) {
        const texture = value as { isTexture?: boolean; anisotropy?: number; needsUpdate?: boolean } | null;
        if (!texture?.isTexture) continue;
        texture.anisotropy = anisotropy;
        texture.needsUpdate = true;
      }
      item.needsUpdate = true;
    }
  });
}

/**
 * Loads a genuine glTF/GLB watch and normalises it so every scene frames it the
 * same way. The URL is cached by drei while mounted, then released with its GPU
 * resources once the last viewer using it unmounts.
 */
export default function WatchModel({
  url,
  targetSize = 5,
  rotation = [0, 0, 0],
  envMapIntensity = 1.15,
  onReady,
  showTime = false,
  reducedMotion = false,
  lowPower = false,
  active = true,
}: WatchModelProps) {
  const { scene } = useGLTF(url);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const readyRef = useRef(onReady);
  const dateRef = useRef<Date | null>(null);

  useEffect(() => {
    readyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    retain(url, scene);
    return () => release(url);
  }, [url, scene]);

  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);

    const box = new Box3().setFromObject(clone);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const longest = Math.max(size.x, size.y, size.z) || 1;
    const anisotropy = lowPower ? 4 : Math.min(8, gl.capabilities.getMaxAnisotropy());

    tuneMaterials(clone, envMapIntensity, anisotropy);

    // Hero only: detach the modelled hour/minute/second hands into pivot groups
    // so they can follow the visitor's clock. The product viewer stays static.
    const clock = showTime ? installWatchClock(clone) : null;

    // Shift the clone so its bounding-box centre sits at the group origin, then
    // scale the wrapper. Keeping the offset on an inner group means the scale is
    // applied to the offset as well.
    const inner = new Group();
    inner.add(clone);
    inner.position.copy(center).multiplyScalar(-1);

    const wrapper = new Group();
    wrapper.add(inner);
    wrapper.scale.setScalar(targetSize / longest);
    return { wrapper, clock };
  }, [scene, targetSize, envMapIntensity, gl, showTime, lowPower]);

  useEffect(() => {
    const clock = prepared.clock;
    if (!clock) return;
    return () => disposeWatchClock(clock);
  }, [prepared]);

  useEffect(() => {
    const clock = prepared.clock;
    if (!clock || !showTime || !reducedMotion || !active) return;

    // Reduced motion keeps the cinematic pose still and advances the hands in
    // one-second steps. Reading Date on every tick means there is no drift, and
    // returning to the tab or viewport resynchronises immediately.
    const date = new Date();
    const sync = () => {
      date.setTime(Date.now());
      setWatchClockTime(clock, date);
      invalidate();
    };
    sync();
    const id = window.setInterval(sync, 1000);
    const resync = () => {
      if (!document.hidden) sync();
    };
    document.addEventListener("visibilitychange", resync);
    window.addEventListener("focus", resync);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", resync);
      window.removeEventListener("focus", resync);
    };
  }, [prepared, showTime, reducedMotion, active, invalidate]);

  useFrame(() => {
    const clock = prepared.clock;
    if (!clock || !showTime || reducedMotion) return;
    const date = dateRef.current ?? (dateRef.current = new Date());
    date.setTime(Date.now());
    setWatchClockTime(clock, date);
  });

  useEffect(() => {
    const frame = requestAnimationFrame(() => readyRef.current?.());
    return () => cancelAnimationFrame(frame);
  }, [prepared]);

  return <primitive object={prepared.wrapper} rotation={rotation} />;
}
