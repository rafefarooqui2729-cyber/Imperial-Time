"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fade/translate reveal on scroll. No-ops under prefers-reduced-motion. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 36,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.1,
          delay,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        },
      );
    }, el);
    return () => ctx.revert();
  }, [delay, y]);
  return (
    <div ref={ref} className={className} data-reveal>
      {children}
    </div>
  );
}

/** Subtle scroll parallax for an image inside an overflow-hidden frame. */
export function Parallax({ children, className, amount = 8 }: { children: ReactNode; className?: string; amount?: number }) {
  const frame = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = frame.current;
    const i = inner.current;
    if (!f || !i || reduced()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        i,
        { yPercent: amount * -0.5 },
        {
          yPercent: amount * 0.5,
          ease: "none",
          scrollTrigger: { trigger: f, start: "top bottom", end: "bottom top", scrub: 0.6 },
        },
      );
    }, f);
    return () => ctx.revert();
  }, [amount]);
  return (
    <div ref={frame} className={`overflow-hidden ${className ?? ""}`}>
      <div ref={inner} className="h-[116%] w-full -translate-y-[7%]">
        {children}
      </div>
    </div>
  );
}

/** Staggered intro for elements marked with data-hero. */
export function HeroIntro({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;

    let ctx: gsap.Context | null = null;
    let played = false;

    const play = () => {
      if (played || !el) return;
      played = true;
      ctx = gsap.context(() => {
        gsap.fromTo(
          "[data-hero]",
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.1,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );
      }, el);
    };

    // Wait for the initial site curtain to begin lifting on first visit, or
    // run immediately if the curtain was already dismissed in this session.
    const loaderSkipped = document.documentElement.dataset.loaderSeen === "1" || window.__itlLoaderLeaving;
    if (loaderSkipped) {
      play();
      return () => ctx?.revert();
    }

    const fallback = window.setTimeout(play, 2500);
    const onLeaving = () => {
      window.clearTimeout(fallback);
      play();
    };
    window.addEventListener("itl:loader-leaving", onLeaving, { once: true });

    return () => {
      window.clearTimeout(fallback);
      window.removeEventListener("itl:loader-leaving", onLeaving);
      ctx?.revert();
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
