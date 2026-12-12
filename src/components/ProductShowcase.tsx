"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { PRODUCT_COLORS, resolveColors, type ColorOption } from "@/lib/colors";
import { resolveColorImageUrl } from "@/lib/utils";
import ProductMedia from "./ProductMedia";
import ProductVariantEnquiry from "./ProductVariantEnquiry";

export default function ProductShowcase({
  product: p,
  colorOptions = PRODUCT_COLORS,
  productUrl,
  whatsappNumber,
  headerSlot,
  specsSlot,
}: {
  product: {
    name: string;
    brandName: string;
    reference: string | null;
    price: number | null;
    soldOut: boolean;
    availability: string;
    images: string[];
    colors: string[];
    colorImages: Record<string, string>;
    model3d: string | null;
    description: string | null;
  };
  colorOptions?: readonly ColorOption[];
  productUrl: string;
  whatsappNumber: string;
  headerSlot: ReactNode;
  specsSlot: ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const colors = resolveColors(p.colors, colorOptions);
  const fallbackSlug = colors[0]?.slug ?? null;
  const resolveValid = useCallback(
    (raw: string | null | undefined) => {
      const clean = raw?.trim().toLowerCase();
      return clean && colors.some((c) => c.slug === clean) ? clean : null;
    },
    [colors],
  );

  const urlColorSlug = resolveValid(searchParams.get("color"));
  const [selectedSlug, setSelectedSlug] = useState<string | null>(urlColorSlug ?? fallbackSlug);

  // Sync when the user navigates browser history (Back/Forward).
  useEffect(() => {
    const onPopState = () => {
      const fromUrl = resolveValid(new URLSearchParams(window.location.search).get("color"));
      setSelectedSlug(fromUrl ?? fallbackSlug);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [fallbackSlug, resolveValid]);

  const activeColor = colors.find((c) => c.slug === selectedSlug) ?? colors[0] ?? null;
  const preferredImage = resolveColorImageUrl(p.images, p.colorImages, activeColor?.slug);

  const handleSelectColor = useCallback(
    (slug: string) => {
      const validSlug = resolveValid(slug) ?? fallbackSlug;
      if (!validSlug) return;
      setSelectedSlug(validSlug);

      // Update browser history directly without triggering a redundant RSC network fetch.
      const params = new URLSearchParams(window.location.search);
      params.set("color", validSlug);
      const qs = params.toString();
      const nextUrl = qs ? `${pathname}?${qs}` : pathname;
      window.history.replaceState(window.history.state, "", nextUrl);
    },
    [fallbackSlug, pathname, resolveValid],
  );

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-7">
        <ProductMedia
          name={`${p.brandName} ${p.name}`}
          images={p.images}
          model3d={p.model3d}
          preferredImage={preferredImage}
          colors={colors}
          activeColorSlug={activeColor?.slug ?? null}
          colorImages={p.colorImages}
          onSelectColor={handleSelectColor}
        />
      </div>

      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-24">
          {headerSlot}
          <ProductVariantEnquiry
            product={{
              name: p.name,
              brandName: p.brandName,
              reference: p.reference,
              price: p.price,
              soldOut: p.soldOut,
              availability: p.availability,
              colors: p.colors,
              description: p.description,
            }}
            colorOptions={colorOptions}
            productUrl={productUrl}
            whatsappNumber={whatsappNumber}
            activeColor={activeColor}
            selectedImageUrl={preferredImage ?? null}
            onSelectColor={handleSelectColor}
          />
          {specsSlot}
        </div>
      </div>
    </div>
  );
}
