import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireAdminPage } from "@/lib/auth";
import LogoutButton from "@/components/admin/LogoutButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s — Admin" }, robots: { index: false, follow: false } };

const nav = [
  ["/admin/dashboard", "Dashboard"],
  ["/admin/products", "Products"],
  ["/admin/brands", "Brands"],
  ["/admin/categories", "Categories"],
  ["/admin/settings", "Settings"],
] as const;

export default async function PanelLayout({ children }: { children: ReactNode }) {
  if (process.env.DEMO_MODE === "true") redirect("/admin/login");
  const session = await requireAdminPage();
  return (
    <div className="min-h-svh bg-ivory">
      <header className="border-b border-charcoal/15 bg-paper">
        <div className="container-x flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4">
          <Link href="/admin/dashboard" className="serif whitespace-nowrap text-lg tracking-[0.22em] uppercase sm:tracking-[0.28em]">Imperial · Admin</Link>
          <nav aria-label="Admin" className="order-3 flex w-full flex-wrap gap-x-5 gap-y-1 md:order-none md:w-auto lg:gap-x-6">
            {nav.map(([href, label]) => (
              <Link key={href} href={href} className="eyebrow link-u inline-flex min-h-10 items-center py-1">{label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-4 sm:gap-5">
            <Link href="/" target="_blank" className="eyebrow link-u hidden sm:inline">View site ↗</Link>
            <span className="hidden text-xs text-stone lg:inline">{session.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="container-x py-8 sm:py-12">{children}</main>
    </div>
  );
}
