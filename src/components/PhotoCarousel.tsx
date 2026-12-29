import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { PlacePhoto } from '../types';

interface PhotoCarouselProps {
  photos: PlacePhoto[];
  placeName: string;
  compact?: boolean;
  bleed?: boolean;
}

export const PhotoCarousel: React.FC<PhotoCarouselProps> = ({
  photos,
  placeName,
  compact = false,
  bleed = false,
}) => {
  const [index, setIndex] = useState(0);
  const [stageByKey, setStageByKey] = useState<
    Record<string, 'primary' | 'fallback' | 'gradient'>
  >({});

  useEffect(() => {
    setIndex(0);
  }, [placeName]);

  const safeIndex = Math.min(index, Math.max(0, photos.length - 1));
  const current = photos[safeIndex];

  if (!current) return null;

  const photoKey = `${placeName}-${safeIndex}-${current.url}`;
  const stage = stageByKey[photoKey] ?? 'primary';
  const activeSrc =
    stage === 'primary'
      ? current.url
      : stage === 'fallback'
      ? current.fallbackUrl
      : null;

  const handleImgError = () => {
    setStageByKey((prev) => {
      const curr = prev[photoKey] ?? 'primary';
      if (
        curr === 'primary' &&
        current.fallbackUrl &&
        current.fallbackUrl !== current.url
      ) {
        return { ...prev, [photoKey]: 'fallback' };
      }
      return { ...prev, [photoKey]: 'gradient' };
    });
  };

  const prev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex((i) => (i === 0 ? photos.length - 1 : i - 1));
  };

  const next = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex((i) => (i === photos.length - 1 ? 0 : i + 1));
  };

  return (
    <div
      className={`relative overflow-hidden bg-[#ECEAE4] select-none ${
        bleed ? '' : 'rounded-xl'
      } ${compact ? 'h-48 sm:h-52' : 'h-56 sm:h-64'}`}
    >
      {activeSrc ? (
        <img
          key={activeSrc}
          src={activeSrc}
          alt={`${placeName} — ${current.caption}`}
          loading="lazy"
          onError={handleImgError}
          className="h-full w-full object-cover transition-transform duration-500"
        />
      ) : (
        <div
          className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${current.fallbackGradient} p-6 text-center text-white`}
        >
          <ImageIcon className="mb-2 h-5 w-5 text-white/80" />
          <p className="font-editorial text-2xl">{placeName}</p>
          <p className="mt-1 max-w-xs text-xs text-white/85">
            {current.caption}
          </p>
        </div>
      )}

      {/* Clean subtle bottom scrim for caption */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

      {/* Caption & photo counter */}
      <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-white">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">{current.caption}</p>
          <p className="text-[10px] text-white/70">
            {stage === 'fallback'
              ? 'Category preview · see Google Maps for latest photos'
              : current.credit}
          </p>
        </div>
        {photos.length > 1 && (
          <span className="font-mono-num shrink-0 rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-medium backdrop-blur-xs">
            {safeIndex + 1}/{photos.length}
          </span>
        )}
      </div>

      {/* Navigation controls */}
      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#111315] shadow-sm transition hover:bg-white active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#111315] shadow-sm transition hover:bg-white active:scale-95"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
    </div>
  );
};
