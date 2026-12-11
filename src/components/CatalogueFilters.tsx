"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { SlidersHorizontal, X } from "lucide-react";

type Opt = { name: string; slug: string };

const CUSTOM_VALUE = "__custom__";

type CustomKey = "brand" | "category" | "color" | "availability";
type CustomErrors = Partial<Record<CustomKey, string>>;

type FilterState = {
  brand: string;
  customBrand: string;
  category: string;
  customCategory: string;
  color: string;
  customColor: string;
  availability: string;
  customAvailability: string;
};

function initialStateFromValues(values: Record<string, string>): FilterState {
  return {
    brand: values.brand_mode === "custom" ? CUSTOM_VALUE : (values.brand ?? ""),
    customBrand: values.custom_brand ?? "",
    category: values.category_mode === "custom" ? CUSTOM_VALUE : (values.category ?? ""),
    customCategory: values.custom_category ?? "",
    color: values.color_mode === "custom" ? CUSTOM_VALUE : (values.color ?? ""),
    customColor: values.custom_color ?? "",
    availability: values.availability_mode === "custom" ? CUSTOM_VALUE : (values.availability ?? "all"),
    customAvailability: values.custom_availability ?? "",
  };
}

function validateCustomFilters(state: FilterState, hideBrand: boolean): CustomErrors {
  const errs: CustomErrors = {};
  if (!hideBrand && state.brand === CUSTOM_VALUE && !state.customBrand.trim()) {
    errs.brand = "Enter a brand name or choose All brands.";
  }
  if (state.category === CUSTOM_VALUE && !state.customCategory.trim()) {
    errs.category = "Enter a category name or choose All categories.";
  }
  if (state.color === CUSTOM_VALUE && !state.customColor.trim()) {
    errs.color = "Enter a colour name or choose All colours.";
  }
  if (state.availability === CUSTOM_VALUE && !state.customAvailability.trim()) {
    errs.availability = "Enter a status (e.g. limited) or choose All.";
  }
  return errs;
}

function initialErrorsFromValues(values: Record<string, string>, hideBrand: boolean): CustomErrors {
  const initial = initialStateFromValues(values);
  return validateCustomFilters(initial, hideBrand);
}

function countActiveFilters(values: Record<string, string>): number {
  return [
    values.q,
    values.min,
    values.max,
    values.brand_mode === "custom" ? values.custom_brand?.trim() || "custom" : values.brand,
    values.category_mode === "custom" ? values.custom_category?.trim() || "custom" : values.category,
    values.color_mode === "custom" ? values.custom_color?.trim() || "custom" : values.color,
    values.availability_mode === "custom"
      ? values.custom_availability?.trim() || "custom"
      : values.availability && values.availability !== "all"
        ? values.availability
        : "",
  ].filter(Boolean).length;
}

function FiltersForm({
  brands,
  categories,
  colors,
  values,
  hideBrand,
  active,
  pending,
  open,
  onNavigate,
}: {
  brands: Opt[];
  categories: Opt[];
  colors: Opt[];
  values: Record<string, string>;
  hideBrand: boolean;
  active: number;
  pending: boolean;
  open: boolean;
  onNavigate: (params: URLSearchParams) => void;
}) {
  const [state, setState] = useState<FilterState>(() => initialStateFromValues(values));
  const [errors, setErrors] = useState<CustomErrors>(() => initialErrorsFromValues(values, hideBrand));

  const submitForm = (form: HTMLFormElement, override: Partial<FilterState> = {}) => {
    const next = { ...state, ...override };
    const nextErrors = validateCustomFilters(next, hideBrand);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    const fd = new FormData(form);
    const sp = new URLSearchParams();

    const q = String(fd.get("q") ?? "").trim();
    const min = String(fd.get("min") ?? "").trim();
    const max = String(fd.get("max") ?? "").trim();
    const sort = String(fd.get("sort") ?? "").trim();

    if (q) sp.set("q", q);
    if (min) sp.set("min", min);
    if (max) sp.set("max", max);
    if (sort && sort !== "newest") sp.set("sort", sort);

    const appendFilter = (
      paramKey: string,
      modeVal: string,
      customVal: string,
      defaultVal = "",
    ) => {
      if (modeVal === CUSTOM_VALUE) {
        sp.set(`${paramKey}_mode`, "custom");
        const clean = customVal.trim();
        if (clean) sp.set(`custom_${paramKey}`, clean);
      } else if (modeVal && modeVal !== defaultVal) {
        sp.set(paramKey, modeVal);
      }
    };

    if (!hideBrand) appendFilter("brand", next.brand, next.customBrand);
    appendFilter("category", next.category, next.customCategory);
    appendFilter("color", next.color, next.customColor);
    appendFilter("availability", next.availability, next.customAvailability, "all");

    onNavigate(sp);
  };

  const handleSelectChange = (
    field: CustomKey,
    customField: "customBrand" | "customCategory" | "customColor" | "customAvailability",
    value: string,
    form: HTMLFormElement | null,
  ) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
    if (value === CUSTOM_VALUE) {
      setState((prev) => ({ ...prev, [field]: CUSTOM_VALUE }));
      return;
    }
    const override: Partial<FilterState> = { [field]: value, [customField]: "" };
    setState((prev) => ({ ...prev, ...override }));
    if (form) submitForm(form, override);
  };

  const handleCustomInput = (
    field: CustomKey,
    customField: "customBrand" | "customCategory" | "customColor" | "customAvailability",
    value: string,
  ) => {
    setState((prev) => ({ ...prev, [customField]: value }));
    if (value.trim()) {
      setErrors((prev) => {
        if (!prev[field]) return prev;
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitForm(e.currentTarget);
  };

  return (
    <form
      id="filters"
      role="search"
      aria-label="Filter the collection"
      onSubmit={onSubmit}
      className={`${open ? "mt-6 block" : "hidden"} lg:mt-0 lg:block`}
      aria-busy={pending}
      noValidate
    >
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2 lg:col-span-2">
          <label htmlFor="f-q" className="label">Search</label>
          <input id="f-q" name="q" defaultValue={values.q} placeholder="Name, brand or reference" className="field" maxLength={100} />
        </div>
        {!hideBrand && (
          <div>
            <label htmlFor="f-brand" className="label">Brand</label>
            <select
              id="f-brand"
              name="brand"
              value={state.brand}
              className="field"
              onChange={(e) => handleSelectChange("brand", "customBrand", e.currentTarget.value, e.currentTarget.form)}
            >
              <option value="">All brands</option>
              {brands.map((b) => (
                <option key={b.slug} value={b.slug}>{b.name}</option>
              ))}
              <option value={CUSTOM_VALUE}>Custom</option>
            </select>
            {state.brand === CUSTOM_VALUE && (
              <>
                <input
                  type="text"
                  aria-label="Custom brand"
                  aria-invalid={Boolean(errors.brand) || undefined}
                  aria-describedby={errors.brand ? "f-brand-err" : undefined}
                  value={state.customBrand}
                  onChange={(e) => handleCustomInput("brand", "customBrand", e.currentTarget.value)}
                  placeholder="e.g. Rolex"
                  maxLength={100}
                  className={`field mt-2 text-sm ${errors.brand ? "border-burgundy" : ""}`}
                />
                {errors.brand && (
                  <p id="f-brand-err" role="alert" className="mt-1.5 text-xs text-burgundy">
                    {errors.brand}
                  </p>
                )}
              </>
            )}
          </div>
        )}
        <div>
          <label htmlFor="f-cat" className="label">Category</label>
          <select
            id="f-cat"
            name="category"
            value={state.category}
            className="field"
            onChange={(e) => handleSelectChange("category", "customCategory", e.currentTarget.value, e.currentTarget.form)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
            <option value={CUSTOM_VALUE}>Custom</option>
          </select>
          {state.category === CUSTOM_VALUE && (
            <>
              <input
                type="text"
                aria-label="Custom category"
                aria-invalid={Boolean(errors.category) || undefined}
                aria-describedby={errors.category ? "f-cat-err" : undefined}
                value={state.customCategory}
                onChange={(e) => handleCustomInput("category", "customCategory", e.currentTarget.value)}
                placeholder="e.g. Chronograph"
                maxLength={100}
                className={`field mt-2 text-sm ${errors.category ? "border-burgundy" : ""}`}
              />
              {errors.category && (
                <p id="f-cat-err" role="alert" className="mt-1.5 text-xs text-burgundy">
                  {errors.category}
                </p>
              )}
            </>
          )}
        </div>
        <div>
          <label htmlFor="f-color" className="label">Colour</label>
          <select
            id="f-color"
            name="color"
            value={state.color}
            className="field"
            onChange={(e) => handleSelectChange("color", "customColor", e.currentTarget.value, e.currentTarget.form)}
          >
            <option value="">All colours</option>
            {colors.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
            <option value={CUSTOM_VALUE}>Custom</option>
          </select>
          {state.color === CUSTOM_VALUE && (
            <>
              <input
                type="text"
                aria-label="Custom colour"
                aria-invalid={Boolean(errors.color) || undefined}
                aria-describedby={errors.color ? "f-color-err" : undefined}
                value={state.customColor}
                onChange={(e) => handleCustomInput("color", "customColor", e.currentTarget.value)}
                placeholder="e.g. Rose Gold"
                maxLength={100}
                className={`field mt-2 text-sm ${errors.color ? "border-burgundy" : ""}`}
              />
              {errors.color && (
                <p id="f-color-err" role="alert" className="mt-1.5 text-xs text-burgundy">
                  {errors.color}
                </p>
              )}
            </>
          )}
        </div>
        <div>
          <label htmlFor="f-av" className="label">Availability</label>
          <select
            id="f-av"
            name="availability"
            value={state.availability}
            className="field"
            onChange={(e) => handleSelectChange("availability", "customAvailability", e.currentTarget.value, e.currentTarget.form)}
          >
            <option value="all">All</option>
            <option value="available">Available</option>
            <option value="sold_out">Sold out</option>
            <option value={CUSTOM_VALUE}>Custom</option>
          </select>
          {state.availability === CUSTOM_VALUE && (
            <>
              <input
                type="text"
                aria-label="Custom availability"
                aria-invalid={Boolean(errors.availability) || undefined}
                aria-describedby={errors.availability ? "f-av-err" : undefined}
                value={state.customAvailability}
                onChange={(e) => handleCustomInput("availability", "customAvailability", e.currentTarget.value)}
                placeholder="e.g. limited"
                maxLength={100}
                className={`field mt-2 text-sm ${errors.availability ? "border-burgundy" : ""}`}
              />
              {errors.availability && (
                <p id="f-av-err" role="alert" className="mt-1.5 text-xs text-burgundy">
                  {errors.availability}
                </p>
              )}
            </>
          )}
        </div>
        <div>
          <label htmlFor="f-sort" className="label">Sort</label>
          <select id="f-sort" name="sort" defaultValue={values.sort ?? "newest"} className="field" onChange={(e) => e.currentTarget.form && submitForm(e.currentTarget.form)}>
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
            <button type="button" className="eyebrow link-u pb-3" onClick={() => onNavigate(new URLSearchParams())}>
              Clear all
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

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

  const active = countActiveFilters(values);
  const formKey = JSON.stringify(values);

  return (
    <div>
      <div className="flex items-center justify-between gap-4 lg:hidden">
        <button className="btn btn-line min-h-11 gap-2" aria-expanded={open} aria-controls="filters" onClick={() => setOpen((o) => !o)}>
          {open ? <X size={14} /> : <SlidersHorizontal size={14} />} Filters{active ? ` (${active})` : ""}
        </button>
      </div>
      <FiltersForm
        key={formKey}
        brands={brands}
        categories={categories}
        colors={colors}
        values={values}
        hideBrand={hideBrand}
        active={active}
        pending={pending}
        open={open}
        onNavigate={(sp) => {
          setOpen(false);
          start(() => router.push(sp.toString() ? `${pathname}?${sp}` : pathname));
        }}
      />
    </div>
  );
}
