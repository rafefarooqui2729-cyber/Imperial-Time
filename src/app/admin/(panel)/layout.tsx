import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";
import LogoutButton from "@/components/admin/LogoutButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s — Admin" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: ReactNode }) {
  if (process.env.DEMO_MODE === "true") redirect("/admin/login");
  const session = await requireAdminPage();

  return (
    <div className="min-h-svh bg-ivory md:grid md:grid-cols-[15.5rem_minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="hidden border-r border-charcoal/15 bg-paper md:sticky md:top-0 md:flex md:h-svh md:flex-col md:px-6 md:py-7">
        <Link href="/admin/dashboard" className="serif block whitespace-nowrap text-lg uppercase tracking-[0.22em]">
          Imperial<span className="mx-1.5 text-gold">·</span>Admin
        </Link>
        <p className="eyebrow mt-2 text-stone">Catalogue management</p>

        <AdminNav />

        <div className="mt-auto border-t border-charcoal/15 pt-5">
          <Link href="/" target="_blank" className="eyebrow inline-flex items-center gap-2 text-charcoal/70 hover:text-burgundy">
            View site <ArrowUpRight size={13} aria-hidden />
          </Link>
          <p className="mt-4 break-all text-xs text-stone">{session.email}</p>
          <div className="mt-3">
            <LogoutButton />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="border-b border-charcoal/15 bg-paper md:hidden">
          <div className="container-x flex items-center justify-between gap-4 py-3">
            <Link href="/admin/dashboard" className="serif whitespace-nowrap text-base uppercase tracking-[0.22em]">
              Imperial<span className="mx-1 text-gold">·</span>Admin
            </Link>
            <LogoutButton />
          </div>
          <div className="container-x pb-2">
            <AdminNav orientation="horizontal" />
          </div>
        </header>
        <main className="container-x py-8 sm:py-12">{children}</main>
      </div>
    </div>
  );
}
