"use client";

import Link from "next/link";
import { PRODUCT_COLORS, resolveColors, type ColorOption } from "@/lib/colors";

/** Small colour dots used on catalogue cards. */
export function ColorDots({
  colors,
  colorOptions = PRODUCT_COLORS,
  size = 13,
  className = "",
}: {
  colors: readonly string[];
  colorOptions?: readonly ColorOption[];
  size?: number;
  className?: string;
}) {
  const items = resolveColors(colors, colorOptions);
  if (items.length === 0) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {items.map((c) => (
        <span
          key={c.slug}
          title={c.name}
          className="inline-block shrink-0 rounded-full ring-1 ring-inset ring-charcoal/30"
          style={{ width: size, height: size, backgroundColor: c.hex }}
        >
          <span className="sr-only">{c.name}</span>
        </span>
      ))}
    </span>
  );
}

/** Labelled colour links used on the product detail page. */
export function ColorChips({
  colors,
  colorOptions = PRODUCT_COLORS,
}: {
  colors: readonly string[];
  colorOptions?: readonly ColorOption[];
}) {
  const items: ColorOption[] = resolveColors(colors, colorOptions);
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((c) => (
        <li key={c.slug}>
          <Link
            href={`/products?color=${c.slug}`}
            className="inline-flex items-center gap-2 border border-charcoal/15 px-2.5 py-1.5 text-[0.72rem] tracking-wide transition-colors hover:border-charcoal/45 hover:bg-paper"
          >
            <span
              aria-hidden
              className="inline-block h-3 w-3 shrink-0 rounded-full ring-1 ring-inset ring-charcoal/25"
              style={{ backgroundColor: c.hex }}
            />
            {c.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Interactive colour variant selector shared across cards and product detail pages. */
export function ColorSwatchSelector({
  colors,
  colorOptions = PRODUCT_COLORS,
  selectedSlug,
  onSelect,
  productName,
  variant = "compact",
  className = "",
}: {
  colors: readonly string[];
  colorOptions?: readonly ColorOption[];
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
  productName: string;
  variant?: "compact" | "detail";
  className?: string;
}) {
  const items = resolveColors(colors, colorOptions);
  if (items.length === 0) return null;

  const active = items.find((c) => c.slug === selectedSlug) ?? items[0];

  if (variant === "detail") {
    return (
      <div className={className}>
        <p className="eyebrow mb-2.5 text-stone">
          Colour — <span className="text-ink">{active.name}</span>
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={`Select colour for ${productName}`}>
          {items.map((c) => {
            const isSelected = c.slug === active.slug;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => onSelect(c.slug)}
                aria-pressed={isSelected}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-2 border px-3 py-1.5 text-[0.74rem] tracking-wide transition-colors ${
                  isSelected
                    ? "border-burgundy bg-burgundy/[0.06] font-medium text-ink ring-1 ring-burgundy"
                    : "border-charcoal/20 text-ink/80 hover:border-charcoal/50 hover:bg-paper"
                }`}
              >
                <span
                  aria-hidden
                  className="inline-block h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-inset ring-charcoal/30"
                  style={{ backgroundColor: c.hex }}
                />
                {c.name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <p className="mb-1.5 truncate text-[0.65rem] leading-tight text-stone sm:text-[0.7rem]">
        Colour: <span className="font-medium text-ink">{active.name}</span>
      </p>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Select colour for ${productName}`}>
        {items.map((c) => {
          const isSelected = c.slug === active.slug;
          return (
            <button
              key={c.slug}
              type="button"
              onClick={() => onSelect(c.slug)}
              aria-pressed={isSelected}
              aria-label={`Select ${c.name} colour`}
              title={c.name}
              className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors ${
                isSelected
                  ? "border border-burgundy bg-paper ring-1 ring-burgundy/45"
                  : "border border-transparent hover:border-charcoal/35"
              }`}
            >
              <span
                aria-hidden
                className={`block h-4 w-4 rounded-full ring-1 ring-inset ring-charcoal/30 transition-transform ${
                  isSelected ? "scale-105" : ""
                }`}
                style={{ backgroundColor: c.hex }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
