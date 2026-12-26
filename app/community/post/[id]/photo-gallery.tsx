"use client";

import { useState } from "react";
import Image from "next/image";

type PhotoGalleryProps = {
  imageUrls: string[];
  occasionLabel: string;
  authorUsername: string;
};

// Main photo plus clickable thumbnails (when there's more than one).
export function PhotoGallery({ imageUrls, occasionLabel, authorUsername }: PhotoGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-lilac/40 shadow-sm">
        <Image
          src={imageUrls[activeIndex]}
          alt={`Photo ${activeIndex + 1} of ${imageUrls.length}, shared by @${authorUsername}`}
          fill
          loading="eager"
          sizes="(min-width: 1024px) 560px, 100vw"
          className="object-cover"
        />
        <span className="absolute left-4 top-4 rounded-full bg-cream/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]">
          {occasionLabel}
        </span>
        {imageUrls.length > 1 ? (
          <span className="absolute right-4 top-4 rounded-full bg-charcoal/80 px-3 py-1 text-[10px] font-semibold tracking-[0.2em] text-cream">
            {activeIndex + 1} / {imageUrls.length}
          </span>
        ) : null}
      </div>

      {imageUrls.length > 1 ? (
        <ul className="grid grid-cols-4 gap-3" aria-label="All photos">
          {imageUrls.map((url, index) => (
            <li key={url}>
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show photo ${index + 1}`}
                aria-pressed={index === activeIndex}
                className={`relative block aspect-square w-full overflow-hidden rounded-xl ring-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal ${
                  index === activeIndex ? "ring-charcoal" : "ring-transparent opacity-80 hover:opacity-100"
                }`}
              >
                <Image src={url} alt="" fill sizes="120px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
