import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  Car,
  Check,
  ChevronRight,
  Clock,
  Footprints,
  List,
  Map as MapIcon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Ship,
} from 'lucide-react';
import { ITINERARY_DAYS } from '../data/itinerary';
import { PLACES_BY_ID } from '../data/places';
import { CustomPlan, ItineraryStop, TripDay } from '../types';
import { countCustomStops } from '../utils/customPlan';
import { formatDayFull, formatDayShort, TripDates } from '../utils/dates';
import { getPlaceHoursInfo } from '../utils/hours';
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
  mobileView: 'list' | 'map';
  onChangeMobileView: (view: 'list' | 'map') => void;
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
  mobileView,
  onChangeMobileView,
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
        color: isSea ? '#FF9398' : '#000000',
        label: toStop.legFromPrev
          ? `${toStop.legFromPrev.distanceText} · ${toStop.legFromPrev.durationText}`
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
        onSwitchToRecommended={() => onChangeMode('recommended')}
        mobileView={mobileView}
        onChangeMobileView={onChangeMobileView}
      />
    );
  }

  const modeSwitcherBar = (
    <div className="grid grid-cols-2 rounded-lg bg-[#F1EFE9] p-0.5 text-xs font-medium">
      <button
        type="button"
        onClick={() => onChangeMode('recommended')}
        className="rounded-md bg-white px-3 py-1.5 font-semibold text-[#111315] shadow-2xs"
      >
        Recommended
      </button>
      <button
        type="button"
        onClick={() => onChangeMode('custom')}
        className="inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[#5C616A] transition hover:text-[#111315]"
      >
        Custom Plan
        {customStopCount > 0 && (
          <span className="font-mono-num text-[10px] text-[#0D6E82]">
            ({customStopCount})
          </span>
        )}
      </button>
    </div>
  );

  const dayTabsRow = (
    <div className="grid grid-cols-3 border-b border-black/8">
      {ITINERARY_DAYS.map((dayPlan) => {
        const active = dayPlan.day === activeDayNum;
        const dayDone = dayPlan.stops.filter((s) => visited[s.id]).length;
        return (
          <button
            key={dayPlan.day}
            type="button"
            onClick={() => handleChangeDay(dayPlan.day)}
            className={`relative px-2 py-2.5 text-left transition ${
              active
                ? 'text-[#111315]'
                : 'text-[#8A8F98] hover:text-[#3E434B]'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-semibold">Day {dayPlan.day}</span>
              <span className="font-mono-num text-[10px] text-[#8A8F98]">
                {dayDone}/{dayPlan.stops.length}
              </span>
            </div>
            <span className="block truncate text-[10.5px]">
              {formatDayShort(tripDates[dayPlan.day])}
            </span>
            {active && (
              <span className="pharrell-shimmer-bar absolute inset-x-0 bottom-0 h-[2.5px]" />
            )}
          </button>
        );
      })}
    </div>
  );

  const timelineContent = (
    <div className="space-y-4">
      {/* Chapter Header */}
      <div className="flex items-end justify-between gap-2 border-b border-black/8 pb-3">
        <div>
          <p className="text-[11px] font-medium text-[#0D6E82]">
            {formatDayFull(tripDates[currentDay.day])}
          </p>
          <h2 className="font-editorial mt-0.5 text-[26px] leading-tight text-[#111315]">
            {currentDay.subtitle}
          </h2>
        </div>
        <div className="flex flex-col items-end gap-1">
          <input
            type="date"
            value={tripDates[currentDay.day]}
            onChange={(e) => onChangeDayDate(currentDay.day, e.target.value)}
            aria-label={`Customize Day ${currentDay.day} date`}
            className="rounded-md border border-black/10 bg-[#FAF9F6] px-2 py-1 text-[10.5px] font-medium text-[#111315] focus:border-[#0D6E82] focus:outline-none"
          />
          <span className="font-mono-num text-[10px] text-[#5C616A]">
            {visitedCount}/{totalStops} visited
          </span>
        </div>
      </div>

      {/* Transit Dispatch Block (Pharrell Sunlit Yellow Left Rule) */}
      {currentDay.transitBanner && (
        <div className="border-l-[3px] border-[#ECD06F] bg-[#ECD06F]/16 py-3 pl-3.5 pr-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#000000]">
              <Bus className="h-3.5 w-3.5 text-[#000000]" />
              {currentDay.transitBanner.title}
            </span>
            <span className="font-mono-num rounded bg-[#000000] px-1.5 py-0.5 text-[10px] font-medium text-[#ECD06F]">
              {currentDay.transitBanner.time}
            </span>
          </div>
          <ol className="mt-2 space-y-1 text-[11.5px] leading-relaxed text-[#3E434B]">
            {currentDay.transitBanner.steps.map((step, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="font-mono-num text-[10px] font-semibold text-[#8A8F98]">
                  0{idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {currentDay.transitBanner.alert && (
            <p className="mt-2 flex items-start gap-1.5 border-t border-black/6 pt-2 text-[11px] font-medium text-[#7A1811]">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[#B42318]" />
              <span>{currentDay.transitBanner.alert}</span>
            </p>
          )}
        </div>
      )}

      {/* Flighty-Style Continuous Vertical Timeline Rail */}
      <div className="relative pl-5">
        {/* Continuous vertical Pharrell coral-to-yellow hairline */}
        <div className="absolute bottom-4 left-[11px] top-3 w-[1.5px] bg-gradient-to-b from-[#000000] via-[#ECD06F] to-[#FF9398]" />

        <div className="space-y-1">
          {currentDay.stops.map((stop) => {
            const isSelected = stop.id === activeStop.id;
            const isDone = Boolean(visited[stop.id]);
            const place = PLACES_BY_ID[stop.placeId];
            const hoursInfo = getPlaceHoursInfo(place);
            const LegIcon = stop.legFromPrev
              ? MODE_ICON[stop.legFromPrev.mode]
              : Footprints;

            return (
              <div key={stop.id}>
                {/* Quiet Inline Leg Connector */}
                {stop.legFromPrev && (
                  <div className="flex items-center gap-1.5 py-2 pl-2 text-[10.5px] text-[#4A4A4A]">
                    <LegIcon className="h-3 w-3 text-[#000000]" />
                    <span className="font-mono-num">
                      {stop.legFromPrev.distanceText} ·{' '}
                      {stop.legFromPrev.durationText}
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
                  className={`relative cursor-pointer rounded-xl px-3.5 py-3 transition-colors ${
                    isSelected
                      ? 'bg-[#ECD06F]/25 ring-1 ring-black/15'
                      : 'hover:bg-white/60'
                  }`}
                >
                  {/* Timeline Node Marker */}
                  <span
                    className={`font-mono-num absolute -left-[19px] top-3.5 flex h-[22px] w-[22px] items-center justify-center rounded-full text-[10px] font-semibold ring-4 ring-white/80 ${
                      isDone
                        ? 'bg-[#157F53] text-white'
                        : isSelected
                        ? 'pharrell-coral-pill'
                        : 'bg-[#000000] text-[#ECD06F]'
                    }`}
                  >
                    {isDone ? <Check className="h-3 w-3" /> : stop.order}
                  </span>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[10.5px]">
                        <span className="font-mono-num font-semibold text-[#000000]">
                          {stop.timeRange}
                        </span>
                        <span className="text-black/20">·</span>
                        <span className="text-[#4A4A4A]">{place.feeShort}</span>
                      </div>
                      <h3
                        className={`mt-0.5 text-sm font-semibold ${
                          isDone
                            ? 'text-[#8A8F98] line-through'
                            : 'text-[#111315]'
                        }`}
                      >
                        {stop.title}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-[#5C616A]">
                        <Clock className="h-3 w-3 shrink-0 text-[#76736C]" />
                        <span>Hours:</span>
                        <span className="font-mono-num font-medium text-[#000000]">
                          {hoursInfo.compactRange}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => toggleVisited(stop.id, e)}
                      className={`shrink-0 rounded-md px-2 py-1 text-[10.5px] font-medium transition ${
                        isDone
                          ? 'bg-[#157F53]/10 text-[#157F53]'
                          : 'text-[#5C616A] ring-1 ring-black/10 hover:bg-white hover:text-[#111315]'
                      }`}
                    >
                      {isDone ? 'Visited' : 'Mark done'}
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#3E434B]">
                    {stop.activity.replace(/\bfor 6\b/g, `for ${travelers}`)}
                  </p>

                  <p className="mt-2 border-t border-black/6 pt-1.5 text-[11px] text-[#5C616A]">
                    <span className="font-medium text-[#111315]">Tip:</span>{' '}
                    {stop.tip.replace(/\ball 6\b/g, `all ${travelers}`)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Departure Note */}
      {currentDay.departureNote && (
        <div className="border-l-[3px] border-[#FF9398] bg-[#FF9398]/16 py-3 pl-3.5 pr-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#000000]">
              <Ship className="h-3.5 w-3.5 text-[#000000]" />
              {currentDay.departureNote.title}
            </span>
            <span className="font-mono-num rounded bg-[#000000] px-1.5 py-0.5 text-[10px] font-semibold text-[#FF9398]">
              {currentDay.departureNote.time}
            </span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#3E434B]">
            {currentDay.departureNote.detail}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div
      className={
        mobileView === 'list'
          ? 'relative min-h-dvh w-full lg:h-full lg:overflow-hidden'
          : 'relative h-full w-full overflow-hidden'
      }
    >
      {/* FULL-SCREEN INTERACTIVE DAY ROUTE MAP (hidden on mobile List so iOS WKWebView scrolls document natively) */}
      <div
        className={`absolute inset-0 z-0 ${
          mobileView === 'list' ? 'hidden lg:block' : 'block'
        }`}
      >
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
            left: desktopLeftOpen ? 436 : 48,
            right: desktopDetailOpen ? 416 : 48,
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
          className="glass-dark absolute left-4 top-[72px] z-20 hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white lg:inline-flex"
        >
          <PanelLeftOpen className="h-4 w-4 text-cyan-300" />
          Show Day {activeDayNum} Plan
        </button>
      )}

      {/* DESKTOP: LEFT EDITORIAL ITINERARY SHEET */}
      {desktopLeftOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] left-4 top-[70px] z-20 hidden w-[400px] flex-col overflow-hidden rounded-2xl lg:flex xl:w-[420px]">
          <div className="bg-white/60 px-4 pt-3.5 backdrop-blur-md">
            <div className="flex items-center gap-2 pb-2.5">
              <div className="flex-1">{modeSwitcherBar}</div>
              <button
                type="button"
                onClick={() => setDesktopLeftOpen(false)}
                title="Hide timeline for full map"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-white text-[#5C616A] hover:text-[#111315]"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
            {dayTabsRow}
            <div className="flex items-center justify-between py-2 text-[11px]">
              <span className="text-[#5C616A]">
                Day {activeDayNum} · {currentDay.stops.length} stops
              </span>
              <button
                type="button"
                onClick={() =>
                  setFitTrigger(`day-${activeDayNum}-${Date.now()}`)
                }
                className="inline-flex items-center gap-1 font-medium text-[#0D6E82] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Fit route
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto border-t border-black/6 px-4 py-4 coastal-scroll">
            {timelineContent}
          </div>
        </aside>
      )}

      {/* DESKTOP: RIGHT SPOTLIGHT SHEET */}
      {desktopDetailOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] right-4 top-[122px] z-20 hidden w-[380px] overflow-y-auto rounded-2xl p-4 lg:block xl:w-[400px] coastal-scroll">
          <PlaceDetailCard
            place={activePlace}
            onClose={() => setDesktopDetailOpen(false)}
            compactPhoto
            extraHeaderBadge={
              <span className="font-mono-num text-[10.5px] font-semibold text-[#111315]">
                · Day {activeDayNum} #{activeStop.order}
              </span>
            }
          />
        </aside>
      )}

      {/* MOBILE FLOATING TOP CONTROLS */}
      <div className="safe-subbar-top pointer-events-none fixed inset-x-3 z-20 space-y-2 lg:hidden">
        <div className="glass-panel pointer-events-auto flex items-center gap-2 rounded-xl p-1.5">
          <div className="flex-1">{modeSwitcherBar}</div>
          <button
            type="button"
            onClick={() => {
              const next = mobileView === 'list' ? 'map' : 'list';
              onChangeMobileView(next);
              if (next === 'map') {
                setFitTrigger(`day-${activeDayNum}-${Date.now()}`);
              }
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#111315] px-3 py-1.5 text-[11px] font-semibold text-white"
          >
            {mobileView === 'list' ? (
              <>
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </>
            ) : (
              <>
                <List className="h-3.5 w-3.5" />
                Plan
              </>
            )}
          </button>
        </div>

        <div className="glass-panel pointer-events-auto overflow-hidden rounded-xl bg-white px-2">
          {dayTabsRow}
        </div>
      </div>

      {/* MOBILE LIST VIEW — Native Document Flow (100% reliable in iOS Safari & Messenger WKWebView) */}
      {mobileView === 'list' && (
        <div className="safe-list-itinerary relative z-10 min-h-dvh px-3 lg:hidden">
          <div className="editorial-sheet rounded-2xl p-4">
            {timelineContent}
          </div>
        </div>
      )}

      {/* MOBILE MAP PEEK CARD */}
      {mobileView === 'map' && (
        <div className="safe-peek-bottom pointer-events-none absolute inset-x-3 z-20 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="glass-panel pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left"
          >
            <div className="min-w-0">
              <p className="font-mono-num text-[10.5px] font-medium text-[#0D6E82]">
                Day {activeDayNum} · Stop #{activeStop.order} ·{' '}
                {activeStop.timeRange}
              </p>
              <p className="truncate text-sm font-semibold text-[#111315]">
                {activeStop.title}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#8A8F98]" />
          </button>
        </div>
      )}

      {/* MOBILE BOTTOM SHEET */}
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
              place={activePlace}
              extraHeaderBadge={
                <span className="font-mono-num text-[10.5px] font-semibold text-[#111315]">
                  · Day {activeDayNum} #{activeStop.order}
                </span>
              }
              onClose={() => setMobileSheetOpen(false)}
              onShowOnMap={() => {
                onChangeMobileView('map');
                setMobileSheetOpen(false);
                setFitTrigger(`day-${activeDayNum}-${Date.now()}`);
              }}
              compactPhoto
            />
          </div>
        </div>
      )}
    </div>
  );
};
