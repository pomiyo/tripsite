import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Car,
  Check,
  Clock,
  Copy,
  Download,
  Footprints,
  GripVertical,
  Link2,
  List,
  Map as MapIcon,
  MapPin,
  MessageSquareText,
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
import { LeafletMap, MapStopMarker, RouteLineSpec } from './LeafletMap';
import { PlaceDetailCard } from './PlaceDetailCard';

interface CustomItineraryBuilderProps {
  plan: CustomPlan;
  onChangePlan: (next: CustomPlan) => void;
  isViewingShared: boolean;
  onSaveSharedToDevice: () => void;
  onDismissShared: () => void;
  travelers: number;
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
}) => {
  const [activeDay, setActiveDay] = useState<TripDay>(1);
  const [selectedStopUid, setSelectedStopUid] = useState<string | null>(null);
  const [startedBlank, setStartedBlank] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [fitTrigger, setFitTrigger] = useState<string>('custom-1-0');

  // Add a Place Modal state
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [pickerCategory, setPickerCategory] = useState<CategoryFilter>('All');
  const [pickerSearch, setPickerSearch] = useState<string>('');

  // Drag & Drop state (desktop)
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Toast / Copy feedback state
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedChat, setCopiedChat] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const dayStops = plan[activeDay];
  const emptyAll = isCustomPlanEmpty(plan);
  const totalStops = countCustomStops(plan);

  // Keep selectedStopUid valid when stops change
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
        color: isSea ? '#0284c7' : DAY_META[activeDay].themeColor,
        label: `${leg.estimate.distanceText} • ${leg.estimate.durationText}`,
      });
    }
    return lines;
  }, [dayStops, routeStats, activeDay]);

  // Filtered places for the "Add a Place" modal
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

  // Mutation helpers
  const addPlaceToActiveDay = (placeId: string) => {
    const newStop: CustomStop = {
      uid: makeStopUid(),
      placeId,
    };
    const next: CustomPlan = {
      ...plan,
      [activeDay]: [...plan[activeDay], newStop],
    };
    onChangePlan(next);
    setSelectedStopUid(newStop.uid);
    setFitTrigger(`add-${activeDay}-${Date.now()}`);
  };

  const removeStop = (uid: string) => {
    const next: CustomPlan = {
      ...plan,
      [activeDay]: plan[activeDay].filter((s) => s.uid !== uid),
    };
    onChangePlan(next);
  };

  const reorderStop = (fromIdx: number, toIdx: number) => {
    if (
      toIdx < 0 ||
      toIdx >= dayStops.length ||
      fromIdx === toIdx
    )
      return;
    const copy = [...dayStops];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    onChangePlan({
      ...plan,
      [activeDay]: copy,
    });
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
    const url = buildShareableCustomPlanUrl(plan);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      window.prompt('Copy your shareable custom itinerary link:', url);
    }
  };

  const handleCopyChatSummary = async () => {
    const text = formatCustomPlanForChat(plan, travelers);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedChat(true);
      setTimeout(() => setCopiedChat(false), 2400);
    } catch {
      window.prompt('Copy for Messenger / Group Chat:', text);
    }
  };

  const handleCopyRecommended = () => {
    const rec = buildRecommendedCustomPlan();
    onChangePlan(rec);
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
    if (routeStats.totalRoadKm > 0) {
      parts.push(`${routeStats.totalRoadKm.toFixed(1)} km road`);
    }
    if (routeStats.totalSeaKm > 0) {
      parts.push(`${routeStats.totalSeaKm.toFixed(1)} km sea`);
    }
    return parts.length > 0 ? parts.join(' + ') : '0 km';
  }, [routeStats]);

  return (
    <div className="space-y-4">
      {/* SHARED LINK BANNER */}
      {isViewingShared && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
              <Download className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-950">
                Viewing shared group itinerary — Save to My Device
              </p>
              <p className="text-xs text-amber-900/80">
                Save this plan to your browser to keep it locally, or tweak any
                stop and share back an updated link.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveSharedToDevice}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
            >
              <Check className="h-3.5 w-3.5" />
              Save to My Device
            </button>
            <button
              type="button"
              onClick={onDismissShared}
              className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-50"
            >
              Use My Saved Plan
            </button>
          </div>
        </div>
      )}

      {/* QUICK-START EMPTY STATE (when all 3 days are empty & not started blank) */}
      {emptyAll && !startedBlank ? (
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-xs sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-semibold text-slate-900">
            Build Your Group’s Custom Bantayan Plan
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Pick from all 37 verified Santa Fe & Bantayan Center spots, reorder
            stops, see live daily routes & fees, and share one link with your
            group—saved right in your browser with no login needed.
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleCopyRecommended}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 sm:w-auto"
            >
              <Copy className="h-4 w-4" />
              Copy Recommended Plan to Edit
            </button>
            <button
              type="button"
              onClick={() => {
                setStartedBlank(true);
                setPickerOpen(true);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-100 sm:w-auto"
            >
              <Plus className="h-4 w-4 text-sky-700" />
              Start Blank
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Tip: You can also browse the <strong>Places & Map</strong> tab and
            tap <strong>+ Add to Trip</strong> on any beach, restaurant, cafe,
            or resort!
          </p>
        </div>
      ) : (
        <>
          {/* TOP BAR: Day Tabs + Share/Chat/Reset Actions */}
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 shadow-xs">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Day Sub-tabs */}
              <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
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
                      className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-xs font-bold transition sm:min-w-[148px] ${
                        active
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                      }`}
                    >
                      <span className="truncate">{DAY_META[d].shortLabel}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-white text-slate-600'
                        }`}
                      >
                        {plan[d].length}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons: Copy Share Link, Copy for Chat, Reset */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  disabled={totalStops === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-45"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Share Link Copied!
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/75 px-3.5 py-2 text-xs font-bold text-sky-900 transition hover:bg-sky-100/80 disabled:opacity-45"
                >
                  {copiedChat ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copied for Chat!
                    </>
                  ) : (
                    <>
                      <MessageSquareText className="h-3.5 w-3.5 text-sky-700" />
                      Copy for Group Chat
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyRecommended}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  title="Replace custom plan with the Recommended 3-Day Plan"
                >
                  <Copy className="h-3.5 w-3.5 text-sky-700" />
                  <span className="hidden sm:inline">Load Recommended</span>
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100/70"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-2 py-1 text-xs">
                    <span className="font-semibold text-rose-900">Clear?</span>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-lg bg-rose-600 px-2 py-1 font-bold text-white"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-600"
                    >
                      No
                    </button>
                  </div>
                )}

                {/* Mobile Plan / Map Toggle */}
                <div className="ml-auto flex rounded-xl bg-slate-100 p-1 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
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
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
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
          </div>

          {/* SPLIT-VIEW BODY */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
            {/* LEFT COLUMN: Editable Day Stops + Add a Place + Fee Subtotal */}
            <div
              className={`space-y-3 lg:col-span-5 lg:block lg:max-h-[calc(100vh-240px)] lg:overflow-y-auto lg:pr-1.5 coastal-scroll ${
                mobileView === 'list' ? 'block' : 'hidden'
              }`}
            >
              {/* Day Route Distance Header + Add a Place button */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200/70 bg-sky-50/55 px-4 py-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
                    {DAY_META[activeDay].dateLabel}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-semibold text-slate-800">
                    <span className="inline-flex items-center gap-1">
                      <Route className="h-3.5 w-3.5 text-sky-700" />
                      Total: {totalDistanceLabel}
                    </span>
                    {routeStats.totalMinutes > 0 && (
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Clock className="h-3.5 w-3.5 text-sky-700" />
                        ~{routeStats.totalMinutes} min travel
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add a Place
                </button>
              </div>

              {/* Empty Day Prompt */}
              {dayStops.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-6 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No stops on {DAY_META[activeDay].shortLabel} yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Tap <strong>Add a Place</strong> above to pick beaches,
                    restaurants, cafes, bars, or resorts.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-sky-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add First Stop to Day {activeDay}
                  </button>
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
                        {/* Leg-by-leg distance / travel time connector */}
                        {prevLeg && (
                          <div className="ml-5 flex items-center gap-2 border-l-2 border-dashed border-sky-300/80 py-0.5 pl-4">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200/70">
                              <LegIcon className="h-3 w-3" />
                              {prevLeg.estimate.isSamePoint
                                ? 'Same location (0 m)'
                                : `${prevLeg.estimate.distanceText} • ${prevLeg.estimate.durationText}`}
                            </span>
                          </div>
                        )}

                        {/* Stop Card (draggable on desktop + Up/Down buttons for mobile) */}
                        <div
                          draggable
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragOverIndex(idx);
                          }}
                          onDrop={() => {
                            if (dragIndex !== null && dragIndex !== idx) {
                              reorderStop(dragIndex, idx);
                            }
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          onDragEnd={() => {
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          onClick={() => {
                            setSelectedStopUid(stop.uid);
                          }}
                          className={`rounded-2xl border p-3.5 transition-all ${
                            isSelected
                              ? 'border-sky-500 bg-white shadow-md ring-2 ring-sky-600/15'
                              : 'border-slate-200/85 bg-white/95 hover:border-sky-300'
                          } ${
                            dragOverIndex === idx && dragIndex !== idx
                              ? 'ring-2 ring-amber-400'
                              : ''
                          }`}
                        >
                          {/* Top row: Drag/Number + Name + Controls */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-start gap-2.5">
                              <div className="flex items-center gap-1 pt-0.5">
                                <GripVertical className="hidden h-4 w-4 cursor-grab text-slate-300 lg:block" />
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white">
                                  {idx + 1}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedStopUid(stop.uid);
                                    setMobileSheetOpen(true);
                                  }}
                                  className="text-left font-display text-base font-semibold leading-snug text-slate-900 hover:text-sky-600"
                                >
                                  {place.name}
                                </button>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                                  <span className="font-medium text-sky-700">
                                    {place.category}
                                  </span>
                                  <span>•</span>
                                  <span>{place.feeShort}</span>
                                  <span>•</span>
                                  <span className="truncate">{place.area}</span>
                                </div>
                              </div>
                            </div>

                            {/* Reorder Up/Down + Move Day + Remove */}
                            <div
                              className="flex shrink-0 items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => reorderStop(idx, idx - 1)}
                                disabled={idx === 0}
                                aria-label="Move stop up"
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => reorderStop(idx, idx + 1)}
                                disabled={idx === dayStops.length - 1}
                                aria-label="Move stop down"
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <select
                                value={activeDay}
                                onChange={(e) =>
                                  moveStopToDay(
                                    stop.uid,
                                    Number(e.target.value) as TripDay
                                  )
                                }
                                aria-label="Move stop to another day"
                                className="h-7 rounded-lg border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-semibold text-slate-700 outline-none"
                              >
                                <option value={1}>D1</option>
                                <option value={2}>D2</option>
                                <option value={3}>D3</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => removeStop(stop.uid)}
                                aria-label="Remove stop"
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 transition hover:bg-rose-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Optional Time & Custom Note Inputs */}
                          <div
                            className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="relative sm:col-span-4">
                              <Clock className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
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
                                placeholder="Time (e.g. 9:00 AM)"
                                aria-label="Stop time"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-7 pr-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
                              />
                            </div>
                            <div className="relative sm:col-span-8">
                              <StickyNote className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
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
                                placeholder="Note (e.g. Lunch stop, Sunset photos)"
                                aria-label="Custom stop note"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-7 pr-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
                              />
                            </div>
                          </div>

                          {/* Auto-Surfaced Warnings */}
                          {warnings.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {warnings.map((w, wi) => (
                                <span
                                  key={wi}
                                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold ring-1 ${
                                    w.severity === 'danger'
                                      ? 'bg-rose-50 text-rose-800 ring-rose-200/80'
                                      : 'bg-amber-50 text-amber-900 ring-amber-200/80'
                                  }`}
                                >
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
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

              {/* Entrance & Activity Fees Subtotal Card (across entire 3-day custom plan) */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                      <Ticket className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                        Custom Plan Activity Subtotal ({travelers} Pax)
                      </p>
                      <h3 className="text-sm font-bold text-slate-900">
                        Est. Entrance & Activity Fees
                      </h3>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg font-bold text-sky-600">
                      {feesSummary.items.length > 0
                        ? `${fmtRange(feesSummary.perPaxMin, feesSummary.perPaxMax)}/pax`
                        : '₱0'}
                    </p>
                    {feesSummary.items.length > 0 && (
                      <p className="text-[11px] font-medium text-slate-500">
                        {fmtRange(feesSummary.groupMin, feesSummary.groupMax)}{' '}
                        group
                      </p>
                    )}
                  </div>
                </div>

                {feesSummary.items.length > 0 ? (
                  <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 text-xs">
                    {feesSummary.items.map((item) => (
                      <li
                        key={item.placeId}
                        className="flex items-center justify-between gap-2 text-slate-600"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-800">
                            {item.name}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            {item.feeNote}
                          </span>
                        </div>
                        <span className="shrink-0 font-semibold text-slate-800">
                          {fmtRange(item.groupMin, item.groupMax)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    All currently selected stops are free-entry beaches, food
                    spots, or sightseeing stops (pay-per-order for meals/drinks).
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Live Route Map + Selected Stop Detail */}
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
                    activePlaceId={activeStop?.placeId ?? null}
                    routes={routeLines}
                    onSelectPlace={(placeId) => {
                      const found = dayStops.find((s) => s.placeId === placeId);
                      if (found) {
                        setSelectedStopUid(found.uid);
                        setMobileSheetOpen(true);
                      }
                    }}
                    fitAllTrigger={fitTrigger}
                  />

                  {/* Floating Day Route Summary */}
                  <div className="pointer-events-none absolute left-3 top-3 z-[400] max-w-[78%] rounded-xl border border-white/80 bg-white/95 px-3 py-2 shadow-md backdrop-blur-sm">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
                      Custom {DAY_META[activeDay].shortLabel} • {dayStops.length}{' '}
                      Stop{dayStops.length === 1 ? '' : 's'} •{' '}
                      {totalDistanceLabel}
                    </p>
                    <p className="truncate text-xs font-bold text-slate-900">
                      {activePlace
                        ? `#${
                            dayStops.findIndex((s) => s.uid === activeStop?.uid) +
                            1
                          }: ${activePlace.name}`
                        : 'Add stops to see your custom route'}
                    </p>
                  </div>

                  {dayStops.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFitTrigger(`custom-${activeDay}-${Date.now()}`)
                      }
                      className="absolute bottom-3 right-3 z-[400] inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-md ring-1 ring-slate-200 transition hover:bg-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-sky-700" />
                      Fit Day {activeDay}
                    </button>
                  )}

                  {activePlace && (
                    <button
                      type="button"
                      onClick={() => setMobileSheetOpen(true)}
                      className="absolute bottom-3 left-3 z-[400] flex items-center gap-2 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg lg:hidden"
                    >
                      Details: {activePlace.name}
                    </button>
                  )}
                </div>

                {/* Desktop Detail Panel */}
                <div className="hidden max-h-[430px] overflow-y-auto border-t border-slate-200/80 p-5 lg:block coastal-scroll">
                  {activePlace && activeStop ? (
                    <PlaceDetailCard
                      place={activePlace}
                      extraHeaderBadge={
                        <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          Custom Day {activeDay} • Stop #
                          {dayStops.findIndex((s) => s.uid === activeStop.uid) +
                            1}
                          {activeStop.time ? ` (${activeStop.time})` : ''}
                        </span>
                      }
                    />
                  ) : (
                    <div className="py-10 text-center text-sm text-slate-500">
                      <MapPin className="mx-auto mb-2 h-6 w-6 text-sky-700/60" />
                      Add stops to <strong>Day {activeDay}</strong> to inspect
                      photos, hours, fees, and Google Maps links here.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* SEARCHABLE "ADD A PLACE" MODAL */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                  Add to {DAY_META[activeDay].shortLabel}
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Pick from 37 Verified Bantayan Spots
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close place picker"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search & Category Pills */}
            <div className="space-y-2.5 border-b border-slate-100 px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search places (e.g., Ruins, Virgin Island, Burrito, Cafe)..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
                />
                {pickerSearch && (
                  <button
                    type="button"
                    onClick={() => setPickerSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 coastal-scroll">
                {PLACE_CATEGORIES.map((cat) => {
                  const active = pickerCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPickerCategory(cat)}
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Results List */}
            <div className="flex-1 space-y-2 overflow-y-auto p-4 coastal-scroll">
              {pickerPlaces.map((place) => {
                const alreadyInDay = dayStops.some(
                  (s) => s.placeId === place.id
                );
                const photo = place.photos[0];
                return (
                  <div
                    key={place.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-2.5 transition hover:border-sky-300 hover:bg-white"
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
                        <p className="truncate font-display text-sm font-semibold text-slate-900">
                          {place.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                          {place.rating && (
                            <span className="inline-flex items-center gap-0.5 font-bold text-amber-800">
                              <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                              {place.rating.toFixed(1)}
                            </span>
                          )}
                          <span className="font-medium text-sky-700">
                            {place.category}
                          </span>
                          <span>•</span>
                          <span>{place.area}</span>
                          <span>•</span>
                          <span>{place.feeShort}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => addPlaceToActiveDay(place.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        alreadyInDay
                          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100'
                          : 'bg-sky-600 text-white hover:bg-sky-700'
                      }`}
                    >
                      {alreadyInDay ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Added (+1)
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
                Day {activeDay} now has{' '}
                <strong className="text-slate-900">{dayStops.length}</strong>{' '}
                stop{dayStops.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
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
                  Custom Day {activeDay} • Stop #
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
