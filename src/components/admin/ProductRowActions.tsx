"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "./api";

export default function ProductRowActions({
  id,
  name,
  slug,
  featured,
  soldOut,
}: {
  id: number;
  name: string;
  slug: string;
  featured: boolean;
  soldOut: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  const patch = (body: object) => run(() => apiRequest(`/api/admin/products/${id}`, "PATCH", body));

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-x-4 gap-y-2 text-xs">
        <button disabled={busy} onClick={() => patch({ featured: !featured })} className="link-u eyebrow py-1" aria-pressed={featured}>
          {featured ? "Unfeature" : "Feature"}
        </button>
        <button disabled={busy} onClick={() => patch({ soldOut: !soldOut })} className="link-u eyebrow py-1" aria-pressed={soldOut}>
          {soldOut ? "Mark available" : "Mark sold out"}
        </button>
        <Link href={`/products/${slug}`} target="_blank" className="link-u eyebrow py-1">View</Link>
        <Link href={`/admin/products/${id}/edit`} className="link-u eyebrow py-1">Edit</Link>
        {!confirming && (
          <button disabled={busy} onClick={() => setConfirming(true)} className="link-u eyebrow py-1 text-burgundy">
            Delete
          </button>
        )}
      </div>
      {confirming && (
        <div role="alertdialog" aria-label={`Confirm deletion of ${name}`} className="flex flex-wrap items-center gap-3 bg-burgundy px-3 py-2 text-xs text-paper">
          <span>Delete “{name}” permanently?</span>
          <button disabled={busy} className="eyebrow underline" onClick={() => run(() => apiRequest(`/api/admin/products/${id}`, "DELETE"))}>
            Yes, delete
          </button>
          <button disabled={busy} className="eyebrow underline" onClick={() => setConfirming(false)} autoFocus>
            Cancel
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-burgundy">{error}</p>}
    </div>
  );
}
