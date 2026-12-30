import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Car,
  ChevronRight,
  Clock,
  Footprints,
  List,
  Map as MapIcon,
  Navigation,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Ship,
  Star,
  X,
} from 'lucide-react';
import {
  PLACE_AREAS,
  PLACE_CATEGORIES,
  PLACES,
  PLACES_BY_ID,
} from '../data/places';
import { AreaFilter, CategoryFilter, CustomPlan, TripDay } from '../types';
import { getPlaceAssignedDays } from '../utils/customPlan';
import { estimateTravelBetween, googleMapsUrl } from '../utils/geo';
import { getPlaceHoursInfo } from '../utils/hours';
import { AddToTripControl } from './AddToTripControl';
import { LeafletMap, MapStopMarker, RouteLineSpec } from './LeafletMap';
import { PlaceDetailCard } from './PlaceDetailCard';

interface PlacesExplorerProps {
  customPlan: CustomPlan;
  onTogglePlaceInDay: (placeId: string, day: TripDay) => void;
  mobileView: 'map' | 'list';
  onChangeMobileView: (view: 'map' | 'list') => void;
}

const MODE_ICON = {
  walk: Footprints,
  trike: Car,
  boat: Ship,
};

export const PlacesExplorer: React.FC<PlacesExplorerProps> = ({
  customPlan,
  onTogglePlaceInDay,
  mobileView,
  onChangeMobileView,
}) => {
  const [areaFilter, setAreaFilter] = useState<AreaFilter>('All');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('kota-beach');
  const [originPlaceId, setOriginPlaceId] = useState<string>('kota-beach');
  const [desktopLeftOpen, setDesktopLeftOpen] = useState<boolean>(true);
  const [desktopDetailOpen, setDesktopDetailOpen] = useState<boolean>(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [fitTrigger, setFitTrigger] = useState<number>(0);

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PLACES.filter((p) => {
      if (areaFilter !== 'All' && p.area !== areaFilter) return false;
      if (category !== 'All' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        (p.address && p.address.toLowerCase().includes(q)) ||
        p.tagline.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [areaFilter, category, searchQuery]);

  const originPlace = PLACES_BY_ID[originPlaceId] ?? PLACES[0];

  useEffect(() => {
    if (
      filteredPlaces.length > 0 &&
      !filteredPlaces.some((p) => p.id === selectedPlaceId)
    ) {
      setSelectedPlaceId(filteredPlaces[0].id);
    }
  }, [filteredPlaces, selectedPlaceId]);

  const selectedPlace =
    PLACES_BY_ID[selectedPlaceId] ?? filteredPlaces[0] ?? PLACES[0];

  const activeRouteEstimate = useMemo(
    () => estimateTravelBetween(originPlace, selectedPlace),
    [originPlace, selectedPlace]
  );

  const mapMarkers: MapStopMarker[] = useMemo(() => {
    const list = [...filteredPlaces];
    if (!list.some((p) => p.id === originPlace.id)) {
      list.unshift(originPlace);
    }
    return list.map((place) => ({
      place,
      subtitle:
        place.id === originPlace.id
          ? 'Starting pin'
          : `${estimateTravelBetween(originPlace, place).distanceText} · ${
              estimateTravelBetween(originPlace, place).durationText
            }`,
    }));
  }, [filteredPlaces, originPlace]);

  const routes: RouteLineSpec[] = useMemo(() => {
    if (originPlace.id === selectedPlace.id) return [];
    return [
      {
        points: [
          [originPlace.lat, originPlace.lng],
          [selectedPlace.lat, selectedPlace.lng],
        ],
        dashed: activeRouteEstimate.mode === 'boat',
        color: activeRouteEstimate.mode === 'boat' ? '#FF9398' : '#000000',
        label: `${activeRouteEstimate.distanceText} · ${activeRouteEstimate.durationText}`,
      },
    ];
  }, [originPlace, selectedPlace, activeRouteEstimate]);

  const handleSelectPlace = (id: string, openMobileSheet = false) => {
    setSelectedPlaceId(id);
    setDesktopDetailOpen(true);
    if (openMobileSheet) {
      setMobileSheetOpen(true);
    }
  };

  const selectedPhoto = selectedPlace.photos[0];
  const selectedMapsHref =
    selectedPlace.googleMapsUrl ||
    googleMapsUrl(selectedPlace.lat, selectedPlace.lng, selectedPlace.name);
  const selectedHours = getPlaceHoursInfo(selectedPlace);

  return (
    <div
      className={
        mobileView === 'list'
          ? 'relative min-h-dvh w-full lg:h-full lg:overflow-hidden'
          : 'relative h-full w-full overflow-hidden'
      }
    >
      {/* FULL-SCREEN INTERACTIVE MAP CANVAS (hidden on mobile List for native iOS WKWebView scroll) */}
      <div
        className={`absolute inset-0 z-0 ${
          mobileView === 'list' ? 'hidden lg:block' : 'block'
        }`}
      >
        <LeafletMap
          markers={mapMarkers}
          activePlaceId={selectedPlace.id}
          originPlaceId={originPlace.id}
          routes={routes}
          onSelectPlace={(id) => handleSelectPlace(id, false)}
          fitAllTrigger={fitTrigger}
          overlayPadding={{
            left: desktopLeftOpen ? 428 : 48,
            right: desktopDetailOpen ? 416 : 48,
            top: 90,
            bottom: 110,
          }}
        />
      </div>

      {/* DESKTOP: COLLAPSED LEFT PANEL BUTTON */}
      {!desktopLeftOpen && (
        <button
          type="button"
          onClick={() => setDesktopLeftOpen(true)}
          className="glass-dark absolute left-4 top-[72px] z-20 hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#111315] lg:inline-flex"
        >
          <PanelLeftOpen className="h-4 w-4 text-[#ECD06F]" />
          Browse {filteredPlaces.length} Spots
        </button>
      )}

      {/* DESKTOP: LEFT ARCHITECTURAL EXPLORER SHEET */}
      {desktopLeftOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] left-4 top-[70px] z-20 hidden w-[392px] flex-col overflow-hidden rounded-2xl lg:flex xl:w-[412px]">
          {/* Drawer Header */}
          <div className="space-y-3 border-b border-black/8 bg-white/60 px-4 py-3.5 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8F98]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${PLACES.length} Bantayan Island spots…`}
                  aria-label="Search Bantayan Island places"
                  className="w-full rounded-lg border border-black/10 bg-[#F7F6F2] py-2 pl-8.5 pr-8 text-xs font-medium text-[#111315] placeholder:text-[#8A8F98] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A8F98] hover:text-[#111315]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDesktopLeftOpen(false)}
                title="Hide list for full-screen map"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-white text-[#5C616A] transition hover:bg-[#F7F6F2] hover:text-[#111315]"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>

            {/* Municipality / Area Filter Strip */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 coastal-scroll">
              {PLACE_AREAS.map((areaItem) => {
                const active = areaFilter === areaItem.id;
                const count =
                  areaItem.id === 'All'
                    ? PLACES.length
                    : PLACES.filter((p) => p.area === areaItem.id).length;
                return (
                  <button
                    key={areaItem.id}
                    type="button"
                    onClick={() => {
                      setAreaFilter(areaItem.id);
                      setFitTrigger((n) => n + 1);
                    }}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
                      active
                        ? 'bg-[#ECD06F] text-[#000000] ring-1 ring-black/15'
                        : 'bg-black/5 text-[#4A4A4A] hover:bg-[#ECD06F]/35 hover:text-[#000000]'
                    }`}
                  >
                    {areaItem.label}
                    <span className="ml-1 font-mono-num text-[9.5px] opacity-70">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Category Filter Strip */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 coastal-scroll">
              {PLACE_CATEGORIES.map((cat) => {
                const active = category === cat;
                const count =
                  cat === 'All'
                    ? PLACES.length
                    : PLACES.filter((p) => p.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setFitTrigger((n) => n + 1);
                    }}
                    className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'bg-[#000000] text-[#ECD06F] shadow-xs'
                        : 'text-[#4A4A4A] hover:bg-[#ECD06F]/35 hover:text-[#000000]'
                    }`}
                  >
                    {cat}
                    <span
                      className={`ml-1 text-[10px] ${
                        active ? 'text-white/65' : 'text-[#8A8F98]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Origin Pin & Fit Controls */}
            <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
              <label className="flex min-w-0 flex-1 items-center gap-1.5 text-[#5C616A]">
                <Navigation className="h-3 w-3 shrink-0 text-[#000000]" />
                <span className="shrink-0">From</span>
                <select
                  value={originPlaceId}
                  onChange={(e) => setOriginPlaceId(e.target.value)}
                  className="min-w-0 flex-1 truncate bg-transparent font-semibold text-[#000000] outline-none"
                  aria-label="Starting pin for distance calculation"
                >
                  {PLACES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id === 'kota-beach'
                        ? 'Kota Beach (Santa Fe)'
                        : p.name}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setFitTrigger((n) => n + 1)}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#000000] underline decoration-[#ECD06F] decoration-2 underline-offset-2 hover:decoration-[#FF9398]"
              >
                <RotateCcw className="h-3 w-3" />
                Fit map
              </button>
            </div>
          </div>

          {/* Hairline-Separated Editorial Place List */}
          <div className="flex-1 divide-y divide-black/7 overflow-y-auto bg-white/45 coastal-scroll">
            {filteredPlaces.length === 0 && (
              <div className="p-8 text-center text-xs text-[#5C616A]">
                No places match your current filter.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setAreaFilter('All');
                    setCategory('All');
                  }}
                  className="font-semibold text-[#0D6E82] underline"
                >
                  Reset filters
                </button>
              </div>
            )}

            {filteredPlaces.map((place, idx) => {
              const isSelected = place.id === selectedPlace.id;
              const isOrigin = place.id === originPlace.id;
              const est = estimateTravelBetween(originPlace, place);
              const ModeIcon = MODE_ICON[est.mode];
              const primaryPhoto = place.photos[0];
              const mapsHref =
                place.googleMapsUrl ||
                googleMapsUrl(place.lat, place.lng, place.name);
              const hoursInfo = getPlaceHoursInfo(place);

              return (
                <div
                  key={place.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectPlace(place.id, false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectPlace(place.id, false);
                    }
                  }}
                  className={`group relative cursor-pointer px-4 py-3.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#ECD06F]/22'
                      : 'bg-transparent hover:bg-white/65'
                  }`}
                >
                  {/* Pharrell Shimmer Selection Indicator */}
                  {isSelected && (
                    <span className="pharrell-shimmer-bar absolute inset-y-0 left-0 w-[3px]" />
                  )}

                  <div className="flex gap-3.5">
                    <div
                      className={`relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-lg bg-gradient-to-br ${primaryPhoto.fallbackGradient}`}
                    >
                      <img
                        src={primaryPhoto.url}
                        alt={place.name}
                        loading="lazy"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.fallbackApplied === '1') {
                            img.style.display = 'none';
                            return;
                          }
                          img.dataset.fallbackApplied = '1';
                          img.src = primaryPhoto.fallbackUrl;
                        }}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span
                        className={`font-mono-num absolute left-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded px-1 text-[10px] font-semibold ${
                          isOrigin
                            ? 'bg-[#ECD06F] text-[#000000]'
                            : 'bg-[#000000]/80 text-white'
                        }`}
                      >
                        {isOrigin ? '★' : idx + 1}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="truncate text-[13.5px] font-semibold text-[#000000]">
                          {place.name}
                        </h3>
                        <span className="shrink-0 text-[11px] font-medium text-[#4A4A4A]">
                          {place.feeShort}
                        </span>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#4A4A4A]">
                        {place.rating && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#000000]">
                            <Star className="h-2.5 w-2.5 fill-[#ECD06F] text-[#B59224]" />
                            {place.rating.toFixed(1)}
                          </span>
                        )}
                        <span className="rounded bg-[#000000]/6 px-1.5 py-0.2 font-medium text-[#000000]">
                          {place.category}
                        </span>
                        <span className="text-black/20">·</span>
                        <span className="truncate">{place.area}</span>
                      </div>

                      <p className="mt-1 line-clamp-1 text-[11.5px] text-[#4A4A4A]">
                        {place.tagline}
                      </p>

                      {/* Opening & Closing Time Row */}
                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[10.5px] text-[#4A4A4A]">
                        <Clock className="h-3 w-3 shrink-0 text-[#76736C]" />
                        <span className="font-mono-num font-medium text-[#000000]">
                          {hoursInfo.compactRange}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1 py-0.2 text-[9.5px] font-semibold ${
                            hoursInfo.live.state === 'open' ||
                            hoursInfo.live.state === 'open24'
                              ? 'bg-[#157F53]/12 text-[#157F53]'
                              : hoursInfo.live.state === 'closed'
                              ? 'bg-[#FF9398]/30 text-[#000000]'
                              : 'bg-[#ECD06F]/45 text-[#000000]'
                          }`}
                        >
                          {hoursInfo.live.label}
                        </span>
                      </div>

                      {place.warningBadge && (
                        <p className="mt-1 flex items-center gap-1 truncate rounded bg-[#FF9398]/18 px-1.5 py-0.5 text-[10.5px] font-medium text-[#000000]">
                          <AlertTriangle className="h-3 w-3 shrink-0 text-[#D93848]" />
                          <span className="truncate">{place.warningBadge}</span>
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-mono-num inline-flex items-center gap-1 text-[10.5px] text-[#5C616A]">
                          <ModeIcon className="h-3 w-3 text-[#8A8F98]" />
                          {est.isSamePoint
                            ? 'Start pin'
                            : `${est.distanceText} · ${est.durationText}`}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <AddToTripControl
                            placeId={place.id}
                            assignedDays={getPlaceAssignedDays(
                              customPlan,
                              place.id
                            )}
                            onTogglePlaceInDay={onTogglePlaceInDay}
                            compact
                          />
                          <a
                            href={mapsHref}
                            target="_blank"
                            rel="noopener"
                            onClick={(e) => e.stopPropagation()}
                            title="Latest Photos (Google Maps)"
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium text-[#5C616A] transition hover:bg-black/5 hover:text-[#111315]"
                          >
                            <Camera className="h-3 w-3" />
                            Photos
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      )}

      {/* DESKTOP: RIGHT FLOATING SPOTLIGHT PANEL */}
      {desktopDetailOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] right-4 top-[122px] z-20 hidden w-[380px] overflow-y-auto rounded-2xl p-4 lg:block xl:w-[400px] coastal-scroll">
          <PlaceDetailCard
            place={selectedPlace}
            routeEstimate={activeRouteEstimate}
            originName={originPlace.name}
            isOrigin={originPlace.id === selectedPlace.id}
            onSetAsOrigin={(id) => setOriginPlaceId(id)}
            onClose={() => setDesktopDetailOpen(false)}
            assignedDays={getPlaceAssignedDays(customPlan, selectedPlace.id)}
            onTogglePlaceInDay={onTogglePlaceInDay}
            compactPhoto
          />
        </aside>
      )}

      {/* MOBILE: FLOATING TOP SEARCH + CATEGORY BAR */}
      <div className="safe-subbar-top pointer-events-none fixed inset-x-3 z-20 space-y-2 lg:hidden">
        <div className="glass-panel pointer-events-auto flex items-center gap-2 rounded-xl p-1.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8F98]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${PLACES.length} spots…`}
              className="w-full rounded-lg bg-transparent py-1.5 pl-8 pr-6 text-xs font-medium text-[#111315] placeholder:text-[#8A8F98] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#8A8F98]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              const next = mobileView === 'map' ? 'list' : 'map';
              onChangeMobileView(next);
              if (next === 'map') setFitTrigger((n) => n + 1);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#111315] px-3 py-1.5 text-xs font-semibold text-white"
          >
            {mobileView === 'map' ? (
              <>
                <List className="h-3.5 w-3.5" />
                List ({filteredPlaces.length})
              </>
            ) : (
              <>
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </>
            )}
          </button>
        </div>

        {/* Municipality + Category Pills */}
        <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5 coastal-scroll">
          {PLACE_AREAS.map((areaItem) => {
            const active = areaFilter === areaItem.id;
            return (
              <button
                key={areaItem.id}
                type="button"
                onClick={() => {
                  setAreaFilter(areaItem.id);
                  setFitTrigger((n) => n + 1);
                }}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold shadow-xs transition ${
                  active
                    ? 'bg-[#ECD06F] text-[#000000] ring-1 ring-black/15'
                    : 'bg-white/95 text-[#3E434B] ring-1 ring-black/10'
                }`}
              >
                {areaItem.label}
              </button>
            );
          })}
          <span className="h-3.5 w-[1px] shrink-0 bg-black/15" />
          {PLACE_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setFitTrigger((n) => n + 1);
                }}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium shadow-xs transition ${
                  active
                    ? 'bg-[#000000] text-[#ECD06F]'
                    : 'bg-white/95 text-[#3E434B] ring-1 ring-black/10'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* MOBILE: FIT ALL BUTTON */}
      {mobileView === 'map' && (
        <button
          type="button"
          onClick={() => setFitTrigger((n) => n + 1)}
          className="glass-dark safe-mapctrl-bottom absolute left-3 z-20 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-semibold text-white lg:hidden"
        >
          <RotateCcw className="h-3 w-3 text-cyan-300" />
          Fit All
        </button>
      )}

      {/* MOBILE: MAP VIEW PEEK CARD */}
      {mobileView === 'map' && (
        <div className="safe-peek-bottom pointer-events-none absolute inset-x-3 z-20 lg:hidden">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setMobileSheetOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setMobileSheetOpen(true);
            }}
            className="glass-panel pointer-events-auto flex items-center gap-3 rounded-2xl p-3 active:scale-[0.99] transition"
          >
            <div
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${selectedPhoto.fallbackGradient}`}
            >
              <img
                key={selectedPlace.id}
                src={selectedPhoto.url}
                alt={selectedPlace.name}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fb === '1') {
                    img.style.display = 'none';
                    return;
                  }
                  img.dataset.fb = '1';
                  img.src = selectedPhoto.fallbackUrl;
                }}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[#5C616A]">
                <span className="font-semibold text-[#0D6E82]">
                  {selectedPlace.category}
                </span>
                <span>·</span>
                <span className="font-mono-num">
                  {activeRouteEstimate.isSamePoint
                    ? 'Start pin'
                    : activeRouteEstimate.distanceText}
                </span>
                {selectedPlace.rating && (
                  <>
                    <span>·</span>
                    <span className="font-semibold text-[#111315]">
                      {selectedPlace.rating.toFixed(1)}★
                    </span>
                  </>
                )}
              </div>
              <h3 className="truncate text-sm font-semibold text-[#111315]">
                {selectedPlace.name}
              </h3>
              <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-[#4A4A4A]">
                <Clock className="h-3 w-3 shrink-0 text-[#76736C]" />
                <span className="font-mono-num truncate font-medium text-[#000000]">
                  {selectedHours.compactRange}
                </span>
                <span className="text-black/20">·</span>
                <span
                  className={
                    selectedHours.live.state === 'open' ||
                    selectedHours.live.state === 'open24'
                      ? 'font-semibold text-[#157F53]'
                      : 'font-semibold text-[#000000]'
                  }
                >
                  {selectedHours.live.label}
                </span>
              </p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <AddToTripControl
                  placeId={selectedPlace.id}
                  assignedDays={getPlaceAssignedDays(
                    customPlan,
                    selectedPlace.id
                  )}
                  onTogglePlaceInDay={onTogglePlaceInDay}
                  compact
                />
                <a
                  href={selectedMapsHref}
                  target="_blank"
                  rel="noopener"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#F2F0EB] px-2 py-1 text-[10.5px] font-medium text-[#111315]"
                >
                  <Camera className="h-3 w-3" />
                  Photos
                </a>
              </div>
            </div>

            <ChevronRight className="h-4 w-4 shrink-0 text-[#8A8F98]" />
          </div>
        </div>
      )}

      {/* MOBILE: FULL-SCREEN LIST VIEW — Native Document Flow */}
      {mobileView === 'list' && (
        <div className="safe-list-explore relative z-10 min-h-dvh px-3 lg:hidden">
          <div className="editorial-sheet overflow-hidden rounded-2xl divide-y divide-black/7">
            {filteredPlaces.map((place, idx) => {
              const est = estimateTravelBetween(originPlace, place);
              const photo = place.photos[0];
              const mapsHref =
                place.googleMapsUrl ||
                googleMapsUrl(place.lat, place.lng, place.name);
              const hoursInfo = getPlaceHoursInfo(place);
              return (
                <div
                  key={place.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectPlace(place.id, true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSelectPlace(place.id, true);
                  }}
                  className="p-3.5 active:bg-[#F7F6F2]"
                >
                  <div className="flex gap-3">
                    <div
                      className={`relative h-[74px] w-[74px] shrink-0 overflow-hidden rounded-lg bg-gradient-to-br ${photo.fallbackGradient}`}
                    >
                      <img
                        src={photo.url}
                        alt={place.name}
                        loading="lazy"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.fb === '1') {
                            img.style.display = 'none';
                            return;
                          }
                          img.dataset.fb = '1';
                          img.src = photo.fallbackUrl;
                        }}
                        className="h-full w-full object-cover"
                      />
                      <span className="font-mono-num absolute left-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded bg-black/75 px-1 text-[10px] font-semibold text-white">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-[#111315]">
                        {place.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#5C616A]">
                        <span className="font-medium text-[#0D6E82]">
                          {place.category}
                        </span>{' '}
                        · {place.area} ·{' '}
                        {est.isSamePoint ? 'Start' : est.distanceText}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#5C616A]">
                        {place.tagline}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-1 text-[10.5px] text-[#4A4A4A]">
                        <Clock className="h-3 w-3 shrink-0 text-[#76736C]" />
                        <span className="font-mono-num font-medium text-[#000000]">
                          {hoursInfo.compactRange}
                        </span>
                        <span
                          className={`rounded px-1 py-0.2 text-[9.5px] font-semibold ${
                            hoursInfo.live.state === 'open' ||
                            hoursInfo.live.state === 'open24'
                              ? 'bg-[#157F53]/12 text-[#157F53]'
                              : hoursInfo.live.state === 'closed'
                              ? 'bg-[#FF9398]/30 text-[#000000]'
                              : 'bg-[#ECD06F]/45 text-[#000000]'
                          }`}
                        >
                          {hoursInfo.live.label}
                        </span>
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <AddToTripControl
                          placeId={place.id}
                          assignedDays={getPlaceAssignedDays(
                            customPlan,
                            place.id
                          )}
                          onTogglePlaceInDay={onTogglePlaceInDay}
                          compact
                        />
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-md bg-[#F2F0EB] px-2 py-1 text-[10.5px] font-medium text-[#111315]"
                        >
                          <Camera className="h-3 w-3" />
                          Latest Photos
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MOBILE SLIDE-UP BOTTOM SHEET */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-md lg:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="animate-panel max-h-[86vh] w-full overflow-y-auto rounded-t-2xl border-t border-black/10 bg-white/88 p-5 pb-10 shadow-2xl backdrop-blur-2xl coastal-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-black/15" />
            <PlaceDetailCard
              place={selectedPlace}
              routeEstimate={activeRouteEstimate}
              originName={originPlace.name}
              isOrigin={originPlace.id === selectedPlace.id}
              onSetAsOrigin={(id) => setOriginPlaceId(id)}
              onClose={() => setMobileSheetOpen(false)}
              onShowOnMap={() => {
                onChangeMobileView('map');
                setMobileSheetOpen(false);
                setFitTrigger((n) => n + 1);
              }}
              compactPhoto
              assignedDays={getPlaceAssignedDays(customPlan, selectedPlace.id)}
              onTogglePlaceInDay={onTogglePlaceInDay}
            />
          </div>
        </div>
      )}
    </div>
  );
};
