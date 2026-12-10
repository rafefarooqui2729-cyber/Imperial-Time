import Link from "next/link";
import { resolveColors, type ColorOption } from "@/lib/colors";

/** Small colour dots used on catalogue cards. */
export function ColorDots({
  colors,
  size = 13,
  className = "",
}: {
  colors: readonly string[];
  size?: number;
  className?: string;
}) {
  const items = resolveColors(colors);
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
export function ColorChips({ colors }: { colors: readonly string[] }) {
  const items: ColorOption[] = resolveColors(colors);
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
