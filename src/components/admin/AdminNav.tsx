"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderTree, LayoutDashboard, Settings, Tags, Watch } from "lucide-react";

const nav = [
  { href: "/admin/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", Icon: Watch },
  { href: "/admin/brands", label: "Brands", Icon: Tags },
  { href: "/admin/categories", label: "Categories", Icon: FolderTree },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
] as const;

export default function AdminNav({ orientation = "vertical" }: { orientation?: "vertical" | "horizontal" }) {
  const pathname = usePathname();
  const horizontal = orientation === "horizontal";

  return (
    <nav
      aria-label="Admin"
      className={
        horizontal
          ? "flex gap-1 overflow-x-auto pb-1"
          : "mt-10 flex flex-col gap-1"
      }
    >
      {nav.map(({ href, label, Icon }) => {
        const active = pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`eyebrow inline-flex min-h-11 shrink-0 items-center gap-3 px-3 py-2 transition-colors ${
              active
                ? "bg-burgundy text-paper"
                : "text-charcoal/70 hover:bg-charcoal/5 hover:text-charcoal"
            }`}
          >
            <Icon size={15} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
