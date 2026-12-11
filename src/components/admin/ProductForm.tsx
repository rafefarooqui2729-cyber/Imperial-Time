"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Star, Trash2, Upload } from "lucide-react";
import { PRODUCT_COLORS, resolveColors, type ColorOption } from "@/lib/colors";
import { MAX_PRODUCT_IMAGES, mergeUniqueProductImages, slugInput, slugify } from "@/lib/utils";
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
  colorImages: Record<string, string>;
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
  colorImages: {},
  specifications: [],
  availability: "available",
  soldOut: false,
  featured: false,
};

type Opt = { id: number; name: string };

function normalizeInitialFormValues(initial: ProductFormValues): ProductFormValues {
  const allowedColors = new Set(initial.colors);
  const colorImages: Record<string, string> = {};
  for (const [slug, url] of Object.entries(initial.colorImages ?? {})) {
    if (allowedColors.has(slug) && url) colorImages[slug] = url;
  }
  return {
    ...initial,
    images: mergeUniqueProductImages(initial.images, colorImages),
    colorImages,
  };
}

export default function ProductForm({
  initial,
  brands,
  categories,
  colors = PRODUCT_COLORS,
}: {
  initial: ProductFormValues;
  brands: Opt[];
  categories: Opt[];
  colors?: ColorOption[];
}) {
  const router = useRouter();
  const [v, setV] = useState<ProductFormValues>(() => normalizeInitialFormValues(initial));
  const [brandOptions, setBrandOptions] = useState<Opt[]>(() => brands);
  const [categoryOptions, setCategoryOptions] = useState<Opt[]>(() => categories);
  const [addingTaxonomy, setAddingTaxonomy] = useState<"brand" | "category" | null>(null);
  const [taxonomyName, setTaxonomyName] = useState("");
  const [taxonomyBusy, setTaxonomyBusy] = useState(false);
  const [taxonomyError, setTaxonomyError] = useState<string | null>(null);
  const [palette, setPalette] = useState<ColorOption[]>(() => colors);
  const [addingColor, setAddingColor] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customHex, setCustomHex] = useState("#1f3252");
  const [editingColorId, setEditingColorId] = useState<number | null>(null);
  const [editColorName, setEditColorName] = useState("");
  const [editColorHex, setEditColorHex] = useState("#1f3252");
  const [colorBusy, setColorBusy] = useState(false);
  const [colorError, setColorError] = useState<string | null>(null);
  const [colorNotice, setColorNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const latestValuesRef = useRef(v);
  const uploadingLock = useRef(false);
  const imgInput = useRef<HTMLInputElement>(null);
  const editing = initial.id !== undefined;

  const pickerHex = (raw: string) =>
    /^#[0-9a-fA-F]{6}$/.test(raw.trim()) ? raw.trim().toLowerCase() : "#1f3252";

  async function handleAddCustomColor() {
    if (colorBusy) return;
    setColorError(null);
    setColorNotice(null);
    const name = customName.trim();
    const hex = customHex.trim();
    if (name.length < 2) {
      setColorError("Colour name must be at least 2 characters.");
      return;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
      setColorError("HEX colour must use #RRGGBB format, e.g. #34383D.");
      return;
    }
    setColorBusy(true);
    try {
      const created = await apiRequest<ColorOption>("/api/admin/colors", "POST", { name, hex });
      setPalette((prev) =>
        prev.some((c) => c.slug === created.slug) ? prev : [...prev, created],
      );
      updateValues((s) =>
        s.colors.includes(created.slug) ? s : { ...s, colors: [...s.colors, created.slug] },
      );
      setCustomName("");
      setCustomHex("#1f3252");
      setAddingColor(false);
      setColorNotice(`Added "${created.name}" and selected it for this product.`);
    } catch (err) {
      setColorError(err instanceof Error ? err.message : "Could not add custom colour");
    } finally {
      setColorBusy(false);
    }
  }

  async function handleSaveColorEdit(id: number) {
    if (colorBusy) return;
    setColorError(null);
    setColorNotice(null);
    const name = editColorName.trim();
    const hex = editColorHex.trim();
    if (name.length < 2) {
      setColorError("Colour name must be at least 2 characters.");
      return;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
      setColorError("HEX colour must use #RRGGBB format, e.g. #34383D.");
      return;
    }
    setColorBusy(true);
    try {
      const updated = await apiRequest<ColorOption>(`/api/admin/colors/${id}`, "PUT", { name, hex });
      setPalette((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, name: updated.name, hex: updated.hex } : item,
        ),
      );
      setEditingColorId(null);
      setColorNotice(`Updated "${updated.name}" (slug /${updated.slug} unchanged).`);
    } catch (err) {
      setColorError(err instanceof Error ? err.message : "Could not update custom colour");
    } finally {
      setColorBusy(false);
    }
  }

  const updateValues = (
    updater: ProductFormValues | ((prev: ProductFormValues) => ProductFormValues),
  ) => {
    const next =
      typeof updater === "function" ? updater(latestValuesRef.current) : updater;
    latestValuesRef.current = next;
    setV(next);
  };

  const set = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) =>
    updateValues((s) => ({ ...s, [k]: val }));

  async function handleAddTaxonomy() {
    if (!addingTaxonomy || taxonomyBusy) return;

    const name = taxonomyName.trim();

    if (name.length < 2 || name.length > 80) {
      setTaxonomyError("Name must contain between 2 and 80 characters.");
      return;
    }

    const isBrand = addingTaxonomy === "brand";
    const options = isBrand ? brandOptions : categoryOptions;

    const existing = options.find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    );

    if (existing) {
      set(
        addingTaxonomy === "brand" ? "brandId" : "categoryId",
        String(existing.id),
      );
      setAddingTaxonomy(null);
      setTaxonomyName("");
      setTaxonomyError(null);
      return;
    }

    setTaxonomyBusy(true);
    setTaxonomyError(null);

    try {
      const endpoint = isBrand
        ? "/api/admin/brands"
        : "/api/admin/categories";

      const created = await apiRequest<{ id: number }>(
        endpoint,
        "POST",
        { name },
      );

      const newOption = { id: created.id, name };

      if (isBrand) {
        setBrandOptions((previous) => [...previous, newOption]);
        set("brandId", String(created.id));
      } else {
        setCategoryOptions((previous) => [...previous, newOption]);
        set("categoryId", String(created.id));
      }

      setTaxonomyName("");
      setAddingTaxonomy(null);
    } catch (err) {
      setTaxonomyError(
        err instanceof Error ? err.message : "Could not create entry.",
      );
    } finally {
      setTaxonomyBusy(false);
    }
  }
  async function onImages(files: FileList | null) {
    if (!files?.length) return;
    if (uploadingLock.current || uploading) {
      if (imgInput.current) imgInput.current.value = "";
      return;
    }
    setError(null);
    const currentUnique = mergeUniqueProductImages(
      latestValuesRef.current.images,
      latestValuesRef.current.colorImages,
    );
    const remaining = MAX_PRODUCT_IMAGES - currentUnique.length;
    if (remaining <= 0) {
      if (imgInput.current) imgInput.current.value = "";
      setError(
        `Maximum of ${MAX_PRODUCT_IMAGES} unique images per product reached. Remove an existing image before uploading another.`,
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const selected = Array.from(files);
    if (selected.length > remaining) {
      if (imgInput.current) imgInput.current.value = "";
      setError(
        `Only ${remaining} image ${remaining === 1 ? "slot is" : "slots are"} available (maximum ${MAX_PRODUCT_IMAGES} unique images per product).`,
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    for (const f of selected) {
      if (f.size > 12 * 1024 * 1024) {
        if (imgInput.current) imgInput.current.value = "";
        setError(`${f.name} exceeds 12 MB`);
        return;
      }
    }
    uploadingLock.current = true;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of selected) {
        urls.push(await uploadFile(f, "image"));
      }
      const latest = latestValuesRef.current;
      const merged = mergeUniqueProductImages([...latest.images, ...urls], latest.colorImages);
      if (merged.length > MAX_PRODUCT_IMAGES) {
        setError(
          `Maximum of ${MAX_PRODUCT_IMAGES} unique images per product reached. Remove an existing image before uploading another.`,
        );
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      updateValues({
        ...latest,
        images: merged,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      uploadingLock.current = false;
      setUploading(false);
      if (imgInput.current) imgInput.current.value = "";
    }
  }

  async function onModel(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    if (uploadingLock.current || uploading) return;
    setError(null);
    uploadingLock.current = true;
    setUploading(true);
    try {
      set("model3d", await uploadFile(f, "model"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      uploadingLock.current = false;
      setUploading(false);
    }
  }

  const move = (i: number, d: -1 | 1) =>
    updateValues((s) => {
      const arr = [...s.images];
      const j = i + d;
      if (j < 0 || j >= arr.length) return s;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...s, images: arr };
    });

  async function onColorImage(slug: string, input: HTMLInputElement) {
    const f = input.files?.[0];
    if (!f) return;
    if (uploadingLock.current || uploading) {
      input.value = "";
      return;
    }
    setError(null);
    const currentUnique = mergeUniqueProductImages(
      latestValuesRef.current.images,
      latestValuesRef.current.colorImages,
    );
    if (currentUnique.length >= MAX_PRODUCT_IMAGES) {
      input.value = "";
      setError(
        `Maximum of ${MAX_PRODUCT_IMAGES} unique images per product reached. Remove an existing image before uploading a new colour image, or select one from your existing images.`,
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (f.size > 12 * 1024 * 1024) {
      input.value = "";
      setError(`${f.name} exceeds 12 MB`);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    uploadingLock.current = true;
    setUploading(true);
    try {
      const url = await uploadFile(f, "image");
      const latest = latestValuesRef.current;
      const nextImages = mergeUniqueProductImages([...latest.images, url], latest.colorImages);
      if (nextImages.length > MAX_PRODUCT_IMAGES) {
        setError(`Maximum of ${MAX_PRODUCT_IMAGES} unique images per product reached.`);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      updateValues({
        ...latest,
        images: nextImages,
        colorImages: { ...latest.colorImages, [slug]: url },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      uploadingLock.current = false;
      setUploading(false);
      input.value = "";
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!v.name.trim()) return setError("Product name is required");
    if (!v.brandId) return setError("Select a brand");
    setBusy(true);
    const activeColorSet = new Set(v.colors);
    const cleanedColorImages: Record<string, string> = {};
    for (const [slug, url] of Object.entries(v.colorImages)) {
      if (activeColorSet.has(slug) && url) cleanedColorImages[slug] = url;
    }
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
      colorImages: cleanedColorImages,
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

  <select
    id="brand"
    className="field"
    value={v.brandId}
    onChange={(e) => set("brandId", e.target.value)}
    required
  >
    <option value="">Select a brand…</option>
    {brandOptions.map((b) => (
      <option key={b.id} value={b.id}>{b.name}</option>
    ))}
  </select>

  <button
    type="button"
    className="mt-2 text-xs text-burgundy underline"
    onClick={() => {
      setAddingTaxonomy(addingTaxonomy === "brand" ? null : "brand");
      setTaxonomyName("");
      setTaxonomyError(null);
    }}
    aria-expanded={addingTaxonomy === "brand"}
  >
    + Add New Brand
  </button>

  {addingTaxonomy === "brand" && (
    <div className="mt-3 space-y-2">
      <label className="label" htmlFor="new-brand-name">New brand name</label>
      <input
        id="new-brand-name"
        className="field"
        value={taxonomyName}
        onChange={(e) => setTaxonomyName(e.target.value)}
        maxLength={80}
        placeholder="Enter brand name"
      />
      <button
        type="button"
        className="btn btn-line"
        disabled={taxonomyBusy}
        onClick={handleAddTaxonomy}
      >
        {taxonomyBusy ? "Adding…" : "Save and Select Brand"}
      </button>
    </div>
  )}
    {addingTaxonomy === "brand" && taxonomyError && (
    <p role="alert" className="mt-2 text-xs text-burgundy">
      {taxonomyError}
    </p>
  )}
</div>

<div>
  <label className="label" htmlFor="category">Category</label>

  <select
    id="category"
    className="field"
    value={v.categoryId}
    onChange={(e) => set("categoryId", e.target.value)}
  >
    <option value="">None</option>
    {categoryOptions.map((c) => (
      <option key={c.id} value={c.id}>{c.name}</option>
    ))}
  </select>

  <button
    type="button"
    className="mt-2 text-xs text-burgundy underline"
    onClick={() => {
      setAddingTaxonomy(addingTaxonomy === "category" ? null : "category");
      setTaxonomyName("");
      setTaxonomyError(null);
    }}
    aria-expanded={addingTaxonomy === "category"}
  >
    + Add New Category
  </button>

  {addingTaxonomy === "category" && (
    <div className="mt-3 space-y-2">
      <label className="label" htmlFor="new-category-name">New category name</label>
      <input
        id="new-category-name"
        className="field"
        value={taxonomyName}
        onChange={(e) => setTaxonomyName(e.target.value)}
        maxLength={80}
        placeholder="Enter category name"
      />
      <button
        type="button"
        className="btn btn-line"
        disabled={taxonomyBusy}
        onClick={handleAddTaxonomy}
      >
        {taxonomyBusy ? "Adding…" : "Save and Select Category"}
      </button>
    </div>
  )}

  {addingTaxonomy === "category" && taxonomyError && (
    <p role="alert" className="mt-2 text-xs text-burgundy">
      {taxonomyError}
    </p>
  )}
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
              {palette.map((c) => (
                <div key={c.slug} className="inline-flex min-h-9 items-center gap-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#5b1a25]"
                      checked={v.colors.includes(c.slug)}
                      onChange={(e) => {
                        const checked = e.currentTarget.checked;
                        updateValues((s) => {
                          if (checked) {
                            return { ...s, colors: [...s.colors, c.slug] };
                          }
                          const nextMap = { ...s.colorImages };
                          delete nextMap[c.slug];
                          return { ...s, colors: s.colors.filter((x) => x !== c.slug), colorImages: nextMap };
                        });
                      }}
                    />
                    <span
                      aria-hidden
                      className="inline-block h-3 w-3 rounded-full ring-1 ring-inset ring-charcoal/25"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </label>
                  {c.id !== undefined && (
                    <button
                      type="button"
                      aria-label={`Edit ${c.name}`}
                      title={`Edit ${c.name}`}
                      onClick={() => {
                        setAddingColor(false);
                        setColorError(null);
                        setColorNotice(null);
                        setEditingColorId(c.id!);
                        setEditColorName(c.name);
                        setEditColorHex(c.hex);
                      }}
                      className="grid h-6 w-6 place-items-center text-stone transition-colors hover:text-burgundy"
                    >
                      <Pencil size={12} aria-hidden />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                aria-expanded={addingColor}
                onClick={() => {
                  setEditingColorId(null);
                  setColorError(null);
                  setColorNotice(null);
                  setAddingColor((prev) => !prev);
                }}
                className="btn btn-line !min-h-9 gap-1.5 !px-3.5 !py-1.5 text-[0.7rem]"
              >
                <Plus size={13} aria-hidden /> Add Custom Colour
              </button>
            </div>

            {colorError && (
              <p role="alert" className="mt-3 border-l-2 border-burgundy bg-burgundy/5 px-3 py-2 text-xs text-burgundy">
                {colorError}
              </p>
            )}
            {colorNotice && (
              <p role="status" className="mt-3 border-l-2 border-burgundy bg-burgundy/5 px-3 py-2 text-xs text-burgundy">
                {colorNotice}
              </p>
            )}

            {addingColor && (
              <div className="mt-3 space-y-4 border border-charcoal/15 bg-paper p-4">
                <p className="eyebrow text-charcoal">New shared custom colour</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="custom-color-name">Colour name</label>
                    <input
                      id="custom-color-name"
                      type="text"
                      className="field"
                      value={customName}
                      onChange={(e) => setCustomName(e.currentTarget.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleAddCustomColor();
                        }
                      }}
                      placeholder="e.g. Navy Blue"
                      maxLength={60}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="custom-color-hex">HEX colour</label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        aria-label="Custom colour picker"
                        value={pickerHex(customHex)}
                        onChange={(e) => setCustomHex(e.currentTarget.value)}
                        className="h-10 w-12 shrink-0 cursor-pointer border border-charcoal/20 bg-ivory p-0.5"
                      />
                      <input
                        id="custom-color-hex"
                        type="text"
                        className="field uppercase tabular-nums"
                        value={customHex}
                        onChange={(e) => setCustomHex(e.currentTarget.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleAddCustomColor();
                          }
                        }}
                        placeholder="#1F3252"
                        maxLength={7}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs text-stone">
                    <span
                      aria-hidden
                      className="inline-block h-3.5 w-3.5 rounded-full ring-1 ring-inset ring-charcoal/30"
                      style={{ backgroundColor: pickerHex(customHex) }}
                    />
                    {customName.trim() || "Preview"} · {slugify(customName.trim()) || "auto-slug"}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleAddCustomColor()}
                      disabled={colorBusy}
                      className="btn btn-solid !min-h-9 !px-4 !py-1.5 text-[0.7rem]"
                    >
                      {colorBusy ? "Adding…" : "Add Colour"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingColor(false);
                        setColorError(null);
                      }}
                      className="btn btn-line !min-h-9 !px-3.5 !py-1.5 text-[0.7rem]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {editingColorId !== null && (() => {
              const target = palette.find((c) => c.id === editingColorId);
              if (!target) return null;
              return (
                <div className="mt-3 space-y-4 border border-charcoal/15 bg-paper p-4">
                  <p className="eyebrow text-charcoal">
                    Edit custom colour · Slug <code className="text-burgundy">/{target.slug}</code> stays unchanged
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="edit-custom-color-name">Colour name</label>
                      <input
                        id="edit-custom-color-name"
                        type="text"
                        className="field"
                        value={editColorName}
                        onChange={(e) => setEditColorName(e.currentTarget.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleSaveColorEdit(target.id!);
                          }
                        }}
                        maxLength={60}
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="edit-custom-color-hex">HEX colour</label>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="color"
                          aria-label={`Pick HEX colour for ${target.name}`}
                          value={pickerHex(editColorHex)}
                          onChange={(e) => setEditColorHex(e.currentTarget.value)}
                          className="h-10 w-12 shrink-0 cursor-pointer border border-charcoal/20 bg-ivory p-0.5"
                        />
                        <input
                          id="edit-custom-color-hex"
                          type="text"
                          className="field uppercase tabular-nums"
                          value={editColorHex}
                          onChange={(e) => setEditColorHex(e.currentTarget.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void handleSaveColorEdit(target.id!);
                            }
                          }}
                          maxLength={7}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveColorEdit(target.id!)}
                      disabled={colorBusy}
                      className="btn btn-solid !min-h-9 !px-4 !py-1.5 text-[0.7rem]"
                    >
                      {colorBusy ? "Saving…" : "Save Colour"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingColorId(null);
                        setColorError(null);
                      }}
                      className="btn btn-line !min-h-9 !px-3.5 !py-1.5 text-[0.7rem]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              );
            })()}

            <p className="mt-2 text-xs leading-relaxed text-stone">
              Select only colours this watch is genuinely available in. Leave all unchecked if the colour is not confirmed.
            </p>

            {v.colors.length > 0 && (
              <div className="mt-4 space-y-2.5 border-t border-charcoal/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="label !mb-0">Image per colour (optional)</p>
                  <span className="text-[0.7rem] text-stone">
                    {v.images.length} / {MAX_PRODUCT_IMAGES} image slots used
                  </span>
                </div>
                {resolveColors(v.colors, palette).map((c) => {
                  const mapped = v.colorImages[c.slug] ?? "";
                  return (
                    <div key={c.slug} className="flex flex-wrap items-center gap-3 border border-charcoal/12 bg-paper px-3 py-2">
                      <span className="flex min-w-28 items-center gap-2 text-xs font-medium text-charcoal">
                        <span
                          aria-hidden
                          className="inline-block h-3 w-3 shrink-0 rounded-full ring-1 ring-inset ring-charcoal/25"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name}
                      </span>
                      <select
                        aria-label={`Image for ${c.name}`}
                        className="field min-w-44 flex-1 py-1 text-xs"
                        value={mapped}
                        onChange={(e) => {
                          const val = e.currentTarget.value;
                          updateValues((s) => {
                            const next = { ...s.colorImages };
                            if (val) next[c.slug] = val;
                            else delete next[c.slug];
                            return { ...s, colorImages: next };
                          });
                        }}
                      >
                        <option value="">Default (primary image)</option>
                        {v.images.map((imgUrl, idx) => (
                          <option key={imgUrl} value={imgUrl}>
                            {idx === 0 ? "Image 1 (Primary)" : `Image ${idx + 1}`} — {imgUrl.split("/").pop()}
                          </option>
                        ))}
                      </select>
                      <label className="btn btn-line min-h-9 cursor-pointer !px-3 !py-1.5 text-[0.65rem]">
                        <Upload size={12} /> Upload
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="sr-only"
                          disabled={uploading}
                          onChange={(e) => onColorImage(c.slug, e.currentTarget)}
                        />
                      </label>
                    </div>
                  );
                })}
                {v.images.length >= MAX_PRODUCT_IMAGES && (
                  <p className="text-xs text-burgundy">
                    Maximum of {MAX_PRODUCT_IMAGES} unique images reached. Select an existing image from the list or remove an image first.
                  </p>
                )}
              </div>
            )}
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
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <legend className="label !mb-0">Images (first image is the primary image)</legend>
            <span className="text-xs text-stone">{v.images.length} / {MAX_PRODUCT_IMAGES}</span>
          </div>
          {v.images.length > 0 && (
            <ul className="mb-4 grid grid-cols-2 gap-3">
              {v.images.map((src, i) => {
                const assigned = resolveColors(v.colors, palette).filter((c) => v.colorImages[c.slug] === src);
                return (
                  <li key={src} className="relative bg-bone">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src.replace(/-1600\.webp$/, "-480.webp")} alt={`Product image ${i + 1}`} className="aspect-square w-full object-cover" />
                    {i === 0 && <span className="eyebrow absolute left-0 top-0 bg-burgundy px-2 py-1 text-[0.55rem] text-paper">Primary</span>}
                    {assigned.length > 0 && (
                      <span className="absolute bottom-12 left-1 right-1 truncate bg-charcoal/85 px-1.5 py-0.5 text-[0.6rem] text-ivory">
                        {assigned.map((c) => c.name).join(", ")}
                      </span>
                    )}
                    <div className="flex justify-between bg-paper p-1">
                      <div className="flex">
                        <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} className="grid h-9 w-9 place-items-center disabled:opacity-30"><ArrowUp size={14} /></button>
                        <button type="button" aria-label="Move later" disabled={i === v.images.length - 1} onClick={() => move(i, 1)} className="grid h-9 w-9 place-items-center disabled:opacity-30"><ArrowDown size={14} /></button>
                        <button type="button" aria-label="Set as primary image" disabled={i === 0} onClick={() => updateValues((s) => ({ ...s, images: [src, ...s.images.filter((x) => x !== src)] }))} className="grid h-9 w-9 place-items-center disabled:opacity-30"><Star size={14} /></button>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() =>
                          updateValues((s) => {
                            const nextColorImages: Record<string, string> = {};
                            for (const [k, url] of Object.entries(s.colorImages)) {
                              if (url !== src) nextColorImages[k] = url;
                            }
                            return {
                              ...s,
                              images: s.images.filter((x) => x !== src),
                              colorImages: nextColorImages,
                            };
                          })
                        }
                        className="grid h-9 w-9 place-items-center hover:text-burgundy"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <label className="btn btn-line cursor-pointer gap-2">
            <Upload size={14} /> {uploading ? "Uploading…" : "Upload images"}
            <input ref={imgInput} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading} onChange={(e) => onImages(e.target.files)} />
          </label>
          <p className="mt-2 text-xs text-stone">
            JPEG, PNG, WebP or AVIF, up to 12 MB each (maximum {MAX_PRODUCT_IMAGES} unique images). Images are optimised to WebP automatically.
          </p>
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
