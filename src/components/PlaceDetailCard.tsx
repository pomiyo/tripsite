import React from 'react';
import {
  AlertTriangle,
  Camera,
  Car,
  Clock,
  ExternalLink,
  Footprints,
  Lightbulb,
  MapPin,
  Navigation,
  Ship,
  Star,
  Ticket,
  X,
} from 'lucide-react';
import { Place, TripDay } from '../types';
import { googleMapsUrl, RouteEstimate } from '../utils/geo';
import { AddToTripControl } from './AddToTripControl';
import { PhotoCarousel } from './PhotoCarousel';

interface PlaceDetailCardProps {
  place: Place;
  routeEstimate?: RouteEstimate | null;
  originName?: string;
  isOrigin?: boolean;
  onSetAsOrigin?: (placeId: string) => void;
  onClose?: () => void;
  onShowOnMap?: () => void;
  compactPhoto?: boolean;
  extraHeaderBadge?: React.ReactNode;
  assignedDays?: TripDay[];
  onTogglePlaceInDay?: (placeId: string, day: TripDay) => void;
}

const MODE_ICON = {
  walk: Footprints,
  trike: Car,
  boat: Ship,
};

export const PlaceDetailCard: React.FC<PlaceDetailCardProps> = ({
  place,
  routeEstimate,
  originName,
  isOrigin,
  onSetAsOrigin,
  onClose,
  onShowOnMap,
  compactPhoto = false,
  extraHeaderBadge,
  assignedDays,
  onTogglePlaceInDay,
}) => {
  const ModeIcon = routeEstimate ? MODE_ICON[routeEstimate.mode] : Navigation;
  const mapsPhotosHref =
    place.googleMapsUrl || googleMapsUrl(place.lat, place.lng, place.name);
  const pinDirectionsHref = googleMapsUrl(place.lat, place.lng, place.name);

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-inset ring-teal-600/15">
              {place.category}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 ring-1 ring-inset ring-amber-600/15">
              <MapPin className="h-3 w-3" />
              {place.area}
            </span>
            {place.rating && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                {place.rating.toFixed(1)}
                {place.reviewCount && (
                  <span className="font-medium text-amber-800">
                    ({place.reviewCount})
                  </span>
                )}
              </span>
            )}
            {extraHeaderBadge}
          </div>
          <h3 className="font-display text-xl font-semibold text-slate-900 leading-snug">
            {place.name}
          </h3>
          {place.address && (
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              {place.address}
            </p>
          )}
          <p className="mt-1 text-sm text-slate-600">{place.tagline}</p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Warning Badge Banner (e.g., post-Sept 2025 earthquake advisories) */}
      {place.warningBadge && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-300/80 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{place.warningBadge}</span>
        </div>
      )}

      {/* Photo Gallery */}
      <PhotoCarousel
        photos={place.photos}
        placeName={place.name}
        compact={compactPhoto}
      />

      {/* + Add to Custom Trip Control */}
      {onTogglePlaceInDay && assignedDays && (
        <div className="rounded-xl border border-stone-200/80 bg-[#faf7f2] p-3">
          <AddToTripControl
            placeId={place.id}
            assignedDays={assignedDays}
            onTogglePlaceInDay={onTogglePlaceInDay}
          />
        </div>
      )}

      {/* Distance / route callout */}
      {routeEstimate && originName && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200/70 bg-teal-50/70 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 text-sm text-teal-950">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
              <ModeIcon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-teal-700">
                {routeEstimate.isSamePoint
                  ? 'Selected Starting Pin'
                  : `From ${originName}`}
              </p>
              <p className="font-semibold text-slate-900">
                {routeEstimate.isSamePoint
                  ? 'Route distances are measured from here'
                  : `${routeEstimate.distanceText} • ${routeEstimate.durationText}`}
              </p>
            </div>
          </div>

          {onSetAsOrigin && !isOrigin && (
            <button
              type="button"
              onClick={() => onSetAsOrigin(place.id)}
              className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-800 shadow-xs ring-1 ring-teal-200 transition hover:bg-teal-100/70"
            >
              Set as Start Pin
            </button>
          )}
        </div>
      )}

      {/* Key Info Grid: Fee & Hours */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-stone-200/80 bg-[#fcfaf7] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <Ticket className="h-3.5 w-3.5 text-teal-700" />
            Rates, Fees & Payment
          </div>
          <p className="mt-1 text-sm font-medium text-slate-800">{place.fee}</p>
        </div>
        <div className="rounded-xl border border-stone-200/80 bg-[#fcfaf7] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <Clock className="h-3.5 w-3.5 text-teal-700" />
            Hours & Best Time
          </div>
          <p className="mt-1 text-sm font-medium text-slate-800">
            {place.hours}
          </p>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm leading-relaxed text-slate-600">
        {place.description}
      </p>

      {/* Local Tips */}
      <div className="rounded-xl border border-amber-200/70 bg-amber-50/55 p-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
          <Lightbulb className="h-3.5 w-3.5 text-amber-700" />
          Local Group Tips
        </div>
        <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
          {place.tips.map((tip, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Actions: Latest Photos (Google Maps) + GPS Pin */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <a
          href={mapsPhotosHref}
          target="_blank"
          rel="noopener"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0d6e7a] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0a5761] active:scale-[0.99]"
        >
          <Camera className="h-4 w-4" />
          Latest Photos (Google Maps)
        </a>
        {place.id === 'izla-sugba' ? (
          <a
            href={pinDirectionsHref}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-50"
            title="Verified G. Borraska St, Santa Fe GPS coordinates"
          >
            <ExternalLink className="h-3.5 w-3.5 text-teal-700" />
            Santa Fe GPS Pin
          </a>
        ) : (
          onShowOnMap && (
            <button
              type="button"
              onClick={onShowOnMap}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-stone-50"
            >
              <MapPin className="h-4 w-4 text-teal-700" />
              Show on Map
            </button>
          )
        )}
      </div>

      <p className="text-[11px] text-slate-400">
        Verified GPS: {place.lat.toFixed(6)}, {place.lng.toFixed(6)} • Photo
        file: <code className="text-slate-500">./images/{place.slug}.jpg</code>
      </p>
    </div>
  );
};
