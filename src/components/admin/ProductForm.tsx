"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Plus, Star, Trash2, Upload } from "lucide-react";
import { PRODUCT_COLORS } from "@/lib/colors";
import { slugInput, slugify } from "@/lib/utils";
import { apiRequest, uploadFile } from "./api";

export type ProductFormValues = {
  id?: number;
  name: string;
  slug: string;
  reference: string;
  brandId: string;
  categoryId: string;
  price: string;
  description: string;
  images: string[];
  model3d: string;
  colors: string[];
  specifications: { label: string; value: string }[];
  availability: string;
  soldOut: boolean;
  featured: boolean;
};

export const emptyProduct: ProductFormValues = {
  name: "",
  slug: "",
  reference: "",
  brandId: "",
  categoryId: "",
  price: "",
  description: "",
  images: [],
  model3d: "",
  colors: [],
  specifications: [],
  availability: "available",
  soldOut: false,
  featured: false,
};

type Opt = { id: number; name: string };

export default function ProductForm({
  initial,
  brands,
  categories,
}: {
  initial: ProductFormValues;
  brands: Opt[];
  categories: Opt[];
}) {
  const router = useRouter();
  const [v, setV] = useState<ProductFormValues>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const imgInput = useRef<HTMLInputElement>(null);
  const editing = initial.id !== undefined;

  const set = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) => setV((s) => ({ ...s, [k]: val }));

  async function onImages(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) {
        if (f.size > 12 * 1024 * 1024) throw new Error(`${f.name} exceeds 12 MB`);
        urls.push(await uploadFile(f, "image"));
      }
      setV((s) => ({ ...s, images: [...s.images, ...urls].slice(0, 12) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (imgInput.current) imgInput.current.value = "";
    }
  }

  async function onModel(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setError(null);
    setUploading(true);
    try {
      set("model3d", await uploadFile(f, "model"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const move = (i: number, d: -1 | 1) =>
    setV((s) => {
      const arr = [...s.images];
      const j = i + d;
      if (j < 0 || j >= arr.length) return s;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...s, images: arr };
    });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!v.name.trim()) return setError("Product name is required");
    if (!v.brandId) return setError("Select a brand");
    setBusy(true);
    const body = {
      name: v.name,
      slug: v.slug || undefined,
      reference: v.reference || null,
      brandId: Number(v.brandId),
      categoryId: v.categoryId ? Number(v.categoryId) : null,
      price: v.price.trim() === "" ? null : Number(v.price),
      description: v.description,
      images: v.images,
      model3d: v.model3d.trim() || null,
      colors: v.colors,
      specifications: v.specifications.filter((s) => s.label.trim() && s.value.trim()),
      availability: v.availability,
      soldOut: v.soldOut,
      featured: v.featured,
    };
    try {
      if (editing) await apiRequest(`/api/admin/products/${initial.id}`, "PUT", body);
      else await apiRequest("/api/admin/products", "POST", body);
      router.push(`/admin/products?saved=${editing ? "updated" : "created"}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
      setBusy(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <form onSubmit={onSubmit} method="post" className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-12" noValidate>
      {error && (
        <p role="alert" className="border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy lg:col-span-12">
          {error}
        </p>
      )}

      <div className="space-y-8 lg:col-span-7">
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">Product name *</label>
            <input id="name" className="field" value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={160} required />
          </div>
          <div>
            <label className="label" htmlFor="slug">Slug (URL)</label>
            <input
              id="slug"
              className="field"
              value={v.slug}
              onChange={(e) => set("slug", slugInput(e.target.value))}
              onBlur={() => set("slug", slugify(v.slug))}
              placeholder="auto-generated from name"
              maxLength={120}
            />
          </div>
          <div>
            <label className="label" htmlFor="reference">Reference (optional)</label>
            <input id="reference" className="field" value={v.reference} onChange={(e) => set("reference", e.target.value)} maxLength={80} />
          </div>
          <div>
            <label className="label" htmlFor="brand">Brand *</label>
            <select id="brand" className="field" value={v.brandId} onChange={(e) => set("brandId", e.target.value)} required>
              <option value="">Select a brand…</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            {brands.length === 0 && <p className="mt-1 text-xs text-burgundy">No brands yet — <Link className="underline" href="/admin/brands">add one first</Link>.</p>}
          </div>
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select id="category" className="field" value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">None</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="price">Price in ₹ (leave empty for “price on request”)</label>
            <input id="price" className="field" type="number" min={0} step="0.01" inputMode="decimal" value={v.price} onChange={(e) => set("price", e.target.value)} />
            <p className="mt-1 text-xs text-stone">Amount in Indian Rupees. Displayed with Indian digit grouping, e.g. ₹1,25,000.</p>
          </div>
          <div>
            <label className="label" htmlFor="availability">Availability</label>
            <select id="availability" className="field" value={v.availability} onChange={(e) => set("availability", e.target.value)}>
              <option value="available">Available</option>
              <option value="limited">Limited availability</option>
              <option value="on_request">Available on request</option>
            </select>
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="label">Colour options</legend>
            <div className="mt-1 flex flex-wrap gap-x-5 gap-y-2.5">
              {PRODUCT_COLORS.map((c) => (
                <label key={c.slug} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#5b1a25]"
                    checked={v.colors.includes(c.slug)}
                    onChange={(e) =>
                      set(
                        "colors",
                        e.target.checked ? [...v.colors, c.slug] : v.colors.filter((s) => s !== c.slug),
                      )
                    }
                  />
                  <span
                    aria-hidden
                    className="inline-block h-3 w-3 rounded-full ring-1 ring-inset ring-charcoal/25"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-stone">
              Select only colours this watch is genuinely available in. Leave all unchecked if the colour is not confirmed.
            </p>
          </fieldset>
        </div>

        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" className="field min-h-40 resize-y" value={v.description} onChange={(e) => set("description", e.target.value)} maxLength={6000} />
          <p className="mt-1 text-xs text-stone">Separate paragraphs with a blank line.</p>
        </div>

        <fieldset>
          <legend className="label">Specifications</legend>
          <div className="space-y-3">
            {v.specifications.map((s, i) => (
              <div key={i} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <input aria-label={`Specification ${i + 1} label`} className="field" placeholder="e.g. Case diameter" value={s.label} maxLength={60}
                  onChange={(e) => set("specifications", v.specifications.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                <input aria-label={`Specification ${i + 1} value`} className="field" placeholder="e.g. 41 mm" value={s.value} maxLength={200}
                  onChange={(e) => set("specifications", v.specifications.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                <button type="button" aria-label={`Remove specification ${i + 1}`} className="grid h-11 w-11 place-items-center hover:text-burgundy"
                  onClick={() => set("specifications", v.specifications.filter((_, j) => j !== i))}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="eyebrow link-u mt-4 inline-flex items-center gap-2" onClick={() => set("specifications", [...v.specifications, { label: "", value: "" }])}>
            <Plus size={14} /> Add specification
          </button>
        </fieldset>
      </div>

      <div className="space-y-10 lg:col-span-5">
        <fieldset>
          <legend className="label">Images (first image is the primary image)</legend>
          {v.images.length > 0 && (
            <ul className="mb-4 grid grid-cols-2 gap-3">
              {v.images.map((src, i) => (
                <li key={src} className="relative bg-bone">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src.replace(/-1600\.webp$/, "-480.webp")} alt={`Product image ${i + 1}`} className="aspect-square w-full object-cover" />
                  {i === 0 && <span className="eyebrow absolute left-0 top-0 bg-burgundy px-2 py-1 text-[0.55rem] text-paper">Primary</span>}
                  <div className="flex justify-between bg-paper p-1">
                    <div className="flex">
                      <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} className="grid h-9 w-9 place-items-center disabled:opacity-30"><ArrowUp size={14} /></button>
                      <button type="button" aria-label="Move later" disabled={i === v.images.length - 1} onClick={() => move(i, 1)} className="grid h-9 w-9 place-items-center disabled:opacity-30"><ArrowDown size={14} /></button>
                      <button type="button" aria-label="Set as primary image" disabled={i === 0} onClick={() => setV((s) => ({ ...s, images: [src, ...s.images.filter((x) => x !== src)] }))} className="grid h-9 w-9 place-items-center disabled:opacity-30"><Star size={14} /></button>
                    </div>
                    <button type="button" aria-label="Remove image" onClick={() => set("images", v.images.filter((x) => x !== src))} className="grid h-9 w-9 place-items-center hover:text-burgundy"><Trash2 size={14} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <label className="btn btn-line cursor-pointer gap-2">
            <Upload size={14} /> {uploading ? "Uploading…" : "Upload images"}
            <input ref={imgInput} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading} onChange={(e) => onImages(e.target.files)} />
          </label>
          <p className="mt-2 text-xs text-stone">JPEG, PNG, WebP or AVIF, up to 12 MB each. Images are optimised to WebP automatically.</p>
        </fieldset>

        <fieldset>
          <legend className="label">3D model (optional)</legend>
          <input aria-label="3D model URL" className="field" placeholder="Uploaded .glb, /models/… or https:// URL" value={v.model3d} onChange={(e) => set("model3d", e.target.value)} />
          <div className="mt-4 flex flex-wrap gap-3">
            <label className="btn btn-line cursor-pointer gap-2 !px-4">
              <Upload size={14} /> Upload .glb
              <input type="file" accept=".glb,model/gltf-binary" className="sr-only" disabled={uploading} onChange={(e) => onModel(e.target.files)} />
            </label>
            <button type="button" className="btn btn-line !px-4" onClick={() => set("model3d", "dev:placeholder")}>Use dev placeholder</button>
            {v.model3d && <button type="button" className="eyebrow link-u" onClick={() => set("model3d", "")}>Remove</button>}
          </div>
          <p className="mt-2 text-xs text-stone">
            Only attach a 3D model that genuinely represents this watch. The dev placeholder is a generic, clearly-labelled test model.
          </p>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="label">Status</legend>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[#5b1a25]" checked={v.soldOut} onChange={(e) => set("soldOut", e.target.checked)} /> Sold out
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[#5b1a25]" checked={v.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured on the homepage
          </label>
        </fieldset>
      </div>

      <div className="flex flex-wrap gap-4 border-t border-charcoal/15 pt-8 lg:col-span-12">
        <button className="btn btn-solid" disabled={busy || uploading}>{busy ? "Saving…" : editing ? "Save changes" : "Create product"}</button>
        <Link href="/admin/products" className="btn btn-line">Cancel</Link>
      </div>
    </form>
  );
}
