"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { apiRequest } from "./api";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="eyebrow inline-flex items-center gap-2 hover:text-burgundy"
      onClick={async () => {
        await apiRequest("/api/admin/logout", "POST").catch(() => {});
        router.replace("/admin/login");
        router.refresh();
      }}
    >
      <LogOut size={14} aria-hidden /> Sign out
    </button>
  );
}
