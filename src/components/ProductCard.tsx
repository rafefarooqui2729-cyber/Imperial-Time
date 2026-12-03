import Link from "next/link";
import type { ProductItem } from "@/lib/queries";
import { availabilityLabel, formatPrice, imageSrcSet } from "@/lib/utils";

export default function ProductCard({
  product: p,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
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
    <article className={`group ${className}`}>
      <Link href={`/products/${p.slug}`} className="block" aria-label={`${p.brandName} ${p.name}`}>
        <div className={`img-zoom relative ${ratio} overflow-hidden bg-bone`}>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img}
              srcSet={imageSrcSet(img)}
              sizes={sizes}
              alt={`${p.brandName} ${p.name}`}
              loading={priority ? "eager" : "lazy"}
              className={`h-full w-full object-cover ${p.soldOut ? "grayscale-[60%]" : ""}`}
            />
          ) : (
            <div className="grid h-full place-items-center text-stone">
              <span className="serif text-xl italic">Photography to follow</span>
            </div>
          )}
          {p.soldOut && (
            <span className="eyebrow absolute right-3.5 top-3.5 bg-charcoal px-3.5 py-1.5 text-[0.62rem] text-ivory">
              Sold out
            </span>
          )}
          {!p.soldOut && p.featured && (
            <span className="eyebrow absolute right-3.5 top-3.5 bg-burgundy px-3.5 py-1.5 text-[0.62rem] text-paper">
              Featured
            </span>
          )}
        </div>
        <div className="mt-4 flex items-start justify-between gap-4 sm:mt-5">
          <div className="min-w-0">
            <p className="eyebrow text-stone">{p.brandName}</p>
            <h3 className="serif mt-1 break-words text-[1.5rem] leading-tight sm:text-[1.65rem]">{p.name}</h3>
            <p className="mt-1 text-xs text-stone">{availabilityLabel(p)}</p>
          </div>
          <p className="shrink-0 pt-4 text-sm tabular-nums sm:pt-5">{formatPrice(p.price)}</p>
        </div>
      </Link>
    </article>
  );
}
