"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { SiteSettings } from "@/lib/settings";
import { apiRequest } from "./api";

export default function SettingsForm({ settings }: { settings: SiteSettings }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setMsg(null);
    try {
      await apiRequest("/api/admin/settings", "PUT", {
        whatsappNumber: fd.get("whatsappNumber") ?? "",
        contactEmail: fd.get("contactEmail") ?? "",
        instagramUrl: fd.get("instagramUrl") ?? "",
        facebookUrl: fd.get("facebookUrl") ?? "",
        seoDescription: fd.get("seoDescription") ?? "",
        heroIntro: fd.get("heroIntro") ?? "",
      });
      setMsg({ ok: true, text: "Settings saved." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Save failed" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} method="post" className="mt-10 grid max-w-4xl gap-x-12 gap-y-10 lg:grid-cols-12" noValidate>
      <div className="space-y-8 lg:col-span-6">
        <div>
          <label className="label" htmlFor="whatsappNumber">Business WhatsApp number</label>
          <input id="whatsappNumber" name="whatsappNumber" defaultValue={settings.whatsappNumber} inputMode="tel" placeholder="e.g. 15551234567" className="field" maxLength={24} />
          <p className="mt-2 text-xs leading-relaxed text-stone">International format, digits only, without “+” or leading zeros. Every product enquiry link uses this number.</p>
        </div>
        <div>
          <label className="label" htmlFor="contactEmail">Contact email</label>
          <input id="contactEmail" name="contactEmail" type="email" defaultValue={settings.contactEmail} placeholder="e.g. enquiries@example.com" className="field" maxLength={200} />
          <p className="mt-2 text-xs leading-relaxed text-stone">Shown on the contact page and in the footer when configured.</p>
        </div>
        <div>
          <label className="label" htmlFor="instagramUrl">Instagram URL</label>
          <input id="instagramUrl" name="instagramUrl" type="url" defaultValue={settings.instagramUrl} placeholder="https://instagram.com/…" className="field" maxLength={500} />
        </div>
        <div>
          <label className="label" htmlFor="facebookUrl">Facebook URL</label>
          <input id="facebookUrl" name="facebookUrl" type="url" defaultValue={settings.facebookUrl} placeholder="https://facebook.com/…" className="field" maxLength={500} />
        </div>
      </div>

      <div className="space-y-8 lg:col-span-6">
        <div>
          <label className="label" htmlFor="heroIntro">Homepage hero introduction</label>
          <textarea id="heroIntro" name="heroIntro" defaultValue={settings.heroIntro} className="field min-h-28 resize-y" maxLength={400} />
          <p className="mt-2 text-xs leading-relaxed text-stone">The supporting paragraph beneath “Time. Redefined.” Leave empty to restore the default.</p>
        </div>
        <div>
          <label className="label" htmlFor="seoDescription">Default SEO description</label>
          <textarea id="seoDescription" name="seoDescription" defaultValue={settings.seoDescription} className="field min-h-28 resize-y" maxLength={320} />
          <p className="mt-2 text-xs leading-relaxed text-stone">Used as the site-wide meta description when a page has no more specific description.</p>
        </div>
        <div className="border-l-2 border-charcoal/20 pl-4 text-xs leading-relaxed text-stone">
          <p>Prices are displayed in Indian Rupees (₹) with Indian digit grouping, for example ₹1,25,000. Enter the amount in rupees in the product editor.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6 border-t border-charcoal/15 pt-8 lg:col-span-12">
        <button className="btn btn-solid" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-ink" : "text-burgundy"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
