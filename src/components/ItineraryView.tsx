import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Footprints,
  List,
  Map as MapIcon,
  PanelLeftClose,
  PanelLeftOpen,
  PencilRuler,
  RotateCcw,
  Ship,
  Sparkles,
} from 'lucide-react';
import { ITINERARY_DAYS } from '../data/itinerary';
import { PLACES_BY_ID } from '../data/places';
import { CustomPlan, ItineraryStop, TripDay } from '../types';
import { countCustomStops } from '../utils/customPlan';
import { formatDayFull, formatDayShort, TripDates } from '../utils/dates';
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
  tripDates: TripDates;
  onChangeDayDate: (day: TripDay, iso: string) => void;
  onSetStartDate: (startIso: string) => void;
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
  tripDates,
  onChangeDayDate,
  onSetStartDate,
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
  const [desktopLeftOpen, setDesktopLeftOpen] = useState<boolean>(true);
  const [desktopDetailOpen, setDesktopDetailOpen] = useState<boolean>(true);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [fitTrigger, setFitTrigger] = useState<string>('day-1-0');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(visited));
    } catch {}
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
      subtitle: stop.timeRange,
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
        color: isSea ? '#06b6d4' : currentDay.themeColor,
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

  if (mode === 'custom') {
    return (
      <CustomItineraryBuilder
        plan={customPlan}
        onChangePlan={onChangeCustomPlan}
        isViewingShared={isViewingShared}
        onSaveSharedToDevice={onSaveSharedToDevice}
        onDismissShared={onDismissShared}
        travelers={travelers}
        tripDates={tripDates}
        onChangeDayDate={onChangeDayDate}
        onSetStartDate={onSetStartDate}
        onSwitchToRecommended={() => onChangeMode('recommended')}
      />
    );
  }

  const modeSwitcherBar = (
    <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-950/90 p-1 text-[11px] font-bold">
      <button
        type="button"
        onClick={() => onChangeMode('recommended')}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-3 py-1.5 text-slate-950 shadow-xs"
      >
        <Sparkles className="h-3.5 w-3.5" />
        Recommended
      </button>
      <button
        type="button"
        onClick={() => onChangeMode('custom')}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
      >
        <PencilRuler className="h-3.5 w-3.5" />
        Custom Plan
        {customStopCount > 0 && (
          <span className="rounded-full bg-cyan-400/20 px-1.5 py-0.5 text-[10px] text-cyan-300">
            {customStopCount}
          </span>
        )}
      </button>
    </div>
  );

  const dayTabsRow = (
    <div className="grid grid-cols-3 gap-1.5">
      {ITINERARY_DAYS.map((dayPlan) => {
        const active = dayPlan.day === activeDayNum;
        const dayDone = dayPlan.stops.filter((s) => visited[s.id]).length;
        return (
          <button
            key={dayPlan.day}
            type="button"
            onClick={() => handleChangeDay(dayPlan.day)}
            className={`rounded-xl px-2.5 py-2 text-left transition ${
              active
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-bold">Day {dayPlan.day}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-600'
                }`}
              >
                {dayDone}/{dayPlan.stops.length}
              </span>
            </div>
            <span
              className={`block truncate text-[10px] ${
                active ? 'text-sky-100' : 'text-slate-500'
              }`}
            >
              {formatDayShort(tripDates[dayPlan.day])}
            </span>
          </button>
        );
      })}
    </div>
  );

  const timelineContent = (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
            {formatDayFull(tripDates[currentDay.day])}
          </p>
          <h2 className="font-display text-lg font-bold text-slate-900">
            {currentDay.subtitle}
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={tripDates[currentDay.day]}
            onChange={(e) => onChangeDayDate(currentDay.day, e.target.value)}
            aria-label={`Customize Day ${currentDay.day} date`}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 focus:border-sky-500 focus:outline-none"
          />
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
            <CheckCircle2 className="h-3 w-3" />
            {visitedCount}/{totalStops}
          </span>
        </div>
      </div>

      {currentDay.transitBanner && (
        <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50 to-orange-50/50 p-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
              <Bus className="h-3.5 w-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                {currentDay.transitBanner.title}
              </h3>
              <p className="text-[11px] font-semibold text-amber-800">
                {currentDay.transitBanner.time}
              </p>
            </div>
          </div>
          <ol className="mt-2.5 space-y-1 text-[11px] leading-relaxed text-slate-700">
            {currentDay.transitBanner.steps.map((step, idx) => (
              <li key={idx} className="flex gap-1.5">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-200/80 text-[9px] font-bold text-amber-950">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {currentDay.transitBanner.alert && (
            <div className="mt-2 flex items-start gap-1.5 rounded-xl bg-white/85 px-2.5 py-1.5 text-[10px] font-medium text-amber-950 ring-1 ring-amber-200">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
              <span>{currentDay.transitBanner.alert}</span>
            </div>
          )}
        </div>
      )}

      {currentDay.stops.map((stop) => {
        const isSelected = stop.id === activeStop.id;
        const isDone = Boolean(visited[stop.id]);
        const place = PLACES_BY_ID[stop.placeId];
        const LegIcon = stop.legFromPrev
          ? MODE_ICON[stop.legFromPrev.mode]
          : Footprints;

        return (
          <div key={stop.id} className="space-y-1.5">
            {stop.legFromPrev && (
              <div className="ml-4 flex items-center gap-2 border-l-2 border-dashed border-sky-300/80 py-0.5 pl-3">
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-semibold text-sky-800 ring-1 ring-sky-200/70">
                  <LegIcon className="h-3 w-3" />
                  {stop.legFromPrev.distanceText} • {stop.legFromPrev.durationText}
                </span>
              </div>
            )}

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedStopId(stop.id);
                setDesktopDetailOpen(true);
                setMobileSheetOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedStopId(stop.id);
                  setDesktopDetailOpen(true);
                  setMobileSheetOpen(true);
                }
              }}
              className={`cursor-pointer rounded-2xl border p-3.5 transition-all ${
                isSelected
                  ? 'border-sky-500 bg-white shadow-md shadow-sky-900/10 ring-2 ring-sky-500/20'
                  : 'border-slate-200/80 bg-white/85 hover:border-sky-300 hover:bg-white'
              } ${isDone ? 'opacity-85' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      isDone ? 'bg-emerald-500' : 'bg-slate-950'
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : stop.order}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700">
                        <Clock className="h-3 w-3" />
                        {stop.timeRange}
                      </span>
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                        {place.feeShort}
                      </span>
                    </div>
                    <h3
                      className={`mt-0.5 font-display text-sm font-bold ${
                        isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {stop.title}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => toggleVisited(stop.id, e)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                    isDone
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-300'
                  }`}
                >
                  {isDone ? 'Done ✓' : 'Check'}
                </button>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {stop.activity}
              </p>

              <p className="mt-2 rounded-xl bg-sky-50/75 px-2.5 py-1.5 text-[10px] font-medium text-sky-950">
                💡 {stop.tip}
              </p>
            </div>
          </div>
        );
      })}

      {currentDay.departureNote && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
              <Ship className="h-3.5 w-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                {currentDay.departureNote.title}
              </h3>
              <p className="text-[11px] font-semibold text-sky-700">
                {currentDay.departureNote.time}
              </p>
            </div>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-700">
            {currentDay.departureNote.detail}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* FULL-SCREEN INTERACTIVE DAY ROUTE MAP */}
      <div className="absolute inset-0 z-0">
        <LeafletMap
          markers={mapMarkers}
          activePlaceId={activeStop.placeId}
          routes={routeLines}
          onSelectPlace={(placeId) => {
            const found = currentDay.stops.find((s) => s.placeId === placeId);
            if (found) {
              setSelectedStopId(found.id);
              setDesktopDetailOpen(true);
            }
          }}
          fitAllTrigger={fitTrigger}
          overlayPadding={{
            left: desktopLeftOpen ? 440 : 48,
            right: desktopDetailOpen ? 420 : 48,
            top: 90,
            bottom: 110,
          }}
        />
      </div>

      {/* DESKTOP COLLAPSED PANEL BUTTON */}
      {!desktopLeftOpen && (
        <button
          type="button"
          onClick={() => setDesktopLeftOpen(true)}
          className="glass-dark absolute left-4 top-[72px] z-20 hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white lg:inline-flex"
        >
          <PanelLeftOpen className="h-4 w-4 text-cyan-300" />
          Show Day {activeDayNum} Plan
        </button>
      )}

      {/* DESKTOP: LEFT FLOATING GLASS ITINERARY DRAWER */}
      {desktopLeftOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] left-4 top-[70px] z-20 hidden w-[405px] flex-col overflow-hidden rounded-3xl lg:flex xl:w-[430px]">
          <div className="space-y-2.5 border-b border-slate-200/70 bg-white/60 p-3.5">
            <div className="flex items-center gap-2">
              <div className="flex-1">{modeSwitcherBar}</div>
              <button
                type="button"
                onClick={() => setDesktopLeftOpen(false)}
                title="Hide timeline for full map"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-slate-200/90 bg-white text-slate-600 hover:text-slate-900"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
            {dayTabsRow}
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-500">
                Day {activeDayNum} route ({currentDay.stops.length} stops)
              </span>
              <button
                type="button"
                onClick={() => setFitTrigger(`day-${activeDayNum}-${Date.now()}`)}
                className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Fit Route
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 coastal-scroll">
            {timelineContent}
          </div>
        </aside>
      )}

      {/* DESKTOP: RIGHT FLOATING SPOTLIGHT CARD */}
      {desktopDetailOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] right-4 top-[122px] z-20 hidden w-[385px] overflow-y-auto rounded-3xl p-4 lg:block xl:w-[410px] coastal-scroll">
          <PlaceDetailCard
            place={activePlace}
            onClose={() => setDesktopDetailOpen(false)}
            compactPhoto
            extraHeaderBadge={
              <span className="inline-flex items-center rounded-full bg-slate-950 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                Day {activeDayNum} • Stop #{activeStop.order}
              </span>
            }
          />
        </aside>
      )}

      {/* MOBILE FLOATING TOP CONTROLS */}
      <div className="pointer-events-none absolute inset-x-3 top-[66px] z-20 space-y-2 lg:hidden">
        <div className="glass-panel pointer-events-auto flex items-center gap-2 rounded-2xl p-1.5">
          <div className="flex-1">{modeSwitcherBar}</div>
          <button
            type="button"
            onClick={() => setMobileView((v) => (v === 'list' ? 'map' : 'list'))}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-950 px-3 py-2 text-[11px] font-bold text-white"
          >
            {mobileView === 'list' ? (
              <>
                <MapIcon className="h-3.5 w-3.5 text-cyan-300" />
                Map
              </>
            ) : (
              <>
                <List className="h-3.5 w-3.5 text-cyan-300" />
                Plan
              </>
            )}
          </button>
        </div>

        <div className="glass-panel pointer-events-auto rounded-2xl p-1.5">
          {dayTabsRow}
        </div>
      </div>

      {/* MOBILE LIST OVERLAY */}
      {mobileView === 'list' && (
        <div className="absolute inset-0 z-10 overflow-y-auto bg-[#eef3f9]/95 px-3 pb-28 pt-[198px] backdrop-blur-md lg:hidden coastal-scroll">
          {timelineContent}
        </div>
      )}

      {/* MOBILE MAP PEEK CARD */}
      {mobileView === 'map' && (
        <div className="pointer-events-none absolute inset-x-3 bottom-[78px] z-20 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="glass-panel pointer-events-auto flex w-full items-center justify-between gap-3 rounded-3xl p-3.5 text-left"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                Day {activeDayNum} • Stop #{activeStop.order} • {activeStop.timeRange}
              </p>
              <p className="truncate font-display text-sm font-bold text-slate-900">
                {activeStop.title}
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-950 text-cyan-300">
              <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* MOBILE BOTTOM SHEET */}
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
              place={activePlace}
              extraHeaderBadge={
                <span className="inline-flex items-center rounded-full bg-slate-950 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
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
    </div>
  );
};
