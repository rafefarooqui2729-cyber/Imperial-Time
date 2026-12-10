"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { SlidersHorizontal, X } from "lucide-react";

type Opt = { name: string; slug: string };

export default function CatalogueFilters({
  brands,
  categories,
  colors = [],
  values,
  hideBrand = false,
}: {
  brands: Opt[];
  categories: Opt[];
  colors?: Opt[];
  values: Record<string, string>;
  hideBrand?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);

  const push = (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const sp = new URLSearchParams();
    for (const [k, v] of fd.entries()) {
      const s = String(v).trim();
      if (s && !(k === "availability" && s === "all") && !(k === "sort" && s === "newest")) sp.set(k, s);
    }
    setOpen(false);
    start(() => router.push(sp.toString() ? `${pathname}?${sp}` : pathname));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    push(e.currentTarget);
    setOpen(false);
  };

  const active = Object.entries(values).filter(([k, v]) => v && !["sort", "page"].includes(k) && !(k === "availability" && v === "all")).length;
  // `key` forces inputs to re-sync with the URL after navigation / clearing.
  const formKey = JSON.stringify(values);

  return (
    <div>
      <div className="flex items-center justify-between gap-4 lg:hidden">
        <button className="btn btn-line min-h-11 gap-2" aria-expanded={open} aria-controls="filters" onClick={() => setOpen((o) => !o)}>
          {open ? <X size={14} /> : <SlidersHorizontal size={14} />} Filters{active ? ` (${active})` : ""}
        </button>
      </div>
      <form
        key={formKey}
        id="filters"
        role="search"
        aria-label="Filter the collection"
        onSubmit={onSubmit}
        className={`${open ? "mt-6 block" : "hidden"} lg:mt-0 lg:block`}
        aria-busy={pending}
      >
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2 lg:col-span-2">
            <label htmlFor="f-q" className="label">Search</label>
            <input id="f-q" name="q" defaultValue={values.q} placeholder="Name, brand or reference" className="field" maxLength={100} />
          </div>
          {!hideBrand && (
            <div>
              <label htmlFor="f-brand" className="label">Brand</label>
              <select id="f-brand" name="brand" defaultValue={values.brand ?? ""} className="field" onChange={(e) => push(e.currentTarget.form!)}>
                <option value="">All brands</option>
                {brands.map((b) => (
                  <option key={b.slug} value={b.slug}>{b.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="f-cat" className="label">Category</label>
            <select id="f-cat" name="category" defaultValue={values.category ?? ""} className="field" onChange={(e) => push(e.currentTarget.form!)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          {colors.length > 0 && (
            <div>
              <label htmlFor="f-color" className="label">Colour</label>
              <select id="f-color" name="color" defaultValue={values.color ?? ""} className="field" onChange={(e) => push(e.currentTarget.form!)}>
                <option value="">All colours</option>
                {colors.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="f-av" className="label">Availability</label>
            <select id="f-av" name="availability" defaultValue={values.availability ?? "all"} className="field" onChange={(e) => push(e.currentTarget.form!)}>
              <option value="all">All</option>
              <option value="available">Available</option>
              <option value="sold_out">Sold out</option>
            </select>
          </div>
          <div>
            <label htmlFor="f-sort" className="label">Sort</label>
            <select id="f-sort" name="sort" defaultValue={values.sort ?? "newest"} className="field" onChange={(e) => push(e.currentTarget.form!)}>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:col-span-2 lg:col-span-2">
            <div>
              <label htmlFor="f-min" className="label">Min price</label>
              <input id="f-min" name="min" type="number" min={0} inputMode="numeric" defaultValue={values.min} className="field" placeholder="0" />
            </div>
            <div>
              <label htmlFor="f-max" className="label">Max price</label>
              <input id="f-max" name="max" type="number" min={0} inputMode="numeric" defaultValue={values.max} className="field" placeholder="Any" />
            </div>
          </div>
          <div className="flex items-end gap-4 sm:col-span-2 lg:col-span-3">
            <button type="submit" className="btn btn-solid flex-1">Apply</button>
            {active > 0 && (
              <button type="button" className="eyebrow link-u pb-3" onClick={() => start(() => router.push(pathname))}>
                Clear all
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
