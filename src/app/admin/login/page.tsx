import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getSession()) redirect("/admin/dashboard");
  return (
    <main className="grid min-h-svh md:grid-cols-2">
      <div className="on-dark hidden bg-[radial-gradient(ellipse_at_30%_40%,#4a1621_0%,#1b1a19_70%)] p-12 text-ivory md:flex md:flex-col md:justify-between">
        <p className="serif text-xl tracking-[0.3em] uppercase">Imperial · Time</p>
        <p className="display text-7xl">The<br /><em>Atelier</em></p>
      </div>
      <div className="flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-sm">
          <p className="eyebrow text-burgundy">Administration</p>
          <h1 className="display mt-3 text-4xl sm:text-5xl">Sign in</h1>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
