import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  Compass,
  Footprints,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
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
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [desktopDrawerOpen, setDesktopDrawerOpen] = useState<boolean>(true);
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
  const selectedPlace =
    PLACES_BY_ID[selectedPlaceId] ?? filteredPlaces[0] ?? PLACES[0];

  const activeRouteEstimate = useMemo(
    () => estimateTravelBetween(originPlace, selectedPlace),
    [originPlace, selectedPlace]
  );

  // Ensure origin pin is visible on map even if filtered out by category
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
        color: activeRouteEstimate.mode === 'boat' ? '#0284c7' : '#0d6e7a',
        label: `${activeRouteEstimate.distanceText} • ${activeRouteEstimate.durationText}`,
      },
    ];
  }, [originPlace, selectedPlace, activeRouteEstimate]);

  const handleSelectPlace = (id: string, openSheet = true) => {
    setSelectedPlaceId(id);
    setDesktopDrawerOpen(true);
    if (openSheet) {
      setMobileSheetOpen(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Controls Bar: Category Pills + Search + Origin Selector + Mobile Toggle */}
      <div className="space-y-3 rounded-2xl border border-stone-200/80 bg-white/95 p-3.5 shadow-xs backdrop-blur-sm">
        {/* Category filter pills */}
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
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#0d6e7a] text-white shadow-xs'
                    : 'bg-stone-100 text-slate-600 hover:bg-stone-200/80 hover:text-slate-900'
                }`}
              >
                {cat}
                <span
                  className={`ml-1.5 text-[11px] ${
                    active ? 'text-teal-100' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Starting Pin + Mobile List/Map Toggle */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {/* Quick Search */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 37 spots (e.g., ruins, Thai, burrito, pool)..."
              aria-label="Search Santa Fe and Bantayan places"
              className="w-full rounded-xl border border-stone-200 bg-[#faf7f2] py-1.5 pl-8 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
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

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-[#faf7f2] px-3 py-1.5 text-xs text-slate-600">
              <Navigation className="h-3.5 w-3.5 shrink-0 text-amber-700" />
              <span className="font-medium text-slate-500">From:</span>
              <select
                value={originPlaceId}
                onChange={(e) => setOriginPlaceId(e.target.value)}
                className="max-w-[180px] truncate bg-transparent font-semibold text-slate-800 outline-none"
                aria-label="Starting pin for distance calculation"
              >
                {PLACES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id === 'kota-beach'
                      ? 'Kota Beach (Santa Fe Proper)'
                      : p.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Mobile List / Map Toggle */}
            <div className="flex rounded-xl bg-stone-100 p-1 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mobileView === 'list'
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setMobileView('map')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mobileView === 'map'
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split-View Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: Scrollable Places List */}
        <div
          className={`space-y-2.5 lg:col-span-5 lg:block lg:max-h-[calc(100vh-240px)] lg:overflow-y-auto lg:pr-1.5 coastal-scroll ${
            mobileView === 'list' ? 'block' : 'hidden'
          }`}
        >
          <div className="flex items-center justify-between px-1 text-xs text-slate-500">
            <span>
              Showing{' '}
              <strong className="text-slate-800">{filteredPlaces.length}</strong>{' '}
              verified spots (Santa Fe & Bantayan Center)
            </span>
            <span className="hidden font-medium text-teal-700 sm:inline">
              Tap any card to locate
            </span>
          </div>

          {filteredPlaces.length === 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-xs text-slate-500">
              No places match “{searchQuery}”.{' '}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategory('All');
                }}
                className="font-semibold text-teal-700 underline"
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

            return (
              <div
                key={place.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectPlace(place.id, true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectPlace(place.id, true);
                  }
                }}
                className={`group w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                  isSelected
                    ? 'border-[#0d6e7a] bg-white shadow-md ring-2 ring-teal-600/15'
                    : 'border-stone-200/80 bg-white/90 hover:border-teal-300 hover:bg-white hover:shadow-sm'
                }`}
              >
                <div className="flex gap-3.5">
                  {/* Thumbnail with automatic ./images/<slug>.jpg -> category fallback */}
                  <div
                    className={`relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${primaryPhoto.fallbackGradient}`}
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
                        isOrigin ? 'bg-amber-600' : 'bg-[#0d6e7a]'
                      }`}
                    >
                      {isOrigin ? '★' : idx + 1}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-semibold leading-snug text-slate-900 group-hover:text-[#0d6e7a]">
                        {place.name}
                      </h3>
                      <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {place.feeShort}
                      </span>
                    </div>

                    {/* Rating + Category + Area */}
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                      {place.rating && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-800">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {place.rating.toFixed(1)}
                          {place.reviewCount && (
                            <span className="font-normal text-slate-400">
                              ({place.reviewCount})
                            </span>
                          )}
                        </span>
                      )}
                      <span className="font-medium text-teal-700">
                        {place.category}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500">{place.area}</span>
                    </div>

                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {place.tagline}
                    </p>

                    {place.warningBadge && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800 ring-1 ring-rose-200/80">
                        <AlertTriangle className="h-3 w-3 shrink-0 text-rose-600" />
                        <span className="line-clamp-1">
                          {place.warningBadge}
                        </span>
                      </div>
                    )}

                    {/* Bottom row: Distance + Add to Trip + Latest Photos (Google Maps) */}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-800">
                        <ModeIcon className="h-3 w-3" />
                        {est.isSamePoint
                          ? 'Starting pin'
                          : `${est.distanceText} (${est.durationText})`}
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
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
                          className="inline-flex items-center gap-1 rounded-lg bg-[#faf7f2] px-2 py-1 text-[10px] font-semibold text-teal-800 ring-1 ring-stone-200 transition hover:bg-teal-50 hover:ring-teal-300"
                        >
                          <Camera className="h-3 w-3" />
                          Latest Photos (Google Maps)
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* RIGHT COLUMN: Interactive Map + Desktop Place Detail Drawer */}
        <div
          className={`lg:col-span-7 lg:sticky lg:top-20 ${
            mobileView === 'map' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm">
            {/* Map Canvas */}
            <div
              className={`relative w-full transition-all duration-300 ${
                mobileView === 'map'
                  ? 'h-[66vh] lg:h-[340px]'
                  : desktopDrawerOpen
                  ? 'h-[340px]'
                  : 'h-[600px]'
              }`}
            >
              <LeafletMap
                markers={mapMarkers}
                activePlaceId={selectedPlace.id}
                originPlaceId={originPlace.id}
                routes={routes}
                onSelectPlace={(id) => handleSelectPlace(id, true)}
                fitAllTrigger={fitTrigger}
              />

              {/* Top-left floating route pill */}
              <div className="pointer-events-none absolute left-3 top-3 z-[400] max-w-[78%] rounded-xl border border-white/80 bg-white/95 px-3 py-2 shadow-md backdrop-blur-sm">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-700">
                  {activeRouteEstimate.isSamePoint
                    ? 'Active Pin'
                    : `Route from ${originPlace.name}`}
                </p>
                <p className="truncate text-xs font-bold text-slate-900">
                  {selectedPlace.name}
                  {!activeRouteEstimate.isSamePoint && (
                    <span className="ml-1.5 font-semibold text-teal-700">
                      • {activeRouteEstimate.distanceText} (
                      {activeRouteEstimate.durationText})
                    </span>
                  )}
                </p>
              </div>

              {/* Bottom-right Fit All button */}
              <button
                type="button"
                onClick={() => setFitTrigger((n) => n + 1)}
                className="absolute bottom-3 right-3 z-[400] inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-md ring-1 ring-stone-200 transition hover:bg-white"
              >
                <RotateCcw className="h-3.5 w-3.5 text-teal-700" />
                Fit Island
              </button>

              {/* Mobile floating tap-to-open sheet bar when on Map view */}
              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="absolute bottom-3 left-3 z-[400] flex items-center gap-2 rounded-xl bg-[#0d6e7a] px-3.5 py-2 text-xs font-semibold text-white shadow-lg lg:hidden"
              >
                <Compass className="h-3.5 w-3.5" />
                Details: {selectedPlace.name}
              </button>
            </div>

            {/* Desktop Collapsible Detail Drawer below map */}
            <div className="hidden border-t border-stone-200/80 bg-white lg:block">
              <button
                type="button"
                onClick={() => setDesktopDrawerOpen((o) => !o)}
                className="flex w-full items-center justify-between bg-[#faf7f2] px-5 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-stone-100"
              >
                <span className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" />
                  Spot Details, Photos & Tips — {selectedPlace.name}
                </span>
                {desktopDrawerOpen ? (
                  <span className="inline-flex items-center gap-1 text-teal-700">
                    Expand Map <ChevronDown className="h-4 w-4" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-teal-700">
                    Show Details <ChevronUp className="h-4 w-4" />
                  </span>
                )}
              </button>

              {desktopDrawerOpen && (
                <div className="max-h-[430px] overflow-y-auto p-5 coastal-scroll">
                  <PlaceDetailCard
                    place={selectedPlace}
                    routeEstimate={activeRouteEstimate}
                    originName={originPlace.name}
                    isOrigin={originPlace.id === selectedPlace.id}
                    onSetAsOrigin={(id) => setOriginPlaceId(id)}
                    assignedDays={getPlaceAssignedDays(
                      customPlan,
                      selectedPlace.id
                    )}
                    onTogglePlaceInDay={onTogglePlaceInDay}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE SLIDE-UP BOTTOM SHEET */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="max-h-[86vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl coastal-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-stone-300" />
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
