import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Car,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Footprints,
  GripVertical,
  Link2,
  List,
  Map as MapIcon,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Route,
  Search,
  Ship,
  Star,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { PLACE_CATEGORIES, PLACES, PLACES_BY_ID } from '../data/places';
import { CategoryFilter, CustomPlan, CustomStop, TripDay } from '../types';
import {
  buildRecommendedCustomPlan,
  buildShareableCustomPlanUrl,
  computeDayRouteStats,
  countCustomStops,
  createEmptyCustomPlan,
  estimateCustomPlanFees,
  formatCustomPlanForChat,
  getAutoWarningsForPlace,
  isCustomPlanEmpty,
  makeStopUid,
} from '../utils/customPlan';
import {
  formatDayFull,
  formatDayShort,
  formatTripRange,
  TripDates,
} from '../utils/dates';
import { getPlaceHoursInfo } from '../utils/hours';
import { LeafletMap, MapStopMarker, RouteLineSpec } from './LeafletMap';
import { PlaceDetailCard } from './PlaceDetailCard';

interface CustomItineraryBuilderProps {
  plan: CustomPlan;
  onChangePlan: (next: CustomPlan) => void;
  isViewingShared: boolean;
  onSaveSharedToDevice: () => void;
  onDismissShared: () => void;
  travelers: number;
  tripDates: TripDates;
  onChangeDayDate: (day: TripDay, iso: string) => void;
  onSwitchToRecommended: () => void;
  mobileView: 'list' | 'map';
  onChangeMobileView: (view: 'list' | 'map') => void;
}

const MODE_ICON = {
  walk: Footprints,
  trike: Car,
  boat: Ship,
};

function fmtPeso(n: number): string {
  return `₱${Math.round(n).toLocaleString('en-PH')}`;
}

function fmtRange(min: number, max: number): string {
  return Math.round(min) === Math.round(max)
    ? fmtPeso(min)
    : `${fmtPeso(min)}–${fmtPeso(max)}`;
}

export const CustomItineraryBuilder: React.FC<CustomItineraryBuilderProps> = ({
  plan,
  onChangePlan,
  isViewingShared,
  onSaveSharedToDevice,
  onDismissShared,
  travelers,
  tripDates,
  onChangeDayDate,
  onSwitchToRecommended,
  mobileView,
  onChangeMobileView,
}) => {
  const [activeDay, setActiveDay] = useState<TripDay>(1);
  const [selectedStopUid, setSelectedStopUid] = useState<string | null>(null);
  const [startedBlank, setStartedBlank] = useState<boolean>(false);
  const [desktopLeftOpen, setDesktopLeftOpen] = useState<boolean>(true);
  const [desktopDetailOpen, setDesktopDetailOpen] = useState<boolean>(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [fitTrigger, setFitTrigger] = useState<string>('custom-1-0');

  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [pickerCategory, setPickerCategory] = useState<CategoryFilter>('All');
  const [pickerSearch, setPickerSearch] = useState<string>('');

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedChat, setCopiedChat] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const dayStops = plan[activeDay];
  const emptyAll = isCustomPlanEmpty(plan);
  const totalStops = countCustomStops(plan);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerOpen]);

  useEffect(() => {
    if (dayStops.length === 0) {
      setSelectedStopUid(null);
      return;
    }
    if (!selectedStopUid || !dayStops.some((s) => s.uid === selectedStopUid)) {
      setSelectedStopUid(dayStops[0].uid);
    }
  }, [dayStops, selectedStopUid]);

  const activeStop: CustomStop | null =
    dayStops.find((s) => s.uid === selectedStopUid) ?? dayStops[0] ?? null;
  const activePlace = activeStop ? PLACES_BY_ID[activeStop.placeId] : null;

  const routeStats = useMemo(() => computeDayRouteStats(dayStops), [dayStops]);
  const feesSummary = useMemo(
    () => estimateCustomPlanFees(plan, travelers),
    [plan, travelers]
  );

  const mapMarkers: MapStopMarker[] = useMemo(() => {
    return dayStops
      .map((stop, idx) => {
        const place = PLACES_BY_ID[stop.placeId];
        if (!place) return null;
        return {
          place,
          badgeText: String(idx + 1),
          subtitle: stop.time || stop.note || place.feeShort,
        } as MapStopMarker;
      })
      .filter((m): m is MapStopMarker => m !== null);
  }, [dayStops]);

  const routeLines: RouteLineSpec[] = useMemo(() => {
    const lines: RouteLineSpec[] = [];
    for (let i = 0; i < dayStops.length - 1; i++) {
      const p1 = PLACES_BY_ID[dayStops[i].placeId];
      const p2 = PLACES_BY_ID[dayStops[i + 1].placeId];
      const leg = routeStats.legs[i];
      if (!p1 || !p2 || !leg || leg.estimate.isSamePoint) continue;
      const isSea = leg.estimate.mode === 'boat';
      lines.push({
        points: [
          [p1.lat, p1.lng],
          [p2.lat, p2.lng],
        ],
        dashed: isSea,
        color: isSea ? '#FF9398' : '#000000',
        label: `${leg.estimate.distanceText} · ${leg.estimate.durationText}`,
      });
    }
    return lines;
  }, [dayStops, routeStats]);

  const pickerPlaces = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return PLACES.filter((p) => {
      if (pickerCategory !== 'All' && p.category !== pickerCategory)
        return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        (p.address && p.address.toLowerCase().includes(q))
      );
    });
  }, [pickerCategory, pickerSearch]);

  const addPlaceToActiveDay = (placeId: string) => {
    const newStop: CustomStop = { uid: makeStopUid(), placeId };
    onChangePlan({ ...plan, [activeDay]: [...plan[activeDay], newStop] });
    setSelectedStopUid(newStop.uid);
    setFitTrigger(`add-${activeDay}-${Date.now()}`);
  };

  const removeStop = (uid: string) => {
    onChangePlan({
      ...plan,
      [activeDay]: plan[activeDay].filter((s) => s.uid !== uid),
    });
  };

  const reorderStop = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= dayStops.length || fromIdx === toIdx) return;
    const copy = [...dayStops];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    onChangePlan({ ...plan, [activeDay]: copy });
  };

  const moveStopToDay = (uid: string, targetDay: TripDay) => {
    if (targetDay === activeDay) return;
    const stop = dayStops.find((s) => s.uid === uid);
    if (!stop) return;
    onChangePlan({
      ...plan,
      [activeDay]: plan[activeDay].filter((s) => s.uid !== uid),
      [targetDay]: [...plan[targetDay], stop],
    });
  };

  const updateStopField = (
    uid: string,
    field: 'time' | 'note',
    value: string
  ) => {
    onChangePlan({
      ...plan,
      [activeDay]: plan[activeDay].map((s) =>
        s.uid === uid ? { ...s, [field]: value } : s
      ),
    });
  };

  const handleCopyShareLink = async () => {
    const url = buildShareableCustomPlanUrl(plan, tripDates);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      window.prompt('Copy your shareable custom itinerary link:', url);
    }
  };

  const handleCopyChatSummary = async () => {
    const text = formatCustomPlanForChat(plan, travelers, tripDates);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedChat(true);
      setTimeout(() => setCopiedChat(false), 2400);
    } catch {
      window.prompt('Copy for Messenger / Group Chat:', text);
    }
  };

  const handleCopyRecommended = () => {
    onChangePlan(buildRecommendedCustomPlan());
    setStartedBlank(false);
    setActiveDay(1);
    setFitTrigger(`rec-${Date.now()}`);
  };

  const handleReset = () => {
    onChangePlan(createEmptyCustomPlan());
    setStartedBlank(false);
    setConfirmReset(false);
  };

  const totalDistanceLabel = useMemo(() => {
    const parts: string[] = [];
    if (routeStats.totalRoadKm > 0)
      parts.push(`${routeStats.totalRoadKm.toFixed(1)} km road`);
    if (routeStats.totalSeaKm > 0)
      parts.push(`${routeStats.totalSeaKm.toFixed(1)} km sea`);
    return parts.length > 0 ? parts.join(' + ') : '0 km';
  }, [routeStats]);

  const modeSwitcherBar = (
    <div className="grid grid-cols-2 rounded-lg bg-[#F1EFE9] p-0.5 text-xs font-medium">
      <button
        type="button"
        onClick={onSwitchToRecommended}
        className="rounded-md px-3 py-1.5 text-[#5C616A] transition hover:text-[#111315]"
      >
        Recommended
      </button>
      <button
        type="button"
        className="rounded-md bg-white px-3 py-1.5 font-semibold text-[#111315] shadow-2xs"
      >
        Custom ({totalStops})
      </button>
    </div>
  );

  const builderBody = (
    <div className="space-y-4">
      {/* Shared Link Banner */}
      {isViewingShared && (
        <div className="border-l-2 border-[#0D6E82] bg-[#FAF9F6] p-3 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-[#111315]">
            <Download className="h-3.5 w-3.5 text-[#0D6E82]" />
            Viewing shared group itinerary — Save to My Device
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onSaveSharedToDevice}
              className="inline-flex items-center gap-1 rounded-md bg-[#111315] px-3 py-1.5 text-[11px] font-semibold text-white"
            >
              <Check className="h-3 w-3" />
              Save to My Device
            </button>
            <button
              type="button"
              onClick={onDismissShared}
              className="rounded-md border border-black/12 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#5C616A]"
            >
              Use My Saved Plan
            </button>
          </div>
        </div>
      )}

      {/* Empty State Quick-Start */}
      {emptyAll && !startedBlank ? (
        <div className="py-6 text-center">
          <h3 className="font-editorial text-[28px] leading-tight text-[#111315]">
            Build Your Own Route
          </h3>
          <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-[#5C616A]">
            Arrange stops across{' '}
            <strong className="text-[#111315]">
              {formatTripRange(tripDates)}
            </strong>{' '}
            for <strong className="text-[#111315]">{travelers} pax</strong>,
            check distances and fees live, then share one link with the group.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleCopyRecommended}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#252A30]"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Recommended Plan to Edit
            </button>
            <button
              type="button"
              onClick={() => {
                setStartedBlank(true);
                setPickerOpen(true);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-black/12 bg-white px-4 py-2.5 text-xs font-semibold text-[#111315] transition hover:bg-[#F7F6F2]"
            >
              <Plus className="h-3.5 w-3.5 text-[#0D6E82]" />
              Start Blank
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Day Tabs */}
          <div className="grid grid-cols-3 border-b border-black/8">
            {([1, 2, 3] as TripDay[]).map((d) => {
              const active = d === activeDay;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setActiveDay(d);
                    setFitTrigger(`custom-${d}-${Date.now()}`);
                  }}
                  className={`relative px-2 py-2.5 text-left transition ${
                    active
                      ? 'text-[#111315]'
                      : 'text-[#8A8F98] hover:text-[#3E434B]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Day {d}</span>
                    <span className="font-mono-num text-[10px] text-[#8A8F98]">
                      {plan[d].length}
                    </span>
                  </div>
                  <span className="block truncate text-[10.5px]">
                    {formatDayShort(tripDates[d])}
                  </span>
                  {active && (
                    <span className="pharrell-shimmer-bar absolute inset-x-0 bottom-0 h-[2.5px]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Share / Chat / Reset Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyShareLink}
              disabled={totalStops === 0}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#111315] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#252A30] disabled:opacity-35"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Link Copied
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  Copy Share Link
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleCopyChatSummary}
              disabled={totalStops === 0}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-black/12 bg-white px-3 py-2 text-[11px] font-semibold text-[#111315] transition hover:bg-[#F7F6F2] disabled:opacity-35"
            >
              {copiedChat ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#157F53]" />
                  Copied
                </>
              ) : (
                <>
                  <MessageSquareText className="h-3.5 w-3.5 text-[#0D6E82]" />
                  Copy for Chat
                </>
              )}
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                title="Reset custom itinerary"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#8A8F98] transition hover:border-[#B42318]/40 hover:text-[#B42318]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            ) : (
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#B42318]/30 bg-[#B42318]/5 px-2 py-1 text-[10.5px]">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded bg-[#B42318] px-2 py-0.5 font-semibold text-white"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded px-1.5 py-0.5 font-medium text-[#5C616A]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Day Header + Distance + Date + Add Button */}
          <div className="space-y-2 border-y border-black/8 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#0D6E82]">
                  {formatDayFull(tripDates[activeDay])}
                </p>
                <p className="font-mono-num mt-0.5 truncate text-xs font-semibold text-[#111315]">
                  <Route className="mr-1 inline h-3.5 w-3.5 text-[#0D6E82]" />
                  {totalDistanceLabel}
                  {routeStats.totalMinutes > 0 && (
                    <span className="font-normal text-[#5C616A]">
                      {' '}
                      · ~{routeStats.totalMinutes} min
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="pharrell-yellow-pill inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Place
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="text-[#5C616A]">Date:</span>
                <input
                  type="date"
                  value={tripDates[activeDay]}
                  onChange={(e) => onChangeDayDate(activeDay, e.target.value)}
                  aria-label={`Day ${activeDay} date`}
                  className="rounded-md border border-black/10 bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#111315] focus:border-[#0D6E82] focus:outline-none"
                />
              </div>
              {dayStops.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setFitTrigger(`custom-${activeDay}-${Date.now()}`)
                  }
                  className="inline-flex items-center gap-1 font-medium text-[#0D6E82] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Fit route
                </button>
              )}
            </div>
          </div>

          {/* Stops Timeline */}
          {dayStops.length === 0 ? (
            <div className="rounded-xl border border-dashed border-black/15 py-8 px-4 text-center text-xs text-[#5C616A]">
              No stops on Day {activeDay} yet — click{' '}
              <strong className="text-[#111315]">Add Place</strong> above or{' '}
              <strong className="text-[#111315]">Add to Trip</strong> from
              Explore.
            </div>
          ) : (
            <div className="relative pl-5">
              <div className="absolute bottom-4 left-[11px] top-3 w-[1.5px] bg-gradient-to-b from-[#000000] via-[#ECD06F] to-[#FF9398]" />

              <div className="space-y-1">
                {dayStops.map((stop, idx) => {
                  const place = PLACES_BY_ID[stop.placeId];
                  if (!place) return null;
                  const isSelected = activeStop?.uid === stop.uid;
                  const prevLeg = idx > 0 ? routeStats.legs[idx - 1] : null;
                  const LegIcon = prevLeg
                    ? MODE_ICON[prevLeg.estimate.mode]
                    : Footprints;
                  const warnings = getAutoWarningsForPlace(place);
                  const hoursInfo = getPlaceHoursInfo(place);

                  return (
                    <div key={stop.uid}>
                      {prevLeg && (
                        <div className="flex items-center gap-1.5 py-1.5 pl-2 text-[10.5px] text-[#8A8F98]">
                          <LegIcon className="h-3 w-3 text-[#0D6E82]" />
                          <span className="font-mono-num">
                            {prevLeg.estimate.isSamePoint
                              ? 'Same spot (0 m)'
                              : `${prevLeg.estimate.distanceText} · ${prevLeg.estimate.durationText}`}
                          </span>
                        </div>
                      )}

                      <div
                        draggable
                        onDragStart={() => setDragIndex(idx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverIndex(idx);
                        }}
                        onDrop={() => {
                          if (dragIndex !== null && dragIndex !== idx)
                            reorderStop(dragIndex, idx);
                          setDragIndex(null);
                          setDragOverIndex(null);
                        }}
                        onDragEnd={() => {
                          setDragIndex(null);
                          setDragOverIndex(null);
                        }}
                        onClick={() => setSelectedStopUid(stop.uid)}
                        className={`relative rounded-xl border p-3 transition-colors ${
                          isSelected
                            ? 'border-black/20 bg-[#ECD06F]/22'
                            : 'border-black/10 bg-white/70 hover:bg-white'
                        } ${
                          dragOverIndex === idx && dragIndex !== idx
                            ? 'ring-2 ring-[#FF9398]'
                            : ''
                        }`}
                      >
                        <span
                          className={`font-mono-num absolute -left-[20px] top-3.5 flex h-[22px] w-[22px] items-center justify-center rounded-full text-[10px] font-semibold ring-4 ring-white/80 ${
                            isSelected
                              ? 'pharrell-coral-pill'
                              : 'bg-[#000000] text-[#ECD06F]'
                          }`}
                        >
                          {idx + 1}
                        </span>

                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-start gap-1.5">
                            <GripVertical className="mt-0.5 hidden h-3.5 w-3.5 cursor-grab text-black/20 lg:block" />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedStopUid(stop.uid);
                                  setDesktopDetailOpen(true);
                                  setMobileSheetOpen(true);
                                }}
                                className="truncate text-left text-[13.5px] font-semibold text-[#111315] hover:text-[#0D6E82]"
                              >
                                {place.name}
                              </button>
                              <p className="text-[10.5px] text-[#5C616A]">
                                <span className="font-medium text-[#000000]">
                                  {place.category}
                                </span>{' '}
                                · {place.feeShort}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-[#4A4A4A]">
                                <Clock className="h-2.5 w-2.5 shrink-0 text-[#76736C]" />
                                <span className="font-mono-num font-medium text-[#000000]">
                                  {hoursInfo.compactRange}
                                </span>
                                {hoursInfo.note && (
                                  <span className="truncate text-[#76736C]">
                                    · {hoursInfo.note}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div
                            className="flex shrink-0 items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => reorderStop(idx, idx - 1)}
                              disabled={idx === 0}
                              aria-label="Move stop up"
                              className="flex h-6 w-6 items-center justify-center rounded text-[#5C616A] hover:bg-black/5 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => reorderStop(idx, idx + 1)}
                              disabled={idx === dayStops.length - 1}
                              aria-label="Move stop down"
                              className="flex h-6 w-6 items-center justify-center rounded text-[#5C616A] hover:bg-black/5 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <select
                              value={activeDay}
                              onChange={(e) =>
                                moveStopToDay(
                                  stop.uid,
                                  Number(e.target.value) as TripDay
                                )
                              }
                              aria-label="Move to day"
                              className="h-6 rounded border border-black/10 bg-white px-1 text-[10px] font-semibold text-[#111315] outline-none"
                            >
                              <option value={1}>D1</option>
                              <option value={2}>D2</option>
                              <option value={3}>D3</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => removeStop(stop.uid)}
                              aria-label="Remove stop"
                              className="flex h-6 w-6 items-center justify-center rounded text-[#8A8F98] hover:bg-[#B42318]/10 hover:text-[#B42318]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        {/* Time + Note */}
                        <div
                          className="mt-2.5 grid grid-cols-12 gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="relative col-span-5">
                            <Clock className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#8A8F98]" />
                            <input
                              type="text"
                              value={stop.time || ''}
                              onChange={(e) =>
                                updateStopField(
                                  stop.uid,
                                  'time',
                                  e.target.value
                                )
                              }
                              placeholder="9:00 AM"
                              className="w-full rounded-md border border-black/10 bg-white py-1 pl-6 pr-1.5 text-[11px] text-[#111315] focus:border-[#0D6E82] focus:outline-none"
                            />
                          </div>
                          <div className="relative col-span-7">
                            <StickyNote className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#8A8F98]" />
                            <input
                              type="text"
                              value={stop.note || ''}
                              onChange={(e) =>
                                updateStopField(
                                  stop.uid,
                                  'note',
                                  e.target.value
                                )
                              }
                              placeholder="Lunch / Sunset note"
                              className="w-full rounded-md border border-black/10 bg-white py-1 pl-6 pr-1.5 text-[11px] text-[#111315] focus:border-[#0D6E82] focus:outline-none"
                            />
                          </div>
                        </div>

                        {warnings.length > 0 && (
                          <div className="mt-2 space-y-0.5">
                            {warnings.map((w, wi) => (
                              <p
                                key={wi}
                                className={`flex items-center gap-1 text-[10.5px] font-medium ${
                                  w.severity === 'danger'
                                    ? 'text-[#B42318]'
                                    : 'text-[#B45309]'
                                }`}
                              >
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                <span>{w.text}</span>
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Fees Subtotal Row */}
          <div className="flex items-center justify-between border-t border-black/8 pt-3.5 text-xs">
            <div>
              <p className="font-semibold text-[#111315]">
                Entrance & Boat Subtotal
              </p>
              <p className="text-[11px] text-[#5C616A]">
                Estimated for {travelers} pax
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono-num text-sm font-semibold text-[#111315]">
                {feesSummary.items.length > 0
                  ? `${fmtRange(feesSummary.perPaxMin, feesSummary.perPaxMax)}/pax`
                  : '₱0'}
              </p>
              {feesSummary.items.length > 0 && (
                <p className="font-mono-num text-[10.5px] text-[#5C616A]">
                  {fmtRange(feesSummary.groupMin, feesSummary.groupMax)} group
                </p>
              )}
            </div>
          </div>
        </>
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
      {/* FULL-SCREEN DYNAMIC CUSTOM ROUTE MAP (hidden on mobile List for native iOS WKWebView scroll) */}
      <div
        className={`absolute inset-0 z-0 ${
          mobileView === 'list' ? 'hidden lg:block' : 'block'
        }`}
      >
        <LeafletMap
          markers={mapMarkers}
          activePlaceId={activeStop?.placeId ?? null}
          routes={routeLines}
          onSelectPlace={(placeId) => {
            const found = dayStops.find((s) => s.placeId === placeId);
            if (found) {
              setSelectedStopUid(found.uid);
              setDesktopDetailOpen(true);
            }
          }}
          fitAllTrigger={fitTrigger}
          overlayPadding={{
            left: desktopLeftOpen ? 440 : 48,
            right: desktopDetailOpen ? 416 : 48,
            top: 90,
            bottom: 110,
          }}
        />
      </div>

      {/* DESKTOP COLLAPSED REOPEN BUTTON */}
      {!desktopLeftOpen && (
        <button
          type="button"
          onClick={() => setDesktopLeftOpen(true)}
          className="glass-dark absolute left-4 top-[72px] z-20 hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white lg:inline-flex"
        >
          <PanelLeftOpen className="h-4 w-4 text-cyan-300" />
          Open Custom Builder
        </button>
      )}

      {/* DESKTOP: LEFT CUSTOM BUILDER SHEET */}
      {desktopLeftOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] left-4 top-[70px] z-20 hidden w-[410px] flex-col overflow-hidden rounded-2xl lg:flex xl:w-[432px]">
          <div className="flex items-center gap-2 border-b border-black/8 bg-white/60 px-4 py-3.5 backdrop-blur-md">
            <div className="flex-1">{modeSwitcherBar}</div>
            <button
              type="button"
              onClick={() => setDesktopLeftOpen(false)}
              title="Hide builder for full map"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-white text-[#5C616A] hover:text-[#111315]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3.5 coastal-scroll">
            {builderBody}
          </div>
        </aside>
      )}

      {/* DESKTOP: RIGHT SPOTLIGHT SHEET */}
      {desktopDetailOpen && activePlace && activeStop && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] right-4 top-[122px] z-20 hidden w-[380px] overflow-y-auto rounded-2xl p-4 lg:block xl:w-[400px] coastal-scroll">
          <PlaceDetailCard
            place={activePlace}
            onClose={() => setDesktopDetailOpen(false)}
            compactPhoto
            extraHeaderBadge={
              <span className="font-mono-num text-[10.5px] font-semibold text-[#111315]">
                · Custom Day {activeDay} #
                {dayStops.findIndex((s) => s.uid === activeStop.uid) + 1}
              </span>
            }
          />
        </aside>
      )}

      {/* MOBILE FLOATING TOP BAR */}
      <div className="safe-subbar-top pointer-events-none fixed inset-x-3 z-20 lg:hidden">
        <div className="glass-panel pointer-events-auto flex items-center gap-2 rounded-xl p-1.5">
          <div className="flex-1">{modeSwitcherBar}</div>
          <button
            type="button"
            onClick={() => {
              const next = mobileView === 'list' ? 'map' : 'list';
              onChangeMobileView(next);
              if (next === 'map') {
                setFitTrigger(`custom-${activeDay}-${Date.now()}`);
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
                Edit
              </>
            )}
          </button>
        </div>
      </div>

      {/* MOBILE LIST VIEW — Native Document Flow */}
      {mobileView === 'list' && (
        <div className="safe-list-custom relative z-10 min-h-dvh px-3 lg:hidden">
          <div className="editorial-sheet rounded-2xl p-4">
            {builderBody}
          </div>
        </div>
      )}

      {/* MOBILE MAP PEEK CARD */}
      {mobileView === 'map' && activePlace && activeStop && (
        <div className="safe-peek-bottom pointer-events-none absolute inset-x-3 z-20 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="glass-panel pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left"
          >
            <div className="min-w-0">
              <p className="font-mono-num text-[10.5px] font-medium text-[#0D6E82]">
                Custom Day {activeDay} · {totalDistanceLabel}
              </p>
              <p className="truncate text-sm font-semibold text-[#111315]">
                {activePlace.name}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#8A8F98]" />
          </button>
        </div>
      )}

      {/* SEARCHABLE "ADD A PLACE" MODAL */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="animate-panel flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-black/15 bg-white/90 shadow-2xl backdrop-blur-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-black/8 px-5 py-4">
              <div>
                <p className="text-[11px] font-medium text-[#0D6E82]">
                  Add to Day {activeDay} · {formatDayShort(tripDates[activeDay])}
                </p>
                <h3 className="font-editorial text-2xl text-[#111315]">
                  Select from 37 Verified Spots
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5C616A] hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 border-b border-black/8 px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search places (e.g., Ruins, Virgin Island, Burrito, Cafe)…"
                  autoFocus
                  className="w-full rounded-lg border border-black/12 bg-[#FAF9F6] py-2 pl-9 pr-8 text-xs text-[#111315] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 coastal-scroll">
                {PLACE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPickerCategory(cat)}
                    className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      pickerCategory === cat
                        ? 'bg-[#111315] text-white'
                        : 'text-[#5C616A] hover:bg-black/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 divide-y divide-black/7 overflow-y-auto px-5 coastal-scroll">
              {pickerPlaces.map((place) => {
                const alreadyInDay = dayStops.some(
                  (s) => s.placeId === place.id
                );
                const photo = place.photos[0];
                const hoursInfo = getPlaceHoursInfo(place);
                return (
                  <div
                    key={place.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br ${photo.fallbackGradient}`}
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
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#111315]">
                          {place.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#5C616A]">
                          {place.rating && (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[#111315]">
                              <Star className="h-2.5 w-2.5 fill-[#111315] text-[#111315]" />
                              {place.rating.toFixed(1)}
                            </span>
                          )}
                          <span className="font-medium text-[#000000]">
                            {place.category}
                          </span>
                          <span>·</span>
                          <span>{place.area}</span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-[#4A4A4A]">
                          <Clock className="h-2.5 w-2.5 shrink-0 text-[#76736C]" />
                          <span className="font-mono-num font-medium text-[#000000]">
                            {hoursInfo.compactRange}
                          </span>
                          {hoursInfo.note && (
                            <span className="truncate text-[#76736C]">
                              · {hoursInfo.note}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => addPlaceToActiveDay(place.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        alreadyInDay
                          ? 'bg-[#157F53]/10 text-[#157F53] ring-1 ring-[#157F53]/25'
                          : 'bg-[#111315] text-white hover:bg-[#252A30]'
                      }`}
                    >
                      {alreadyInDay ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-black/8 bg-[#FAF9F6] px-5 py-3 text-xs">
              <span className="text-[#5C616A]">
                Day {activeDay}:{' '}
                <strong className="text-[#111315]">{dayStops.length}</strong>{' '}
                stops
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg bg-[#111315] px-4 py-1.5 font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM SHEET */}
      {mobileSheetOpen && activePlace && activeStop && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="animate-panel max-h-[86vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-10 shadow-2xl coastal-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-black/15" />
            <PlaceDetailCard
              place={activePlace}
              extraHeaderBadge={
                <span className="font-mono-num text-[10.5px] font-semibold text-[#111315]">
                  · Custom Day {activeDay} #
                  {dayStops.findIndex((s) => s.uid === activeStop.uid) + 1}
                </span>
              }
              onClose={() => setMobileSheetOpen(false)}
              onShowOnMap={() => {
                onChangeMobileView('map');
                setMobileSheetOpen(false);
                setFitTrigger(`custom-${activeDay}-${Date.now()}`);
              }}
              compactPhoto
            />
          </div>
        </div>
      )}
    </div>
  );
};
