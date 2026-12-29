import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Footprints,
  List,
  Map as MapIcon,
  PencilRuler,
  RotateCcw,
  Ship,
  Sparkles,
} from 'lucide-react';
import { ITINERARY_DAYS } from '../data/itinerary';
import { PLACES_BY_ID } from '../data/places';
import { CustomPlan, ItineraryStop } from '../types';
import { countCustomStops } from '../utils/customPlan';
import { CustomItineraryBuilder } from './CustomItineraryBuilder';
import { LeafletMap, MapStopMarker, RouteLineSpec } from './LeafletMap';
import { PlaceDetailCard } from './PlaceDetailCard';

export type ItineraryMode = 'recommended' | 'custom';

interface ItineraryViewProps {
  mode: ItineraryMode;
  onChangeMode: (mode: ItineraryMode) => void;
  customPlan: CustomPlan;
  onChangeCustomPlan: (next: CustomPlan) => void;
  isViewingShared: boolean;
  onSaveSharedToDevice: () => void;
  onDismissShared: () => void;
  travelers: number;
}

const STORAGE_KEY = 'bantayan2027_visited_stops';

const MODE_ICON = {
  walk: Footprints,
  trike: Car,
  boat: Ship,
  ferry: Ship,
};

export const ItineraryView: React.FC<ItineraryViewProps> = ({
  mode,
  onChangeMode,
  customPlan,
  onChangeCustomPlan,
  isViewingShared,
  onSaveSharedToDevice,
  onDismissShared,
  travelers,
}) => {
  const [activeDayNum, setActiveDayNum] = useState<1 | 2 | 3>(1);
  const [selectedStopId, setSelectedStopId] = useState<string>(
    ITINERARY_DAYS[0].stops[0].id
  );
  const [visited, setVisited] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [fitTrigger, setFitTrigger] = useState<string>('day-1-0');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(visited));
    } catch {
      // Ignore storage quota errors
    }
  }, [visited]);

  const currentDay =
    ITINERARY_DAYS.find((d) => d.day === activeDayNum) ?? ITINERARY_DAYS[0];

  const activeStop: ItineraryStop =
    currentDay.stops.find((s) => s.id === selectedStopId) ??
    currentDay.stops[0];
  const activePlace = PLACES_BY_ID[activeStop.placeId];

  const handleChangeDay = (day: 1 | 2 | 3) => {
    setActiveDayNum(day);
    const plan = ITINERARY_DAYS.find((d) => d.day === day)!;
    setSelectedStopId(plan.stops[0].id);
    setFitTrigger(`day-${day}-${Date.now()}`);
  };

  const toggleVisited = (stopId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setVisited((prev) => ({ ...prev, [stopId]: !prev[stopId] }));
  };

  const mapMarkers: MapStopMarker[] = useMemo(() => {
    return currentDay.stops.map((stop) => ({
      place: PLACES_BY_ID[stop.placeId],
      badgeText: String(stop.order),
      visited: Boolean(visited[stop.id]),
      subtitle: `${stop.timeRange}`,
    }));
  }, [currentDay, visited]);

  const routeLines: RouteLineSpec[] = useMemo(() => {
    const lines: RouteLineSpec[] = [];
    for (let i = 0; i < currentDay.stops.length - 1; i++) {
      const fromStop = currentDay.stops[i];
      const toStop = currentDay.stops[i + 1];
      const p1 = PLACES_BY_ID[fromStop.placeId];
      const p2 = PLACES_BY_ID[toStop.placeId];
      const isSea = p1.id === 'virgin-island' || p2.id === 'virgin-island';
      lines.push({
        points: [
          [p1.lat, p1.lng],
          [p2.lat, p2.lng],
        ],
        dashed: isSea,
        color: isSea ? '#0284c7' : currentDay.themeColor,
        label: toStop.legFromPrev
          ? `${toStop.legFromPrev.distanceText} • ${toStop.legFromPrev.durationText}`
          : undefined,
      });
    }
    return lines;
  }, [currentDay]);

  const totalStops = ITINERARY_DAYS.reduce((acc, d) => acc + d.stops.length, 0);
  const visitedCount = Object.values(visited).filter(Boolean).length;
  const customStopCount = countCustomStops(customPlan);

  return (
    <div className="space-y-4">
      {/* Mode Switcher: Recommended Plan vs. Custom Itinerary */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:inline-flex">
          <button
            type="button"
            onClick={() => onChangeMode('recommended')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
              mode === 'recommended'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Recommended Plan
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('custom')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
              mode === 'custom'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PencilRuler className="h-3.5 w-3.5" />
            Custom Itinerary
            {customStopCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  mode === 'custom'
                    ? 'bg-white/20 text-white'
                    : 'bg-sky-100 text-sky-800'
                }`}
              >
                {customStopCount}
              </span>
            )}
          </button>
        </div>

        <p className="px-1 text-xs text-slate-500">
          {mode === 'recommended'
            ? 'Curated 3-day Santa Fe & Bantayan Center route — or switch to Custom Itinerary to build & share your own.'
            : 'Auto-saved to your device. Share with one link or copy a Messenger summary anytime.'}
        </p>
      </div>

      {mode === 'custom' ? (
        <CustomItineraryBuilder
          plan={customPlan}
          onChangePlan={onChangeCustomPlan}
          isViewingShared={isViewingShared}
          onSaveSharedToDevice={onSaveSharedToDevice}
          onDismissShared={onDismissShared}
          travelers={travelers}
        />
      ) : (
        <>
          {/* Day Sub-tabs & Progress Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
          {ITINERARY_DAYS.map((dayPlan) => {
            const active = dayPlan.day === activeDayNum;
            const dayDone = dayPlan.stops.filter((s) => visited[s.id]).length;
            return (
              <button
                key={dayPlan.day}
                type="button"
                onClick={() => handleChangeDay(dayPlan.day)}
                className={`flex flex-col items-start rounded-xl px-3.5 py-2 text-left transition sm:min-w-[160px] ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-bold">{dayPlan.shortLabel}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-600'
                    }`}
                  >
                    {dayDone}/{dayPlan.stops.length}
                  </span>
                </div>
                <span
                  className={`mt-0.5 line-clamp-1 text-[11px] ${
                    active ? 'text-sky-100' : 'text-slate-500'
                  }`}
                >
                  {dayPlan.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-sky-50/80 px-3 py-1.5 text-xs font-medium text-sky-900 ring-1 ring-sky-200/60">
            <CheckCircle2 className="h-4 w-4 text-sky-700" />
            <span>
              <strong>{visitedCount}</strong> / {totalStops} stops visited
            </span>
          </div>

          {/* Mobile List / Map Toggle */}
          <div className="flex rounded-xl bg-slate-100 p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mobileView === 'list'
                  ? 'bg-white text-sky-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Plan
            </button>
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mobileView === 'map'
                  ? 'bg-white text-sky-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {/* Split-View Body */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* LEFT: Timeline & Stops */}
        <div
          className={`space-y-3 lg:col-span-5 lg:block lg:max-h-[calc(100vh-225px)] lg:overflow-y-auto lg:pr-1.5 coastal-scroll ${
            mobileView === 'list' ? 'block' : 'hidden'
          }`}
        >
          {/* Day Heading */}
          <div className="px-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              {currentDay.dateLabel}
            </p>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {currentDay.subtitle}
            </h2>
          </div>

          {/* Day 1 Morning Transit Card */}
          {currentDay.transitBanner && (
            <div className="rounded-2xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/60 p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
                    <Bus className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {currentDay.transitBanner.title}
                    </h3>
                    <p className="text-xs font-medium text-amber-800">
                      {currentDay.transitBanner.time}
                    </p>
                  </div>
                </div>
              </div>
              <ol className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-700">
                {currentDay.transitBanner.steps.map((step, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-200/80 text-[10px] font-bold text-amber-950">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {currentDay.transitBanner.alert && (
                <div className="mt-3 flex items-start gap-2 rounded-xl bg-white/80 px-3 py-2 text-[11px] font-medium text-amber-950 ring-1 ring-amber-300/60">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>{currentDay.transitBanner.alert}</span>
                </div>
              )}
            </div>
          )}

          {/* Numbered Stops */}
          <div className="space-y-2.5">
            {currentDay.stops.map((stop) => {
              const isSelected = stop.id === activeStop.id;
              const isDone = Boolean(visited[stop.id]);
              const place = PLACES_BY_ID[stop.placeId];
              const LegIcon = stop.legFromPrev
                ? MODE_ICON[stop.legFromPrev.mode]
                : Footprints;

              return (
                <div key={stop.id} className="space-y-2">
                  {/* Leg-by-leg distance/duration connector badge */}
                  {stop.legFromPrev && (
                    <div className="ml-5 flex items-center gap-2 border-l-2 border-dashed border-sky-300/80 py-0.5 pl-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200/70">
                        <LegIcon className="h-3 w-3" />
                        {stop.legFromPrev.distanceText} •{' '}
                        {stop.legFromPrev.durationText}
                      </span>
                      {stop.legFromPrev.note && (
                        <span className="hidden text-[11px] text-slate-400 sm:inline">
                          {stop.legFromPrev.note}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Stop Card */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedStopId(stop.id);
                      setMobileSheetOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedStopId(stop.id);
                        setMobileSheetOpen(true);
                      }
                    }}
                    className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                      isSelected
                        ? 'border-sky-500 bg-white shadow-md ring-2 ring-sky-600/15'
                        : 'border-slate-200/85 bg-white/90 hover:border-sky-300 hover:bg-white'
                    } ${isDone ? 'opacity-90' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${
                            isDone ? 'bg-emerald-600' : 'bg-sky-600'
                          }`}
                        >
                          {isDone ? <Check className="h-4 w-4" /> : stop.order}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700">
                              <Clock className="h-3 w-3" />
                              {stop.timeRange}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {place.feeShort}
                            </span>
                          </div>
                          <h3
                            className={`mt-0.5 font-display text-base font-semibold ${
                              isDone
                                ? 'text-slate-500 line-through'
                                : 'text-slate-900'
                            }`}
                          >
                            {stop.title}
                          </h3>
                        </div>
                      </div>

                      {/* Visited Checkbox */}
                      <button
                        type="button"
                        onClick={(e) => toggleVisited(stop.id, e)}
                        aria-label={
                          isDone ? 'Mark stop as not visited' : 'Mark stop as visited'
                        }
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                          isDone
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-300 hover:text-sky-800'
                        }`}
                      >
                        <span
                          className={`flex h-3.5 w-3.5 items-center justify-center rounded border ${
                            isDone
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-400 bg-white'
                          }`}
                        >
                          {isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        {isDone ? 'Visited' : 'Check'}
                      </button>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                      {stop.activity}
                    </p>

                    <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-amber-50/70 px-3 py-2 text-[11px] text-amber-950">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <span>{stop.tip}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Day 3 Departure Card */}
          {currentDay.departureNote && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/75 p-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-700 text-white">
                  <Ship className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {currentDay.departureNote.title}
                  </h3>
                  <p className="text-xs font-semibold text-sky-800">
                    {currentDay.departureNote.time}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                {currentDay.departureNote.detail}
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: Day Route Map + Selected Stop Detail */}
        <div
          className={`lg:col-span-7 lg:sticky lg:top-20 ${
            mobileView === 'map' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
            <div
              className={`relative w-full ${
                mobileView === 'map' ? 'h-[66vh] lg:h-[340px]' : 'h-[340px]'
              }`}
            >
              <LeafletMap
                markers={mapMarkers}
                activePlaceId={activeStop.placeId}
                routes={routeLines}
                onSelectPlace={(placeId) => {
                  const found = currentDay.stops.find(
                    (s) => s.placeId === placeId
                  );
                  if (found) {
                    setSelectedStopId(found.id);
                    setMobileSheetOpen(true);
                  }
                }}
                fitAllTrigger={fitTrigger}
              />

              {/* Floating Day Route Summary */}
              <div className="pointer-events-none absolute left-3 top-3 z-[400] max-w-[78%] rounded-xl border border-white/80 bg-white/95 px-3 py-2 shadow-md backdrop-blur-sm">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
                  {currentDay.shortLabel} Route • {currentDay.stops.length} Stops
                </p>
                <p className="truncate text-xs font-bold text-slate-900">
                  Stop #{activeStop.order}: {activeStop.title} ({activeStop.timeRange})
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setFitTrigger(`day-${activeDayNum}-${Date.now()}`)
                }
                className="absolute bottom-3 right-3 z-[400] inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-md ring-1 ring-slate-200 transition hover:bg-white"
              >
                <RotateCcw className="h-3.5 w-3.5 text-sky-700" />
                Fit Day {activeDayNum}
              </button>

              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="absolute bottom-3 left-3 z-[400] flex items-center gap-2 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg lg:hidden"
              >
                Stop #{activeStop.order}: {activeStop.title}
              </button>
            </div>

            {/* Desktop Detail Panel */}
            <div className="hidden max-h-[430px] overflow-y-auto border-t border-slate-200/80 p-5 lg:block coastal-scroll">
              <PlaceDetailCard
                place={activePlace}
                extraHeaderBadge={
                  <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Day {activeDayNum} • Stop #{activeStop.order} ({activeStop.timeRange})
                  </span>
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE BOTTOM SHEET */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="max-h-[86vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl coastal-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-300" />
            <PlaceDetailCard
              place={activePlace}
              extraHeaderBadge={
                <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Day {activeDayNum} • Stop #{activeStop.order}
                </span>
              }
              onClose={() => setMobileSheetOpen(false)}
              onShowOnMap={() => {
                setMobileView('map');
                setMobileSheetOpen(false);
              }}
              compactPhoto
            />
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
