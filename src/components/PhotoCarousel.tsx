import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { PlacePhoto } from '../types';

interface PhotoCarouselProps {
  photos: PlacePhoto[];
  placeName: string;
  compact?: boolean;
}

export const PhotoCarousel: React.FC<PhotoCarouselProps> = ({
  photos,
  placeName,
  compact = false,
}) => {
  const [index, setIndex] = useState(0);
  /** 'primary' -> try photo.url; 'fallback' -> try photo.fallbackUrl; 'gradient' -> CSS card */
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
      if (curr === 'primary' && current.fallbackUrl && current.fallbackUrl !== current.url) {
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
      className={`relative overflow-hidden rounded-2xl bg-slate-100 select-none ${
        compact ? 'h-44 sm:h-48' : 'h-52 sm:h-60'
      }`}
    >
      {activeSrc ? (
        <img
          key={activeSrc}
          src={activeSrc}
          alt={`${placeName} — ${current.caption}`}
          loading="lazy"
          onError={handleImgError}
          className="h-full w-full object-cover transition-all duration-500"
        />
      ) : (
        <div
          className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${current.fallbackGradient} p-6 text-center text-white`}
        >
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
            <ImageIcon className="h-5 w-5 text-white" />
          </div>
          <p className="font-display text-lg font-semibold drop-shadow-sm">
            {placeName}
          </p>
          <p className="mt-1 max-w-xs text-xs text-white/90">
            {current.caption}
          </p>
        </div>
      )}

      {/* Subtle bottom gradient for caption legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />

      {/* Caption & photo counter */}
      <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-white">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium drop-shadow">
            {current.caption}
          </p>
          <p className="text-[10px] text-white/75">
            {stage === 'fallback'
              ? 'Category preview • tap Latest Photos (Google Maps) below'
              : current.credit}
          </p>
        </div>
        {photos.length > 1 && (
          <span className="shrink-0 rounded-full bg-slate-950/55 px-2 py-0.5 text-[11px] font-medium backdrop-blur-sm">
            {safeIndex + 1} / {photos.length}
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
            className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next photo"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {/* Dots */}
          <div className="absolute top-2.5 right-3 flex items-center gap-1.5 rounded-full bg-slate-950/40 px-2 py-1 backdrop-blur-sm">
            {photos.map((p, idx) => (
              <button
                key={p.url + idx}
                type="button"
                aria-label={`View photo ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/55'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
