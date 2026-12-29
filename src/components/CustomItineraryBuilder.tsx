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
  PencilRuler,
  Plus,
  RotateCcw,
  Route,
  Search,
  Ship,
  Sparkles,
  Star,
  StickyNote,
  Ticket,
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
  DAY_META,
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
}) => {
  const [activeDay, setActiveDay] = useState<TripDay>(1);
  const [selectedStopUid, setSelectedStopUid] = useState<string | null>(null);
  const [startedBlank, setStartedBlank] = useState<boolean>(false);
  const [desktopLeftOpen, setDesktopLeftOpen] = useState<boolean>(true);
  const [desktopDetailOpen, setDesktopDetailOpen] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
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
        color: isSea ? '#06b6d4' : DAY_META[activeDay].themeColor,
        label: `${leg.estimate.distanceText} • ${leg.estimate.durationText}`,
      });
    }
    return lines;
  }, [dayStops, routeStats, activeDay]);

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
    <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-950/90 p-1 text-[11px] font-bold">
      <button
        type="button"
        onClick={onSwitchToRecommended}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
      >
        <Sparkles className="h-3.5 w-3.5" />
        Recommended
      </button>
      <button
        type="button"
        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-3 py-1.5 text-slate-950 shadow-xs"
      >
        <PencilRuler className="h-3.5 w-3.5" />
        Custom ({totalStops})
      </button>
    </div>
  );

  const builderBody = (
    <div className="space-y-3">
      {/* Shared Link Banner */}
      {isViewingShared && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs">
          <p className="flex items-center gap-1.5 font-bold text-amber-950">
            <Download className="h-3.5 w-3.5 text-amber-700" />
            Viewing shared group itinerary — Save to My Device
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={onSaveSharedToDevice}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white"
            >
              <Check className="h-3 w-3" />
              Save to My Device
            </button>
            <button
              type="button"
              onClick={onDismissShared}
              className="rounded-xl border border-amber-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-amber-900"
            >
              Use My Saved Plan
            </button>
          </div>
        </div>
      )}

      {/* Empty State Quick-Start */}
      {emptyAll && !startedBlank ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
            Build Your Custom Bantayan Plan
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Customize stops across{' '}
            <strong>{formatTripRange(tripDates)}</strong>, see live routes &
            fees for <strong>{travelers} pax</strong>, and share one link with
            your group.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleCopyRecommended}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm"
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
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5 text-sky-600" />
              Start Blank
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Day Selector + Share / Chat / Reset */}
          <div className="grid grid-cols-3 gap-1.5">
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
                  className={`rounded-xl px-2.5 py-2 text-left transition ${
                    active
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold">Day {d}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-600'
                      }`}
                    >
                      {plan[d].length}
                    </span>
                  </div>
                  <span
                    className={`block truncate text-[10px] ${
                      active ? 'text-sky-100' : 'text-slate-500'
                    }`}
                  >
                    {formatDayShort(tripDates[d])}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Share / Chat / Load / Reset Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyShareLink}
              disabled={totalStops === 0}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2 text-[11px] font-bold text-cyan-300 transition hover:bg-slate-800 disabled:opacity-40"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Link Copied!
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
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-900 transition hover:bg-sky-100 disabled:opacity-40"
            >
              {copiedChat ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Copied!
                </>
              ) : (
                <>
                  <MessageSquareText className="h-3.5 w-3.5 text-sky-600" />
                  Copy for Chat
                </>
              )}
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                title="Reset custom itinerary"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            ) : (
              <div className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-2 py-1 text-[10px]">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg bg-rose-600 px-2 py-0.5 font-bold text-white"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-white px-2 py-0.5 font-semibold text-slate-600"
                >
                  No
                </button>
              </div>
            )}
          </div>

          {/* Day Route Distance Header + Inline Date Picker + Add a Place */}
          <div className="space-y-2 rounded-2xl border border-sky-200/80 bg-sky-50/75 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-sky-700">
                  {formatDayFull(tripDates[activeDay])}
                </p>
                <p className="truncate text-xs font-bold text-slate-900">
                  <Route className="mr-1 inline h-3.5 w-3.5 text-sky-600" />
                  {totalDistanceLabel}
                  {routeStats.totalMinutes > 0 && (
                    <span className="font-medium text-slate-600">
                      {' '}
                      • ~{routeStats.totalMinutes} min
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-sky-600 px-3 py-2 text-[11px] font-bold text-white shadow-xs hover:bg-sky-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Place
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-sky-200/60 pt-1.5 text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sky-900">
                  Day {activeDay} Date:
                </span>
                <input
                  type="date"
                  value={tripDates[activeDay]}
                  onChange={(e) => onChangeDayDate(activeDay, e.target.value)}
                  aria-label={`Day ${activeDay} date`}
                  className="rounded-lg border border-sky-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800 focus:border-sky-500 focus:outline-none"
                />
              </div>
              {dayStops.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setFitTrigger(`custom-${activeDay}-${Date.now()}`)
                  }
                  className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Fit Route
                </button>
              )}
            </div>
          </div>

          {/* Stops List */}
          {dayStops.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/75 p-5 text-center text-xs text-slate-500">
              No stops on Day {activeDay} yet — tap <strong>Add Place</strong>{' '}
              above or <strong>+ Add to Trip</strong> in Explore.
            </div>
          ) : (
            <div className="space-y-2">
              {dayStops.map((stop, idx) => {
                const place = PLACES_BY_ID[stop.placeId];
                if (!place) return null;
                const isSelected = activeStop?.uid === stop.uid;
                const prevLeg = idx > 0 ? routeStats.legs[idx - 1] : null;
                const LegIcon = prevLeg
                  ? MODE_ICON[prevLeg.estimate.mode]
                  : Footprints;
                const warnings = getAutoWarningsForPlace(place);

                return (
                  <div key={stop.uid} className="space-y-1.5">
                    {prevLeg && (
                      <div className="ml-4 flex items-center gap-2 border-l-2 border-dashed border-sky-300/80 py-0.5 pl-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800 ring-1 ring-sky-200/70">
                          <LegIcon className="h-3 w-3" />
                          {prevLeg.estimate.isSamePoint
                            ? 'Same spot (0 m)'
                            : `${prevLeg.estimate.distanceText} • ${prevLeg.estimate.durationText}`}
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
                      className={`rounded-2xl border p-3 transition-all ${
                        isSelected
                          ? 'border-sky-500 bg-white shadow-md ring-2 ring-sky-500/20'
                          : 'border-slate-200/80 bg-white/90 hover:border-sky-300'
                      } ${
                        dragOverIndex === idx && dragIndex !== idx
                          ? 'ring-2 ring-indigo-400'
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2">
                          <GripVertical className="mt-1 hidden h-3.5 w-3.5 cursor-grab text-slate-300 lg:block" />
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-950 text-[11px] font-bold text-cyan-300">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedStopUid(stop.uid);
                                setDesktopDetailOpen(true);
                                setMobileSheetOpen(true);
                              }}
                              className="truncate text-left font-display text-sm font-bold text-slate-900 hover:text-sky-600"
                            >
                              {place.name}
                            </button>
                            <p className="text-[10px] text-slate-500">
                              <span className="font-semibold text-sky-700">
                                {place.category}
                              </span>{' '}
                              • {place.feeShort}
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
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-slate-600 disabled:opacity-35"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderStop(idx, idx + 1)}
                            disabled={idx === dayStops.length - 1}
                            aria-label="Move stop down"
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-slate-600 disabled:opacity-35"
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
                            className="h-6 rounded-lg bg-slate-100 px-1 text-[10px] font-bold text-slate-700 outline-none"
                          >
                            <option value={1}>D1</option>
                            <option value={2}>D2</option>
                            <option value={3}>D3</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeStop(stop.uid)}
                            aria-label="Remove stop"
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {/* Time + Note */}
                      <div
                        className="mt-2 grid grid-cols-12 gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="relative col-span-5">
                          <Clock className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={stop.time || ''}
                            onChange={(e) =>
                              updateStopField(stop.uid, 'time', e.target.value)
                            }
                            placeholder="9:00 AM"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1 pl-6 pr-1.5 text-[11px] text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div className="relative col-span-7">
                          <StickyNote className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={stop.note || ''}
                            onChange={(e) =>
                              updateStopField(stop.uid, 'note', e.target.value)
                            }
                            placeholder="Lunch / Sunset note"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1 pl-6 pr-1.5 text-[11px] text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      {warnings.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {warnings.map((w, wi) => (
                            <span
                              key={wi}
                              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                                w.severity === 'danger'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                              {w.text}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Fees Subtotal */}
          <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-sky-600" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                    Activity Fees ({travelers} Pax)
                  </p>
                  <p className="text-xs font-semibold text-slate-700">
                    Entrance & Boat Subtotal
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-display text-base font-bold tabular-nums text-slate-900">
                  {feesSummary.items.length > 0
                    ? `${fmtRange(feesSummary.perPaxMin, feesSummary.perPaxMax)}/pax`
                    : '₱0'}
                </p>
                {feesSummary.items.length > 0 && (
                  <p className="text-[10px] font-medium tabular-nums text-slate-500">
                    {fmtRange(feesSummary.groupMin, feesSummary.groupMax)} group
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* FULL-SCREEN DYNAMIC CUSTOM ROUTE MAP */}
      <div className="absolute inset-0 z-0">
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
            right: desktopDetailOpen ? 420 : 48,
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
          className="glass-dark absolute left-4 top-[72px] z-20 hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white lg:inline-flex"
        >
          <PanelLeftOpen className="h-4 w-4 text-cyan-300" />
          Open Custom Builder
        </button>
      )}

      {/* DESKTOP: LEFT FLOATING GLASS CUSTOM BUILDER */}
      {desktopLeftOpen && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] left-4 top-[70px] z-20 hidden w-[415px] flex-col overflow-hidden rounded-3xl lg:flex xl:w-[440px]">
          <div className="flex items-center gap-2 border-b border-slate-200/70 bg-white/60 p-3.5">
            <div className="flex-1">{modeSwitcherBar}</div>
            <button
              type="button"
              onClick={() => setDesktopLeftOpen(false)}
              title="Hide builder for full map"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-slate-200/90 bg-white text-slate-600 hover:text-slate-900"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5 coastal-scroll">
            {builderBody}
          </div>
        </aside>
      )}

      {/* DESKTOP: RIGHT FLOATING SPOTLIGHT CARD */}
      {desktopDetailOpen && activePlace && activeStop && (
        <aside className="glass-panel animate-panel absolute bottom-[82px] right-4 top-[122px] z-20 hidden w-[385px] overflow-y-auto rounded-3xl p-4 lg:block xl:w-[410px] coastal-scroll">
          <PlaceDetailCard
            place={activePlace}
            onClose={() => setDesktopDetailOpen(false)}
            compactPhoto
            extraHeaderBadge={
              <span className="inline-flex items-center rounded-full bg-slate-950 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                Custom Day {activeDay} • #
                {dayStops.findIndex((s) => s.uid === activeStop.uid) + 1}
              </span>
            }
          />
        </aside>
      )}

      {/* MOBILE FLOATING TOP BAR */}
      <div className="pointer-events-none absolute inset-x-3 top-[66px] z-20 lg:hidden">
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
                Edit
              </>
            )}
          </button>
        </div>
      </div>

      {/* MOBILE LIST OVERLAY */}
      {mobileView === 'list' && (
        <div className="absolute inset-0 z-10 overflow-y-auto bg-[#eef3f9]/95 px-3 pb-28 pt-[124px] backdrop-blur-md lg:hidden coastal-scroll">
          {builderBody}
        </div>
      )}

      {/* MOBILE MAP PEEK CARD */}
      {mobileView === 'map' && activePlace && activeStop && (
        <div className="pointer-events-none absolute inset-x-3 bottom-[78px] z-20 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="glass-panel pointer-events-auto flex w-full items-center justify-between gap-3 rounded-3xl p-3.5 text-left"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                Custom Day {activeDay} • {totalDistanceLabel}
              </p>
              <p className="truncate font-display text-sm font-bold text-slate-900">
                {activePlace.name}
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-950 text-cyan-300">
              <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* SEARCHABLE "ADD A PLACE" MODAL */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="animate-panel flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                  Add to Day {activeDay} • {formatDayShort(tripDates[activeDay])}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Pick from 37 Verified Bantayan Spots
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 border-b border-slate-100 px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search places (e.g., Ruins, Virgin Island, Burrito, Cafe)..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 coastal-scroll">
                {PLACE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPickerCategory(cat)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      pickerCategory === cat
                        ? 'bg-slate-950 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-4 coastal-scroll">
              {pickerPlaces.map((place) => {
                const alreadyInDay = dayStops.some(
                  (s) => s.placeId === place.id
                );
                const photo = place.photos[0];
                return (
                  <div
                    key={place.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2.5 hover:border-sky-300 hover:bg-white"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${photo.fallbackGradient}`}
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
                        <p className="truncate font-display text-sm font-bold text-slate-900">
                          {place.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500">
                          {place.rating && (
                            <span className="inline-flex items-center gap-0.5 font-bold text-amber-700">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {place.rating.toFixed(1)}
                            </span>
                          )}
                          <span className="font-semibold text-sky-700">
                            {place.category}
                          </span>
                          <span>•</span>
                          <span>{place.area}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => addPlaceToActiveDay(place.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        alreadyInDay
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300'
                          : 'bg-sky-600 text-white hover:bg-sky-700'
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

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
              <span className="text-slate-500">
                Day {activeDay}: <strong>{dayStops.length}</strong> stops
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-xl bg-slate-950 px-4 py-2 font-bold text-white"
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
                  Custom Day {activeDay} • #
                  {dayStops.findIndex((s) => s.uid === activeStop.uid) + 1}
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
