"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PRODUCT_COLORS, resolveColors, type ColorOption } from "@/lib/colors";
import type { ProductItem } from "@/lib/queries";
import { availabilityLabel, formatPrice, imageSrcSet, resolveColorImageUrl } from "@/lib/utils";
import { ColorSwatchSelector } from "./ColorSwatches";
import SmoothImageCrossfade from "./SmoothImageCrossfade";

export default function ProductCard({
  product: p,
  colorOptions = PRODUCT_COLORS,
  sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  ratio = "aspect-square",
  priority = false,
  className = "",
}: {
  product: ProductItem;
  colorOptions?: readonly ColorOption[];
  sizes?: string;
  ratio?: string;
  priority?: boolean;
  className?: string;
}) {
  const colors = resolveColors(p.colors, colorOptions);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(colors[0]?.slug ?? null);
  const activeColor = colors.find((c) => c.slug === selectedSlug) ?? colors[0] ?? null;

  const img = resolveColorImageUrl(p.images, p.colorImages, activeColor?.slug);
  const isSteelRender = img === "/images/steel-chronograph-render.webp";
  const detailHref = activeColor
    ? `/products/${p.slug}?color=${encodeURIComponent(activeColor.slug)}`
    : `/products/${p.slug}`;

  return (
    <article
      className={`group flex h-full flex-col border border-charcoal/12 bg-paper p-2.5 transition-colors duration-300 hover:border-charcoal/25 hover:shadow-[0_22px_50px_-38px_rgba(27,26,25,0.55)] sm:p-3.5 ${className}`}
    >
      <Link
        href={detailHref}
        className="block outline-offset-4"
        aria-label={`${p.brandName} ${p.name}`}
      >
        <div
          className={`relative ${ratio} overflow-hidden ring-1 ring-charcoal/10 ${
            isSteelRender
              ? "bg-[radial-gradient(ellipse_at_55%_50%,#3c171f_0%,#231517_82%)]"
              : "bg-bone"
          }`}
        >
          {img ? (
            isSteelRender ? (
              <div
                className={`relative h-full w-full transition-transform duration-[1400ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.045] ${
                  p.soldOut ? "grayscale-[55%]" : ""
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img}
                  alt={`${p.brandName} ${p.name}`}
                  loading={priority ? "eager" : "lazy"}
                  decoding="async"
                  className="pointer-events-none absolute top-0 aspect-[4/5] max-w-none"
                  style={{
                    width: "80%",
                    height: "auto",
                    left: "2%",
                    maskImage:
                      "radial-gradient(ellipse 40.4% 37.5% at 60% 50%, #000 97.5%, transparent 100%)",
                    WebkitMaskImage:
                      "radial-gradient(ellipse 40.4% 37.5% at 60% 50%, #000 97.5%, transparent 100%)",
                  }}
                />
              </div>
            ) : (
              <div
                className={`h-full w-full transition-transform duration-[1400ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.045] motion-reduce:transition-none ${
                  p.soldOut ? "grayscale-[55%]" : ""
                }`}
              >
                <SmoothImageCrossfade
                  src={img}
                  srcSet={imageSrcSet(img)}
                  sizes={sizes}
                  alt={`${p.brandName} ${p.name}`}
                  loading={priority ? "eager" : "lazy"}
                />
              </div>
            )
          ) : (
            <div className="grid h-full place-items-center px-3 text-center text-stone">
              <span className="serif text-base italic sm:text-xl">Photography to follow</span>
            </div>
          )}

          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/35 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />

          {p.soldOut && (
            <span className="eyebrow absolute left-0 top-0 bg-charcoal/90 px-2 py-1 text-[0.52rem] text-ivory backdrop-blur-sm sm:px-2.5 sm:py-1.5 sm:text-[0.55rem]">
              Sold out
            </span>
          )}
          {!p.soldOut && p.featured && (
            <span className="eyebrow absolute left-0 top-0 bg-paper/95 px-2 py-1 text-[0.52rem] text-burgundy ring-1 ring-inset ring-burgundy/25 backdrop-blur-sm sm:px-2.5 sm:py-1.5 sm:text-[0.55rem]">
              Featured
            </span>
          )}
        </div>
      </Link>

      <div className="mt-2.5 flex flex-1 flex-col sm:mt-3">
        <Link href={detailHref} prefetch={priority} className="block outline-offset-4">
          <p className="eyebrow truncate text-[0.58rem] text-stone sm:text-[0.65rem]">{p.brandName}</p>
          <h3 className="serif mt-0.5 line-clamp-2 break-words text-[0.98rem] leading-[1.16] text-charcoal sm:mt-1 sm:text-[1.22rem]">
            {p.name}
          </h3>
        </Link>

        {colors.length > 0 && (
          <ColorSwatchSelector
            colors={p.colors}
            colorOptions={colorOptions}
            selectedSlug={activeColor?.slug ?? null}
            onSelect={setSelectedSlug}
            productName={p.name}
            variant="compact"
            className="mt-2"
          />
        )}

        <div className="mt-auto pt-2.5 sm:pt-3">
          <Link href={detailHref} prefetch={priority} className="block outline-offset-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <p className="text-[0.84rem] font-medium tabular-nums tracking-wide text-ink sm:text-[0.95rem]">
                {formatPrice(p.price)}
              </p>
              <p className="text-[0.64rem] leading-snug text-stone sm:text-[0.72rem]">{availabilityLabel(p)}</p>
            </div>
          </Link>

          <Link
            href={detailHref}
            prefetch={priority}
            className="mt-2 flex min-h-8 items-center justify-between border-t border-charcoal/12 pt-2 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-charcoal transition-colors hover:text-burgundy sm:text-[0.68rem]"
          >
            <span>{p.soldOut ? "View piece" : "Enquire"}</span>
            <ArrowUpRight size={13} aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
