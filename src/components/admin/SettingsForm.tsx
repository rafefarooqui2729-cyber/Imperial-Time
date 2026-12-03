"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest } from "./api";

export default function SettingsForm({ whatsapp }: { whatsapp: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await apiRequest("/api/admin/settings", "PUT", { whatsappNumber: new FormData(e.currentTarget).get("whatsapp") ?? "" });
      setMsg({ ok: true, text: "Settings saved." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Save failed" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} method="post" className="mt-10 max-w-lg space-y-8">
      <div>
        <label className="label" htmlFor="whatsapp">Business WhatsApp number</label>
        <input id="whatsapp" name="whatsapp" defaultValue={whatsapp} inputMode="tel" placeholder="e.g. 15551234567" className="field" maxLength={24} />
        <p className="mt-2 text-xs text-stone">International format, digits only, without “+” or leading zeros. Every product enquiry link uses this number.</p>
      </div>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-ink" : "text-burgundy"}`}>{msg.text}</p>}
      <button className="btn btn-solid" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
