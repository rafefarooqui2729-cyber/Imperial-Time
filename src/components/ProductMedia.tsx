"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { Box, Images } from "lucide-react";
import { imageSrcSet } from "@/lib/utils";
import WatchLoader from "@/components/loading/WatchLoader";
import { HERO_WATCH, getModelPoster, getWatchAssetMeta, isPlayableModel } from "@/lib/watch-assets";
import SmoothImageCrossfade from "./SmoothImageCrossfade";

const ProductViewer = dynamic(() => import("./three/ProductViewer"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[22rem] place-items-center bg-[radial-gradient(ellipse_at_50%_40%,#3a1a21_0%,#1b1a19_70%)] text-ivory">
      <WatchLoader variant="product" label="Preparing 3D viewer" />
    </div>
  ),
});

export default function ProductMedia({
  name,
  images,
  model3d,
  preferredImage,
}: {
  name: string;
  images: string[];
  model3d: string | null;
  preferredImage?: string;
}) {
  const [view, setView] = useState<"photo" | "3d">("photo");
  const [manualPick, setManualPick] = useState<{ forPreferred: string | undefined; url: string } | null>(null);
  const photoTabRef = useRef<HTMLButtonElement>(null);
  const threeDTabRef = useRef<HTMLButtonElement>(null);

  const galleryImages =
    preferredImage && !images.includes(preferredImage) ? [preferredImage, ...images] : images;
  const current =
    manualPick && manualPick.forPreferred === preferredImage && galleryImages.includes(manualPick.url)
      ? manualPick.url
      : preferredImage && galleryImages.includes(preferredImage)
        ? preferredImage
        : galleryImages[0];
  const index = current ? Math.max(0, galleryImages.indexOf(current)) : 0;

  const playable = isPlayableModel(model3d);
  const meta = getWatchAssetMeta(model3d);
  const poster = getModelPoster(model3d, images[0]);
  const note =
    model3d === HERO_WATCH.modelUrl
      ? "Studio model — a generic chronograph, not an exact representation of this piece."
      : undefined;

  const onTabKey = (e: React.KeyboardEvent) => {
    let next: "photo" | "3d" | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") next = view === "photo" ? "3d" : "photo";
    else if (e.key === "Home") next = "photo";
    else if (e.key === "End") next = "3d";
    if (!next) return;
    e.preventDefault();
    setView(next);
    (next === "photo" ? photoTabRef : threeDTabRef).current?.focus();
  };

  const viewer = view === "3d" && playable;

  return (
    <div>
      {playable && model3d && (
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Product media">
          {(
            [
              ["photo", "Photographs", Images, photoTabRef],
              ["3d", "3D view", Box, threeDTabRef],
            ] as const
          ).map(([key, label, Icon, tabRef]) => (
            <button
              key={key}
              ref={tabRef}
              id={`media-tab-${key}`}
              role="tab"
              type="button"
              aria-selected={view === key}
              aria-controls="media-panel"
              tabIndex={view === key ? 0 : -1}
              onClick={() => setView(key)}
              onKeyDown={onTabKey}
              className={`btn min-h-11 gap-2 px-5 ${view === key ? "btn-solid" : "btn-line"}`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      )}

      <div
        id="media-panel"
        role={playable ? "tabpanel" : undefined}
        aria-labelledby={playable ? `media-tab-${view}` : undefined}
        className="relative aspect-[4/5] w-full overflow-hidden bg-bone sm:aspect-square lg:aspect-[4/5]"
      >
        {viewer && model3d ? (
          <ProductViewer
            modelUrl={model3d}
            name={name}
            poster={poster}
            note={note}
            credit={meta?.credit}
          />
        ) : current ? (
          <SmoothImageCrossfade
            src={current}
            srcSet={imageSrcSet(current)}
            sizes="(min-width: 1024px) 50vw, 100vw"
            alt={`${name} — view ${index + 1} of ${galleryImages.length}`}
            loading="eager"
            fetchPriority="high"
          />
        ) : (
          <div className="grid h-full place-items-center text-stone">
            <p className="serif text-2xl italic">Photography to follow</p>
          </div>
        )}
      </div>

      {!viewer && galleryImages.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-3">
          {galleryImages.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setManualPick({ forPreferred: preferredImage, url: src })}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index}
                className={`block aspect-square w-full overflow-hidden bg-bone transition-opacity ${
                  i === index ? "opacity-100 ring-1 ring-burgundy ring-offset-2 ring-offset-paper" : "opacity-60 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src.replace(/-1600\.webp$/, "-480.webp")} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
