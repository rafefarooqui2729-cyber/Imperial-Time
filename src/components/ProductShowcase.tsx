"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const colors = resolveColors(p.colors, colorOptions);
  const fallbackSlug = colors[0]?.slug ?? null;
  const resolveValid = (raw: string | null | undefined) => {
    const clean = raw?.trim().toLowerCase();
    return clean && colors.some((c) => c.slug === clean) ? clean : null;
  };

  const urlColorSlug = resolveValid(searchParams.get("color"));
  const [selectedSlug, setSelectedSlug] = useState<string | null>(urlColorSlug ?? fallbackSlug);
  const [syncedUrlSlug, setSyncedUrlSlug] = useState<string | null>(urlColorSlug);

  if (urlColorSlug !== syncedUrlSlug) {
  setSyncedUrlSlug(urlColorSlug);
  setSelectedSlug(urlColorSlug ?? fallbackSlug);
}

  const activeColor = colors.find((c) => c.slug === selectedSlug) ?? colors[0] ?? null;
  const preferredImage = resolveColorImageUrl(p.images, p.colorImages, activeColor?.slug);

  const handleSelectColor = (slug: string) => {
    const validSlug = resolveValid(slug) ?? fallbackSlug;
    if (!validSlug) return;
    setSelectedSlug(validSlug);

    const params = new URLSearchParams(searchParams.toString());
    params.set("color", validSlug);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-7">
        <ProductMedia
          name={`${p.brandName} ${p.name}`}
          images={p.images}
          model3d={p.model3d}
          preferredImage={preferredImage}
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
            onSelectColor={handleSelectColor}
          />
          {specsSlot}
        </div>
      </div>
    </div>
  );
}
