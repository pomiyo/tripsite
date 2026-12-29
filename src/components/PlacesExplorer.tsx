import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Car,
  ChevronRight,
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
import { PLACE_CATEGORIES, PLACES, PLACES_BY_ID } from '../data/places';
import { CategoryFilter, CustomPlan, TripDay } from '../types';
import { getPlaceAssignedDays } from '../utils/customPlan';
import { estimateTravelBetween, googleMapsUrl } from '../utils/geo';
import { AddToTripControl } from './AddToTripControl';
import { LeafletMap, MapStopMarker, RouteLineSpec } from './LeafletMap';
import { PlaceDetailCard } from './PlaceDetailCard';

interface PlacesExplorerProps {
  customPlan: CustomPlan;
  onTogglePlaceInDay: (placeId: string, day: TripDay) => void;
}

const MODE_ICON = {
  walk: Footprints,
  trike: Car,
  boat: Ship,
};

export const PlacesExplorer: React.FC<PlacesExplorerProps> = ({
  customPlan,
  onTogglePlaceInDay,
}) => {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('kota-beach');
  const [originPlaceId, setOriginPlaceId] = useState<string>('kota-beach');
  const [desktopLeftOpen, setDesktopLeftOpen] = useState<boolean>(true);
  const [desktopDetailOpen, setDesktopDetailOpen] = useState<boolean>(true);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [fitTrigger, setFitTrigger] = useState<number>(0);

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PLACES.filter((p) => {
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
  }, [category, searchQuery]);

  const originPlace = PLACES_BY_ID[originPlaceId] ?? PLACES[0];

  // Auto-sync selectedPlaceId when category/search filters out the previously selected spot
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
          : `${estimateTravelBetween(originPlace, place).distanceText} • ${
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
        color: activeRouteEstimate.mode === 'boat' ? '#06b6d4' : '#0284c7',
        label: `${activeRouteEstimate.distanceText} • ${activeRouteEstimate.durationText}`,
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

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* FULL-SCREEN EDGE-TO-EDGE INTERACTIVE MAP CANVAS */}
      <div className="absolute inset-0 z-0">
        <LeafletMap
          markers={mapMarkers}
          activePlaceId={selectedPlace.id}
          originPlaceId={originPlace.id}
          routes={routes}
          onSelectPlace={(id) => handleSelectPlace(id, false)}
          fitAllTrigger={fitTrigger}
          overlayPadding={{
            left: desktopLeftOpen ? 440 : 48,
            right: desktopDetailOpen ? 420 : 48,
            top: 90,
            bottom: 110,
          }}
        />
      </div>

      {/* DESKTOP: COLLAPSED LEFT PANEL RE-OPEN BUTTON */}
      {!desktopLeftOpen && (
        <button
          type="button"
          onClick={() => setDesktopLeftOpen(true)}
          className="glass-dark absolute left-4 top-[72px] z-20 hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white transition hover:scale-[1.02] lg:inline-flex"
        >
          <PanelLeftOpen className="h-4 w-4 text-cyan-300" />
          Browse {filteredPlaces.length} Spots
        </button>
      )}

      {/* DESKTOP: LEFT FLOATING GLASS EXPLORER DRAWER */}
      {desktopLeftOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] left-4 top-[70px] z-20 hidden w-[395px] flex-col overflow-hidden rounded-3xl lg:flex xl:w-[420px]">
          {/* Drawer Header: Search + Collapse + Origin */}
          <div className="space-y-2.5 border-b border-slate-200/70 bg-white/55 p-3.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 37 Santa Fe & Bantayan spots..."
                  aria-label="Search Santa Fe and Bantayan places"
                  className="w-full rounded-2xl border border-slate-200/90 bg-white py-2 pl-8.5 pr-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDesktopLeftOpen(false)}
                title="Hide list for full-screen map"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 coastal-scroll">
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
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-slate-950 text-white shadow-xs'
                        : 'bg-slate-100/90 text-slate-600 hover:bg-slate-200/80 hover:text-slate-950'
                    }`}
                  >
                    {cat}
                    <span
                      className={`ml-1 text-[10px] ${
                        active ? 'text-cyan-300' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Origin Pin Selector + Fit Island */}
            <div className="flex items-center justify-between gap-2">
              <label className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-[11px] text-slate-500">
                <Navigation className="h-3 w-3 shrink-0 text-indigo-600" />
                <span className="shrink-0 font-medium">From:</span>
                <select
                  value={originPlaceId}
                  onChange={(e) => setOriginPlaceId(e.target.value)}
                  className="min-w-0 flex-1 truncate bg-transparent font-bold text-slate-800 outline-none"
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
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <RotateCcw className="h-3 w-3 text-sky-600" />
                Fit All
              </button>
            </div>
          </div>

          {/* Scrollable Place Cards */}
          <div className="flex-1 space-y-2 overflow-y-auto p-3 coastal-scroll">
            {filteredPlaces.length === 0 && (
              <div className="rounded-2xl bg-white/80 p-6 text-center text-xs text-slate-500">
                No places match “{searchQuery}”.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategory('All');
                  }}
                  className="font-semibold text-sky-600 underline"
                >
                  Reset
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
                  className={`group cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-sky-500 bg-white shadow-md shadow-sky-900/10 ring-2 ring-sky-500/20'
                      : 'border-slate-200/75 bg-white/80 hover:border-sky-300 hover:bg-white'
                  }`}
                >
                  <div className="flex gap-3">
                    <div
                      className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${primaryPhoto.fallbackGradient}`}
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
                        className={`absolute left-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white shadow ${
                          isOrigin ? 'bg-indigo-600' : 'bg-slate-950/85'
                        }`}
                      >
                        {isOrigin ? '★' : idx + 1}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="truncate font-display text-sm font-bold text-slate-900 group-hover:text-sky-600">
                          {place.name}
                        </h3>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {place.feeShort}
                        </span>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px]">
                        {place.rating && (
                          <span className="inline-flex items-center gap-0.5 font-bold text-amber-700">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {place.rating.toFixed(1)}
                          </span>
                        )}
                        <span className="font-semibold text-sky-700">
                          {place.category}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="truncate text-slate-500">
                          {place.area}
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-1 text-[11px] text-slate-600">
                        {place.tagline}
                      </p>

                      {place.warningBadge && (
                        <div className="mt-1 inline-flex max-w-full items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                          <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{place.warningBadge}</span>
                        </div>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-800">
                          <ModeIcon className="h-3 w-3" />
                          {est.isSamePoint
                            ? 'Start pin'
                            : `${est.distanceText} (${est.durationText})`}
                        </span>

                        <div className="flex items-center gap-1">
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
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-1.5 py-1 text-[10px] font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-sky-700"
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

      {/* DESKTOP: RIGHT FLOATING SPOTLIGHT DETAIL PANEL */}
      {desktopDetailOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] right-4 top-[122px] z-20 hidden w-[385px] overflow-y-auto rounded-3xl p-4 lg:block xl:w-[410px] coastal-scroll">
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

      {/* MOBILE: FLOATING TOP SEARCH + CATEGORY BAR + MAP/LIST PILL */}
      <div className="pointer-events-none absolute inset-x-3 top-[66px] z-20 space-y-2 lg:hidden">
        <div className="glass-panel pointer-events-auto flex items-center gap-2 rounded-2xl p-1.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 37 spots..."
              className="w-full rounded-xl bg-transparent py-1.5 pl-8 pr-6 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileView((v) => (v === 'map' ? 'list' : 'map'))}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-bold text-white"
          >
            {mobileView === 'map' ? (
              <>
                <List className="h-3.5 w-3.5 text-cyan-300" />
                List ({filteredPlaces.length})
              </>
            ) : (
              <>
                <MapIcon className="h-3.5 w-3.5 text-cyan-300" />
                Map
              </>
            )}
          </button>
        </div>

        {/* Floating Horizontal Category Pills */}
        <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5 coastal-scroll">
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
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold shadow-sm transition ${
                  active
                    ? 'bg-slate-950 text-cyan-300 ring-1 ring-cyan-400/50'
                    : 'bg-white/90 text-slate-700 backdrop-blur-md'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* MOBILE: FLOATING FIT ALL BUTTON (opposite Map Style Switcher) */}
      {mobileView === 'map' && (
        <button
          type="button"
          onClick={() => setFitTrigger((n) => n + 1)}
          className="glass-dark absolute bottom-[174px] left-3 z-20 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-bold text-white lg:hidden"
        >
          <RotateCcw className="h-3 w-3 text-cyan-300" />
          Fit All
        </button>
      )}

      {/* MOBILE: MAP VIEW FLOATING "PEEK & SNAP" SPOTLIGHT CARD */}
      {mobileView === 'map' && (
        <div className="pointer-events-none absolute inset-x-3 bottom-[78px] z-20 lg:hidden">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setMobileSheetOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setMobileSheetOpen(true);
            }}
            className="glass-panel pointer-events-auto flex items-center gap-3 rounded-3xl p-3 active:scale-[0.99] transition"
          >
            <div
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${selectedPhoto.fallbackGradient}`}
            >
              <img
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
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-sky-700">
                <span>{selectedPlace.category}</span>
                <span>•</span>
                <span>
                  {activeRouteEstimate.isSamePoint
                    ? 'Base Pin'
                    : `${activeRouteEstimate.distanceText}`}
                </span>
                {selectedPlace.rating && (
                  <>
                    <span>•</span>
                    <span className="text-amber-700">
                      {selectedPlace.rating.toFixed(1)}★
                    </span>
                  </>
                )}
              </div>
              <h3 className="truncate font-display text-sm font-bold text-slate-900">
                {selectedPlace.name}
              </h3>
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
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700"
                >
                  <Camera className="h-3 w-3" />
                  Latest Photos
                </a>
              </div>
            </div>

            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-950 text-cyan-300">
              <ChevronRight className="h-4 w-4" />
            </div>
          </div>
        </div>
      )}

      {/* MOBILE: FULL-SCREEN LIST OVERLAY SHEET */}
      {mobileView === 'list' && (
        <div className="absolute inset-0 z-10 overflow-y-auto bg-[#eef3f9]/95 px-3 pb-28 pt-[152px] backdrop-blur-md lg:hidden coastal-scroll">
          <div className="space-y-2.5">
            {filteredPlaces.map((place, idx) => {
              const est = estimateTravelBetween(originPlace, place);
              const photo = place.photos[0];
              const mapsHref =
                place.googleMapsUrl ||
                googleMapsUrl(place.lat, place.lng, place.name);
              return (
                <div
                  key={place.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectPlace(place.id, true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSelectPlace(place.id, true);
                  }}
                  className="bento-card rounded-2xl p-3"
                >
                  <div className="flex gap-3">
                    <div
                      className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${photo.fallbackGradient}`}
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
                      <span className="absolute left-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950/85 px-1 text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {place.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-semibold text-sky-700">
                        {place.category} • {place.area} •{' '}
                        {est.isSamePoint ? 'Start' : est.distanceText}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                        {place.tagline}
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
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700"
                        >
                          <Camera className="h-3 w-3" />
                          Latest Photos (Google Maps)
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
          className="fixed inset-0 z-50 flex items-end bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="animate-panel max-h-[86vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-10 shadow-2xl coastal-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-300" />
            <PlaceDetailCard
              place={selectedPlace}
              routeEstimate={activeRouteEstimate}
              originName={originPlace.name}
              isOrigin={originPlace.id === selectedPlace.id}
              onSetAsOrigin={(id) => setOriginPlaceId(id)}
              onClose={() => setMobileSheetOpen(false)}
              onShowOnMap={() => {
                setMobileView('map');
                setMobileSheetOpen(false);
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
