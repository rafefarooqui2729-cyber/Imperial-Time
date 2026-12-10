"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { slugInput, slugify } from "@/lib/utils";
import { apiRequest, uploadFile } from "./api";

type Item = { id: number; name: string; slug: string; description: string; logoUrl?: string | null; productCount: number };

function LogoField({ initial }: { initial: string | null | undefined }) {
  const [url, setUrl] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function onFile(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      setUrl(await uploadFile(file, "image"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <span className="label">Logo (optional)</span>
      <div className="flex flex-wrap items-center gap-4">
        {url && (
          <span className="relative block h-14 w-20 bg-bone">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url.replace(/-1600\.webp$/, "-480.webp")} alt="Brand logo preview" className="h-full w-full object-contain p-1" />
            <button type="button" aria-label="Remove logo" onClick={() => setUrl("")} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-charcoal text-paper">
              <Trash2 size={12} />
            </button>
          </span>
        )}
        <label className="btn btn-line cursor-pointer gap-2 !min-h-10 !px-4">
          <ImagePlus size={14} /> {busy ? "Uploading…" : url ? "Replace logo" : "Upload logo"}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={(e) => onFile(e.target.files)} />
        </label>
      </div>
      <input type="hidden" name="logoUrl" value={url} />
      {error && <p role="alert" className="mt-2 text-xs text-burgundy">{error}</p>}
      <p className="mt-2 text-xs text-stone">Square or wide logos both work. Images are optimised automatically.</p>
    </div>
  );
}

export default function TaxonomyManager({ kind, singular, items }: { kind: "brands" | "categories"; singular: string; items: Item[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const withLogo = kind === "brands";

  async function save(e: FormEvent<HTMLFormElement>, id?: number) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(id ? `/api/admin/${kind}/${id}` : `/api/admin/${kind}`, id ? "PUT" : "POST", {
        name: fd.get("name"),
        slug: fd.get("slug") || undefined,
        description: fd.get("description") || "",
        ...(withLogo ? { logoUrl: fd.get("logoUrl") || null } : {}),
      });
      if (!id) form.reset();
      if (!id) setFormKey((k) => k + 1);
      setEditing(null);
      setNotice(`${id ? "Updated" : "Added"} ${singular}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/api/admin/${kind}/${id}`, "DELETE");
      setConfirmId(null);
      setNotice(`Deleted ${singular}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-10 grid gap-14 lg:grid-cols-12">
      <div className="lg:col-span-7">
        {error && <p role="alert" className="mb-6 border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy">{error}</p>}
        {notice && <p role="status" className="mb-6 border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy">{notice}</p>}
        {items.length === 0 ? (
          <p className="border-y border-charcoal/15 py-12 text-center text-stone">No {kind} yet.</p>
        ) : (
          <ul className="border-t border-charcoal/15">
            {items.map((it) => (
              <li key={it.id} className="border-b border-charcoal/15 py-5">
                {editing === it.id ? (
                  <form onSubmit={(e) => save(e, it.id)} method="post" className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div><label className="label" htmlFor={`n${it.id}`}>Name</label><input id={`n${it.id}`} name="name" defaultValue={it.name} required className="field" maxLength={80} /></div>
                      <div><label className="label" htmlFor={`s${it.id}`}>Slug</label><input id={`s${it.id}`} name="slug" defaultValue={it.slug} className="field" maxLength={96} onChange={(e) => { e.currentTarget.value = slugInput(e.currentTarget.value); }} onBlur={(e) => { e.currentTarget.value = slugify(e.currentTarget.value); }} /></div>
                    </div>
                    <div><label className="label" htmlFor={`d${it.id}`}>Description</label><textarea id={`d${it.id}`} name="description" defaultValue={it.description} className="field" rows={2} maxLength={2000} /></div>
                    {withLogo && <LogoField initial={it.logoUrl} />}
                    <div className="flex gap-3">
                      <button className="btn btn-solid !min-h-10" disabled={busy}>Save</button>
                      <button type="button" className="btn btn-line !min-h-10" onClick={() => setEditing(null)}>Cancel</button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      {withLogo && it.logoUrl && (
                        <span className="mt-1 block h-12 w-16 shrink-0 bg-bone">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={it.logoUrl.replace(/-1600\.webp$/, "-480.webp")} alt="" className="h-full w-full object-contain p-1" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="serif break-words text-2xl">{it.name}</p>
                        <p className="text-xs text-stone">/{it.slug} · {it.productCount} {it.productCount === 1 ? "product" : "products"}</p>
                        {it.description && <p className="mt-1 max-w-md break-words text-sm text-stone">{it.description}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <button type="button" className="eyebrow link-u py-2" onClick={() => { setEditing(it.id); setNotice(null); }}>Edit</button>
                      {confirmId === it.id ? (
                        <div role="group" aria-label={`Confirm deletion of ${it.name}`} className="flex flex-wrap items-center gap-3 bg-burgundy px-3 py-2 text-xs text-paper">
                          <span>Delete “{it.name}”?</span>
                          <button type="button" className="eyebrow underline" disabled={busy} onClick={() => remove(it.id)}>Yes</button>
                          <button type="button" className="eyebrow underline" onClick={() => setConfirmId(null)} autoFocus>Cancel</button>
                        </div>
                      ) : (
                        <button type="button" className="eyebrow link-u py-2 text-burgundy" onClick={() => { setConfirmId(it.id); setNotice(null); }}>Delete</button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <form key={formKey} onSubmit={(e) => save(e)} method="post" className="space-y-6 bg-paper p-4 sm:p-6 lg:col-span-5 lg:self-start">
        <h2 className="serif text-3xl">Add {singular}</h2>
        <div><label className="label" htmlFor="new-name">Name *</label><input id="new-name" name="name" required className="field" maxLength={80} /></div>
        <div><label className="label" htmlFor="new-slug">Slug (optional)</label><input id="new-slug" name="slug" className="field" maxLength={96} placeholder="auto-generated" onChange={(e) => { e.currentTarget.value = slugInput(e.currentTarget.value); }} onBlur={(e) => { e.currentTarget.value = slugify(e.currentTarget.value); }} /></div>
        <div><label className="label" htmlFor="new-desc">Description</label><textarea id="new-desc" name="description" className="field" rows={3} maxLength={2000} /></div>
        {withLogo && <LogoField initial={null} />}
        <button className="btn btn-solid w-full" disabled={busy}>{busy ? "Saving…" : `Add ${singular}`}</button>
      </form>
    </div>
  );
}
