import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ProductItem } from "@/lib/queries";
import { availabilityLabel, formatPrice, imageSrcSet } from "@/lib/utils";
import { ColorDots } from "./ColorSwatches";

export default function ProductCard({
  product: p,
  sizes = "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw",
  ratio = "aspect-[4/5]",
  priority = false,
  className = "",
}: {
  product: ProductItem;
  sizes?: string;
  ratio?: string;
  priority?: boolean;
  className?: string;
}) {
  const img = p.images[0];
  return (
    <article className={`group flex h-full flex-col ${className}`}>
      <Link
        href={`/products/${p.slug}`}
        className="flex h-full flex-col outline-offset-4"
        aria-label={`${p.brandName} ${p.name}`}
      >
        <div
          className={`relative ${ratio} overflow-hidden bg-bone ring-1 ring-charcoal/10 transition-shadow duration-500 group-hover:shadow-[0_28px_60px_-42px_rgba(27,26,25,0.7)]`}
        >
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img}
              srcSet={imageSrcSet(img)}
              sizes={sizes}
              alt={`${p.brandName} ${p.name}`}
              loading={priority ? "eager" : "lazy"}
              className={`h-full w-full object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.045] ${
                p.soldOut ? "grayscale-[55%]" : ""
              }`}
            />
          ) : (
            <div className="grid h-full place-items-center px-3 text-center text-stone">
              <span className="serif text-lg italic sm:text-xl">Photography to follow</span>
            </div>
          )}

          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />

          {p.soldOut && (
            <span className="eyebrow absolute left-0 top-0 bg-charcoal/90 px-2.5 py-1.5 text-[0.55rem] text-ivory backdrop-blur-sm">
              Sold out
            </span>
          )}
          {!p.soldOut && p.featured && (
            <span className="eyebrow absolute left-0 top-0 bg-paper/95 px-2.5 py-1.5 text-[0.55rem] text-burgundy ring-1 ring-inset ring-burgundy/25 backdrop-blur-sm">
              Featured
            </span>
          )}

          <span className="eyebrow pointer-events-none absolute inset-x-0 bottom-0 hidden translate-y-1.5 items-center justify-between px-3 pb-3 pt-10 text-[0.55rem] text-ivory opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 sm:flex sm:px-4">
            View piece <ArrowUpRight size={13} aria-hidden />
          </span>
        </div>

        <div className="mt-3 flex flex-1 flex-col sm:mt-4">
          <p className="eyebrow truncate text-stone">{p.brandName}</p>
          <h3 className="serif mt-1 line-clamp-2 break-words text-[1.05rem] leading-[1.16] sm:text-[1.35rem]">
            {p.name}
          </h3>
          <p className="mt-1 text-[0.7rem] leading-snug text-stone sm:text-xs">{availabilityLabel(p)}</p>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2.5 sm:pt-3">
            <p className="text-[0.85rem] tabular-nums tracking-wide text-ink sm:text-[0.95rem]">
              {formatPrice(p.price)}
            </p>
            <ColorDots colors={p.colors} size={12} />
          </div>
        </div>
      </Link>
    </article>
  );
}
