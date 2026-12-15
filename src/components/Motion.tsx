"use client";

import { useEffect, useRef, type ReactNode } from "react";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type RevealCallback = () => void;
const revealCallbacks = new WeakMap<Element, RevealCallback>();
let sharedRevealObserver: IntersectionObserver | null = null;

function getRevealObserver(): IntersectionObserver | null {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) return null;
  if (!sharedRevealObserver) {
    sharedRevealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const cb = revealCallbacks.get(entry.target);
          sharedRevealObserver?.unobserve(entry.target);
          revealCallbacks.delete(entry.target);
          cb?.();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
    );
  }
  return sharedRevealObserver;
}

/**
 * Lightweight fade/translate reveal on scroll using a shared IntersectionObserver.
 * Elements already inside or near the initial viewport stay visible immediately
 * so above-the-fold content and LCP never suffer an opacity-0 delay.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 28,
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

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) return;

    const io = getRevealObserver();
if (!io) return;

el.style.willChange = "transform, opacity";
el.style.opacity = "0";
el.style.transform = `translate3d(0, ${y}px, 0)`;
el.style.transition = `opacity 720ms cubic-bezier(0.2, 0.7, 0.2, 1) ${Math.round(delay * 1000)}ms, transform 720ms cubic-bezier(0.2, 0.7, 0.2, 1) ${Math.round(delay * 1000)}ms`;
    let cleanupTimer = 0;
    revealCallbacks.set(el, () => {
      el.style.opacity = "1";
      el.style.transform = "translate3d(0, 0, 0)";
      cleanupTimer = window.setTimeout(() => {
        el.style.willChange = "auto";
        el.style.transition = "";
        el.style.transform = "";
        el.style.opacity = "";
      }, 780 + Math.round(delay * 1000));
    });
    io.observe(el);

    return () => {
      window.clearTimeout(cleanupTimer);
      io.unobserve(el);
      revealCallbacks.delete(el);
    };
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

    let cancelled = false;
    let revertCtx: (() => void) | undefined;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ default: gsap }, { ScrollTrigger }]) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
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
      revertCtx = () => ctx.revert();
    });

    return () => {
      cancelled = true;
      revertCtx?.();
    };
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

    let cancelled = false;
    let revertCtx: (() => void) | undefined;
    let played = false;

    const play = () => {
      if (played || cancelled || !el) return;
      played = true;
      void import("gsap").then(({ default: gsap }) => {
        if (cancelled) return;
        const ctx = gsap.context(() => {
          gsap.fromTo(
            "[data-hero]",
            { y: 12, opacity: 0.92 },
            {
              y: 0,
              opacity: 1,
              duration: 0.5,
              stagger: 0.06,
              ease: "power3.out",
              clearProps: "transform,opacity",
            },
          );
        }, el);
        revertCtx = () => ctx.revert();
      });
    };

    const loaderSkipped = document.documentElement.dataset.loaderSeen === "1" || window.__itlLoaderLeaving;
    if (loaderSkipped) {
      play();
      return () => {
        cancelled = true;
        revertCtx?.();
      };
    }

    const fallback = window.setTimeout(play, 2600);
    const onLeaving = () => {
      window.clearTimeout(fallback);
      play();
    };
    window.addEventListener("itl:loader-leaving", onLeaving, { once: true });

    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
      window.removeEventListener("itl:loader-leaving", onLeaving);
      revertCtx?.();
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
