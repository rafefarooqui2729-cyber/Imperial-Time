"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

/** Editorial page transition: soft rise + fade on every navigation. */
export default function Template({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(el, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", clearProps: "transform,opacity" });
    return () => {
      tween.kill();
    };
  }, []);
  return <div ref={ref}>{children}</div>;
}
