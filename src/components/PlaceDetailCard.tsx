import React from 'react';
import {
  AlertTriangle,
  Camera,
  Car,
  Clock,
  ExternalLink,
  Footprints,
  MapPin,
  Navigation,
  Ship,
  Star,
  X,
} from 'lucide-react';
import { Place, TripDay } from '../types';
import { googleMapsUrl, RouteEstimate } from '../utils/geo';
import { getPlaceHoursInfo } from '../utils/hours';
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
  const hoursInfo = getPlaceHoursInfo(place);

  return (
    <div className="space-y-4">
      {/* Photo Hero with Overlay Close Button */}
      <div className="relative">
        <PhotoCarousel
          photos={place.photos}
          placeName={place.name}
          compact={compactPhoto}
        />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/92 text-[#111315] shadow-sm transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Editorial Header */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[#4A4A4A]">
          <span className="rounded bg-[#000000] px-2 py-0.5 font-semibold text-[#ECD06F]">
            {place.category}
          </span>
          <span>·</span>
          <span>{place.area}</span>
          {place.rating && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 rounded bg-[#ECD06F]/55 px-1.5 py-0.5 font-semibold text-[#000000]">
                <Star className="h-3 w-3 fill-[#000000] text-[#000000]" />
                {place.rating.toFixed(1)}
                {place.reviewCount && (
                  <span className="font-normal text-[#4A4A4A]">
                    ({place.reviewCount})
                  </span>
                )}
              </span>
            </>
          )}
          {extraHeaderBadge}
        </div>

        <h3 className="font-editorial text-[28px] leading-[1.1] text-[#000000]">
          {place.name}
        </h3>

        {place.address && (
          <p className="text-xs text-[#7A7770]">{place.address}</p>
        )}
      </div>

      {/* Subtle High-Signal Pharrell Coral Warning Rule */}
      {place.warningBadge && (
        <div className="flex items-start gap-2.5 border-l-2 border-[#FF9398] bg-[#FF9398]/18 py-2 pl-3 pr-2.5 text-xs font-medium text-[#000000]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C81E37]" />
          <span>{place.warningBadge}</span>
        </div>
      )}

      {/* Compact Add to Trip Bar */}
      {onTogglePlaceInDay && assignedDays && (
        <div className="flex items-center justify-between border-y border-black/8 py-2.5">
          <AddToTripControl
            placeId={place.id}
            assignedDays={assignedDays}
            onTogglePlaceInDay={onTogglePlaceInDay}
          />
        </div>
      )}

      {/* Key Specs List (Hairline-Separated, Zero Heavy Cards) */}
      <dl className="divide-y divide-black/7 border-b border-black/8 text-xs">
        {routeEstimate && originName && (
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[#4A4A4A]">
              <ModeIcon className="h-3.5 w-3.5 text-[#000000]" />
              <span>
                {routeEstimate.isSamePoint ? 'Reference' : `From ${originName}`}
              </span>
            </dt>
            <dd className="flex items-center gap-2 text-right font-medium text-[#000000]">
              <span>
                {routeEstimate.isSamePoint
                  ? 'Start pin'
                  : `${routeEstimate.distanceText} · ${routeEstimate.durationText}`}
              </span>
              {onSetAsOrigin && !isOrigin && (
                <button
                  type="button"
                  onClick={() => onSetAsOrigin(place.id)}
                  className="text-[11px] font-semibold text-[#000000] underline decoration-[#FF9398] decoration-2 underline-offset-2 hover:decoration-[#ECD06F]"
                >
                  Set start
                </button>
              )}
            </dd>
          </div>
        )}

        <div className="flex items-start justify-between gap-4 py-2.5">
          <dt className="shrink-0 text-[#5C616A]">Rates & Pay</dt>
          <dd className="text-right font-medium text-[#111315]">{place.fee}</dd>
        </div>

        <div className="flex items-start justify-between gap-4 py-2.5">
          <dt className="flex shrink-0 items-center gap-1.5 text-[#5C616A]">
            <Clock className="h-3.5 w-3.5 text-[#000000]" />
            <span>Open / Close</span>
          </dt>
          <dd className="text-right">
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <span className="font-mono-num font-semibold text-[#000000]">
                {hoursInfo.compactRange}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  hoursInfo.live.state === 'open' ||
                  hoursInfo.live.state === 'open24'
                    ? 'bg-[#157F53]/12 text-[#157F53]'
                    : hoursInfo.live.state === 'closed'
                    ? 'bg-[#FF9398]/30 text-[#000000]'
                    : 'bg-[#ECD06F]/50 text-[#000000]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    hoursInfo.live.state === 'open' ||
                    hoursInfo.live.state === 'open24'
                      ? 'bg-[#157F53]'
                      : hoursInfo.live.state === 'closed'
                      ? 'bg-[#C81E37]'
                      : 'bg-[#000000]'
                  }`}
                />
                {hoursInfo.live.label}
              </span>
            </div>
            {hoursInfo.openLabel !== 'Open 24 hours' && hoursInfo.closeLabel && (
              <p className="mt-0.5 text-[11px] text-[#5C616A]">
                Opens <strong className="text-[#000000]">{hoursInfo.openLabel}</strong> ·
                Closes <strong className="text-[#000000]">{hoursInfo.closeLabel}</strong>
              </p>
            )}
            {hoursInfo.note && (
              <p className="mt-0.5 text-[10.5px] text-[#76736C]">
                {hoursInfo.note}
              </p>
            )}
          </dd>
        </div>
      </dl>

      {/* Editorial Description */}
      <p className="text-[13px] leading-relaxed text-[#3E434B]">
        {place.description}
      </p>

      {/* Local Notes */}
      <div className="space-y-2 border-t border-black/8 pt-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A8F98]">
          Field Notes
        </p>
        <ul className="space-y-1.5 text-xs leading-relaxed text-[#3E434B]">
          {place.tips.map((tip, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF9398]" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Primary Actions */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <a
          href={mapsPhotosHref}
          target="_blank"
          rel="noopener"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#000000] px-4 py-2.5 text-xs font-semibold text-[#ECD06F] transition hover:bg-[#1a1a1a]"
        >
          <Camera className="h-3.5 w-3.5" />
          Latest Photos (Google Maps)
        </a>

        {place.id === 'izla-sugba' ? (
          <a
            href={pinDirectionsHref}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-black/15 bg-white/80 px-3 py-2.5 text-xs font-semibold text-[#000000] backdrop-blur-sm transition hover:bg-[#ECD06F]/35"
            title="Verified G. Borraska St, Santa Fe GPS coordinates"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#000000]" />
            Santa Fe Pin
          </a>
        ) : (
          onShowOnMap && (
            <button
              type="button"
              onClick={onShowOnMap}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-black/15 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-[#000000] backdrop-blur-sm transition hover:bg-[#ECD06F]/35"
            >
              <MapPin className="h-3.5 w-3.5 text-[#000000]" />
              Map
            </button>
          )
        )}
      </div>

      <p className="font-mono-num text-[10px] text-[#8A8F98]">
        {place.lat.toFixed(6)}, {place.lng.toFixed(6)} · ./images/{place.slug}.jpg
      </p>
    </div>
  );
};
