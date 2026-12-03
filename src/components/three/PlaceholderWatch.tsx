"use client";

import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";

/**
 * DEVELOPMENT PLACEHOLDER — a generic, unbranded procedural watch.
 * It is NOT a model of any real Rolex / Omega / Seiko / Jacob & Co. product.
 * Replace with real GLB assets per product (admin > product > 3D model).
 */
export function PlaceholderWatch({ segments = 64, live = true }: { segments?: number; live?: boolean }) {
  const hour = useRef<Group>(null);
  const minute = useRef<Group>(null);
  const second = useRef<Group>(null);

  const setHands = () => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const h = (d.getHours() % 12) + m / 60;
    if (second.current) second.current.rotation.z = -(s / 60) * Math.PI * 2;
    if (minute.current) minute.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (hour.current) hour.current.rotation.z = -(h / 12) * Math.PI * 2;
  };

  useLayoutEffect(setHands);
  useFrame(() => {
    if (live) setHands();
  });

  const steel = <meshStandardMaterial color="#cfcfcb" metalness={1} roughness={0.22} />;
  const dark = <meshStandardMaterial color="#18120f" metalness={0.6} roughness={0.35} />;

  return (
    <group>
      {/* case */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1, 1, 0.3, segments]} />
        {steel}
      </mesh>
      {/* bezel */}
      <mesh position={[0, 0, 0.15]}>
        <torusGeometry args={[0.96, 0.075, 24, segments * 2]} />
        <meshStandardMaterial color="#2b1217" metalness={0.9} roughness={0.28} />
      </mesh>
      {/* dial */}
      <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.9, 0.9, 0.02, segments]} />
        <meshStandardMaterial color="#1b1517" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* hour indices */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const major = i % 3 === 0;
        return (
          <mesh
            key={i}
            position={[Math.sin(a) * 0.74, Math.cos(a) * 0.74, 0.16]}
            rotation={[0, 0, -a]}
          >
            <boxGeometry args={[major ? 0.07 : 0.04, major ? 0.19 : 0.1, 0.02]} />
            <meshStandardMaterial color="#e8dcc0" metalness={0.8} roughness={0.3} emissive="#3a3220" />
          </mesh>
        );
      })}
      {/* hands */}
      <group ref={hour} position={[0, 0, 0.19]}>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.07, 0.46, 0.02]} />
          {steel}
        </mesh>
      </group>
      <group ref={minute} position={[0, 0, 0.215]}>
        <mesh position={[0, 0.32, 0]}>
          <boxGeometry args={[0.045, 0.68, 0.02]} />
          {steel}
        </mesh>
      </group>
      <group ref={second} position={[0, 0, 0.24]}>
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[0.014, 0.8, 0.01]} />
          <meshStandardMaterial color="#9a2a3a" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.05, 24]} />
        {steel}
      </mesh>
      {/* crystal */}
      <mesh position={[0, 0, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.9, 0.9, 0.015, segments]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.1} roughness={0} clearcoat={1} />
      </mesh>
      {/* crown */}
      <mesh position={[1.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.09, 0.2, 24]} />
        {steel}
      </mesh>
      {/* lugs */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} position={[sx * 0.62, sy * 1.02, 0]}>
            <boxGeometry args={[0.2, 0.46, 0.22]} />
            {steel}
          </mesh>
        )),
      )}
      {/* strap */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, s * 1.75, -0.04]}>
            <boxGeometry args={[1.05, 1.3, 0.1]} />
            {dark}
          </mesh>
          <mesh position={[0, s * 2.7, -0.3]} rotation={[s * 0.4, 0, 0]}>
            <boxGeometry args={[1.0, 1.2, 0.1]} />
            {dark}
          </mesh>
        </group>
      ))}
    </group>
  );
}
