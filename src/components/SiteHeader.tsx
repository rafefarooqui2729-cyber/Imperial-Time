"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/products", label: "Collection" },
  { href: "/brands", label: "Brands" },
  { href: "/about", label: "About" },
  { href: "/#story", label: "Maison" },
  { href: "/#enquiry", label: "Enquiry" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname; // menu auto-closes on navigation
  const [scrolled, setScrolled] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const home = pathname === "/";
  const overlay = home && !scrolled && !open;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const menu = menuRef.current;
    const focusable = () =>
      Array.from(menu?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
    focusable()[0]?.focus();
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenAt(null);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = !!menu?.contains(active);
      if (e.shiftKey && (!inside || active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || active === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previouslyFocused?.focus?.();
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
        overlay ? "on-dark bg-transparent text-ivory" : "border-b border-charcoal/10 bg-paper/95 text-charcoal backdrop-blur"
      } ${open ? "on-dark !bg-charcoal !text-ivory" : ""}`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-paper focus:p-3 focus:text-charcoal">
        Skip to content
      </a>
      <div className="container-x flex h-[4.5rem] items-center justify-between gap-4">
        <Link
          href="/"
          className="serif whitespace-nowrap text-[1rem] font-medium uppercase tracking-[0.22em] sm:text-[1.12rem] sm:tracking-[0.3em]"
          aria-label="Imperial Time Luxe — home"
        >
          Imperial<span className="mx-1.5 text-gold">·</span>Time
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex lg:gap-10">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="link-u eyebrow whitespace-nowrap"
              aria-current={pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href) && !l.href.includes("#")) ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <button
          ref={triggerRef}
          className="grid h-11 w-11 shrink-0 place-items-center md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls={open ? "mobile-menu" : undefined}
          onClick={() => setOpenAt(open ? null : pathname)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <nav ref={menuRef} id="mobile-menu" aria-label="Mobile" className="on-dark fixed inset-x-0 top-[4.5rem] bottom-0 flex flex-col justify-between bg-charcoal px-6 pb-10 pt-10 text-ivory md:hidden">
          <ul className="space-y-6">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="display block text-5xl" onClick={() => setOpenAt(null)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="eyebrow text-ivory/50">Enquire &amp; order via WhatsApp</p>
        </nav>
      )}
    </header>
  );
}
