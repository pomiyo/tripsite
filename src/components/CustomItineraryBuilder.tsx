import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Loader2,
  Map as MapIcon,
  MapPin,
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
import { PLACE_CATEGORIES, PLACES } from '../data/places';
import {
  CategoryFilter,
  CustomPlaceData,
  CustomPlan,
  CustomStop,
  Place,
  PlaceCategory,
  TripDay,
} from '../types';
import {
  analyzeLocationInput,
  AREA_ANCHORS,
  findPlaceOnBantayanMap,
  hasStopCoords,
  isWithinBantayan,
  loadSavedCustomPlaces,
  LocationInputKind,
  OsmSearchHit,
  resolveShortMapsUrl,
  resolveStopPlace,
  saveCustomPlacesList,
  SavedCustomPlace,
} from '../utils/customPlace';
import {
  buildFullIslandCustomPlan,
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
import { MiniPinPickerMap } from './MiniPinPickerMap';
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
  const [pickerTab, setPickerTab] = useState<'verified' | 'custom'>('verified');
  const [pickerCategory, setPickerCategory] = useState<CategoryFilter>('All');
  const [pickerSearch, setPickerSearch] = useState<string>('');

  // Reusable user-created custom places (saved on device)
  const [savedCustomPlaces, setSavedCustomPlaces] = useState<
    SavedCustomPlace[]
  >(loadSavedCustomPlaces);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] =
    useState<PlaceCategory>('Food & Eats');
  const [customArea, setCustomArea] = useState<Place['area']>('Santa Fe');
  const [customHours, setCustomHours] = useState('');
  const [customFee, setCustomFee] = useState('');
  const [customLocationInput, setCustomLocationInput] = useState('');
  const [customCoords, setCustomCoords] = useState<{
    lat: number;
    lng: number;
    label: string;
    isOnBantayan: boolean;
    isApproxViewport?: boolean;
  } | null>(null);
  const [customMapsUrl, setCustomMapsUrl] = useState<string | undefined>(
    undefined
  );
  const [customTime, setCustomTime] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [osmSearching, setOsmSearching] = useState(false);
  const [osmHits, setOsmHits] = useState<OsmSearchHit[]>([]);
  const [osmNotice, setOsmNotice] = useState<string | null>(null);
  const [locationInputKind, setLocationInputKind] =
    useState<LocationInputKind>('empty');
  const [resolvingShortLink, setResolvingShortLink] = useState<boolean>(false);
  const [shortLinkStatus, setShortLinkStatus] = useState<string | null>(null);
  const shortLinkReqIdRef = useRef<number>(0);
  const pinEditReqIdRef = useRef<number>(0);
  const [showMiniMap, setShowMiniMap] = useState<boolean>(true);

  // Quick "Set / Edit Map Pin" modal for any existing custom stop in the itinerary
  const [pinEditStopUid, setPinEditStopUid] = useState<string | null>(null);
  const [pinEditUrlInput, setPinEditUrlInput] = useState<string>('');
  const [pinEditUrlKind, setPinEditUrlKind] =
    useState<LocationInputKind>('empty');
  const [pinEditResolving, setPinEditResolving] = useState<boolean>(false);
  const [pinEditCoords, setPinEditCoords] = useState<{
    lat: number;
    lng: number;
    isOnBantayan: boolean;
    isApproxViewport?: boolean;
  } | null>(null);
  const [pinEditMapsUrl, setPinEditMapsUrl] = useState<string | undefined>(
    undefined
  );
  const [pinEditSearching, setPinEditSearching] = useState(false);
  const [pinEditHits, setPinEditHits] = useState<OsmSearchHit[]>([]);
  const [pinEditNotice, setPinEditNotice] = useState<string | null>(null);

  useEffect(() => {
    saveCustomPlacesList(savedCustomPlaces);
  }, [savedCustomPlaces]);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedChat, setCopiedChat] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const dayStops = plan[activeDay];
  const emptyAll = isCustomPlanEmpty(plan);
  const totalStops = countCustomStops(plan);

  useEffect(() => {
    if (!pickerOpen && !pinEditStopUid && !mobileSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPickerOpen(false);
        setPinEditStopUid(null);
        setMobileSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerOpen, pinEditStopUid, mobileSheetOpen]);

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
  const activePlace = activeStop ? resolveStopPlace(activeStop) : null;

  const routeStats = useMemo(() => computeDayRouteStats(dayStops), [dayStops]);
  const feesSummary = useMemo(
    () => estimateCustomPlanFees(plan, travelers),
    [plan, travelers]
  );

  const mapMarkers: MapStopMarker[] = useMemo(() => {
    return dayStops
      .map((stop, idx) => {
        if (!hasStopCoords(stop)) return null;
        const place = resolveStopPlace(stop);
        if (!place) return null;
        return {
          // Key by unique stop.uid so duplicate stops in the same day stay independently selectable
          place: { ...place, id: stop.uid },
          badgeText: String(idx + 1),
          subtitle: stop.time || stop.note || place.feeShort,
        } as MapStopMarker;
      })
      .filter((m): m is MapStopMarker => m !== null);
  }, [dayStops]);

  const routeLines: RouteLineSpec[] = useMemo(() => {
    const lines: RouteLineSpec[] = [];
    for (let i = 0; i < dayStops.length - 1; i++) {
      const leg = routeStats.legs[i];
      if (!leg || leg.estimate.isSamePoint) continue;
      const p1 = resolveStopPlace(dayStops[i]);
      const p2 = resolveStopPlace(dayStops[i + 1]);
      if (!p1 || !p2) continue;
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

  const addCustomPlaceStop = (
    data: CustomPlaceData,
    opts?: { time?: string; note?: string; saveForReuse?: boolean }
  ) => {
    const uid = makeStopUid();
    const newStop: CustomStop = {
      uid,
      placeId: `custom:${uid}`,
      customPlace: data,
      time: opts?.time?.trim() || undefined,
      note: opts?.note?.trim() || undefined,
    };
    onChangePlan({ ...plan, [activeDay]: [...plan[activeDay], newStop] });
    setSelectedStopUid(uid);
    setFitTrigger(`add-custom-${activeDay}-${Date.now()}`);

    if (opts?.saveForReuse) {
      setSavedCustomPlaces((prev) => {
        const exists = prev.some(
          (p) => p.name.toLowerCase() === data.name.toLowerCase()
        );
        if (exists) return prev;
        return [
          { ...data, id: `saved-${Date.now()}`, createdAt: Date.now() },
          ...prev,
        ];
      });
    }
  };

  const handleLocationInputChange = (val: string) => {
    setCustomLocationInput(val);
    setOsmNotice(null);
    setShortLinkStatus(null);
    const analysis = analyzeLocationInput(val);
    setLocationInputKind(analysis.kind);

    if (analysis.extractedName && !customName.trim()) {
      setCustomName(analysis.extractedName);
    }

    if (analysis.kind === 'coords' && analysis.coords) {
      const parsed = analysis.coords;
      const isApprox = parsed.precision === 'viewport';
      setCustomCoords({
        lat: parsed.lat,
        lng: parsed.lng,
        label: !parsed.isOnBantayan
          ? `Coordinates outside Bantayan (${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)})`
          : isApprox
          ? `Approx. map center (${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)})`
          : `Exact pin detected (${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)})`,
        isOnBantayan: parsed.isOnBantayan,
        isApproxViewport: isApprox,
      });
      if (parsed.googleMapsUrl) setCustomMapsUrl(parsed.googleMapsUrl);
      setShowMiniMap(true);
      setOsmHits([]);
      return;
    }

    if (analysis.kind === 'empty') {
      setCustomCoords(null);
      setCustomMapsUrl(undefined);
      return;
    }

    if (analysis.googleMapsUrl) {
      setCustomMapsUrl(analysis.googleMapsUrl);
    }

    if (
      analysis.kind === 'short_gmaps' ||
      analysis.kind === 'gmaps_no_coords'
    ) {
      setCustomCoords(null);
      setShowMiniMap(true);
    }

    // Automatically expand shortened Google Maps share links (maps.app.goo.gl / goo.gl/maps)
    if (analysis.kind === 'short_gmaps' && analysis.googleMapsUrl) {
      const targetUrl = analysis.googleMapsUrl;
      const reqId = ++shortLinkReqIdRef.current;
      setResolvingShortLink(true);
      resolveShortMapsUrl(targetUrl).then(async (res) => {
        if (reqId !== shortLinkReqIdRef.current) return;
        setResolvingShortLink(false);

        if (res.resolvedUrl) {
          setCustomMapsUrl(res.resolvedUrl);
        }
        if (res.analysis?.extractedName) {
          const extracted = res.analysis.extractedName;
          setCustomName((prev) => (prev.trim() ? prev : extracted));
        }

        if (res.ok && res.analysis?.coords) {
          const parsed = res.analysis.coords;
          const isApprox = parsed.precision === 'viewport';
          setLocationInputKind('coords');
          setCustomCoords({
            lat: parsed.lat,
            lng: parsed.lng,
            label: !parsed.isOnBantayan
              ? `Short link expanded — outside Bantayan (${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)})`
              : isApprox
              ? `Short link expanded — approx. center (${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)})`
              : `Short link expanded — exact pin (${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)})`,
            isOnBantayan: parsed.isOnBantayan,
            isApproxViewport: isApprox,
          });
          setShortLinkStatus(null);
          return;
        }

        // Fallback: if Google's redirect gave us a place name without GPS coords, try OSM search
        const fallbackName = res.analysis?.extractedName || customName.trim();
        if (fallbackName && navigator.onLine) {
          try {
            const hits = await findPlaceOnBantayanMap(fallbackName);
            if (hits.length === 1) {
              setLocationInputKind('coords');
              setCustomCoords({
                lat: hits[0].lat,
                lng: hits[0].lng,
                label: `Matched on map: ${hits[0].displayName.split(',').slice(0, 2).join(', ')}`,
                isOnBantayan: isWithinBantayan(hits[0].lat, hits[0].lng),
              });
              return;
            } else if (hits.length > 1) {
              setOsmHits(hits);
            }
          } catch {
            // Fall through to manual mini-map hint
          }
        }

        if (res.reason === 'offline') {
          setShortLinkStatus(
            'You are offline — short links cannot expand without internet. Tap the spot on the map below.'
          );
        } else if (res.reason === 'rate_limited') {
          setShortLinkStatus(
            'Short-link expander hit its hourly free limit. Open the link in Chrome/Safari and paste the full URL, or tap the map below.'
          );
        } else {
          setShortLinkStatus(
            'Google did not include GPS coordinates in this short share link. Your link is saved — just tap the spot on the map below.'
          );
        }
      });
    }
  };

  const openPinEditorForStop = (stop: CustomStop) => {
    if (!stop.customPlace) return;
    setPinEditStopUid(stop.uid);
    setPinEditUrlInput(stop.customPlace.googleMapsUrl || '');
    setPinEditMapsUrl(stop.customPlace.googleMapsUrl);
    setPinEditUrlKind(
      stop.customPlace.googleMapsUrl
        ? analyzeLocationInput(stop.customPlace.googleMapsUrl).kind
        : 'empty'
    );
    if (
      typeof stop.customPlace.lat === 'number' &&
      typeof stop.customPlace.lng === 'number'
    ) {
      setPinEditCoords({
        lat: stop.customPlace.lat,
        lng: stop.customPlace.lng,
        isOnBantayan: isWithinBantayan(
          stop.customPlace.lat,
          stop.customPlace.lng
        ),
      });
    } else {
      setPinEditCoords(null);
    }
    setPinEditHits([]);
    setPinEditNotice(null);
  };

  const handlePinEditUrlChange = (val: string) => {
    setPinEditUrlInput(val);
    setPinEditNotice(null);
    const analysis = analyzeLocationInput(val);
    setPinEditUrlKind(analysis.kind);

    if (analysis.kind === 'coords' && analysis.coords) {
      setPinEditCoords({
        lat: analysis.coords.lat,
        lng: analysis.coords.lng,
        isOnBantayan: analysis.coords.isOnBantayan,
        isApproxViewport: analysis.coords.precision === 'viewport',
      });
      if (analysis.coords.googleMapsUrl) {
        setPinEditMapsUrl(analysis.coords.googleMapsUrl);
      }
      setPinEditHits([]);
    } else if (analysis.googleMapsUrl) {
      setPinEditMapsUrl(analysis.googleMapsUrl);
    }

    if (analysis.kind === 'short_gmaps' && analysis.googleMapsUrl) {
      const reqId = ++pinEditReqIdRef.current;
      setPinEditResolving(true);
      resolveShortMapsUrl(analysis.googleMapsUrl).then((res) => {
        if (reqId !== pinEditReqIdRef.current) return;
        setPinEditResolving(false);
        if (res.resolvedUrl) setPinEditMapsUrl(res.resolvedUrl);
        if (res.ok && res.analysis?.coords) {
          setPinEditUrlKind('coords');
          setPinEditCoords({
            lat: res.analysis.coords.lat,
            lng: res.analysis.coords.lng,
            isOnBantayan: res.analysis.coords.isOnBantayan,
            isApproxViewport: res.analysis.coords.precision === 'viewport',
          });
          setPinEditNotice(null);
        } else if (res.reason === 'rate_limited') {
          setPinEditNotice(
            'Short-link expander reached its free hourly limit — tap the spot on the map below or paste the full URL.'
          );
        } else if (res.reason === 'offline') {
          setPinEditNotice(
            'Offline right now — tap the spot directly on the map below.'
          );
        } else {
          setPinEditNotice(
            'Google did not include GPS coordinates in this short link — tap the exact spot on the map below.'
          );
        }
      });
    }
  };

  const handlePinEditFindOnMap = async (placeName: string) => {
    const q = placeName.trim();
    if (!q) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setPinEditNotice(
        'Offline right now — tap the spot directly on the map below or pick a quick area pin.'
      );
      return;
    }
    setPinEditSearching(true);
    setPinEditNotice(null);
    setPinEditHits([]);
    try {
      const hits = await findPlaceOnBantayanMap(q);
      if (hits.length === 0) {
        setPinEditNotice(
          'Not listed on OpenStreetMap — simply tap the exact spot on the map below.'
        );
      } else if (hits.length === 1) {
        setPinEditCoords({
          lat: hits[0].lat,
          lng: hits[0].lng,
          isOnBantayan: isWithinBantayan(hits[0].lat, hits[0].lng),
        });
      } else {
        setPinEditHits(hits);
      }
    } catch {
      setPinEditNotice('Could not reach map search — tap the map below to pin.');
    } finally {
      setPinEditSearching(false);
    }
  };

  const handleSavePinEdit = () => {
    if (!pinEditStopUid || !pinEditCoords) return;
    const targetStop = dayStops.find((s) => s.uid === pinEditStopUid);
    if (!targetStop || !targetStop.customPlace) return;

    const updatedCustomPlace: CustomPlaceData = {
      ...targetStop.customPlace,
      lat: pinEditCoords.lat,
      lng: pinEditCoords.lng,
      googleMapsUrl: pinEditMapsUrl || targetStop.customPlace.googleMapsUrl,
    };

    onChangePlan({
      ...plan,
      [activeDay]: dayStops.map((s) =>
        s.uid === pinEditStopUid
          ? { ...s, customPlace: updatedCustomPlace }
          : s
      ),
    });

    // Also update matching saved custom place so future reuse stays pinned
    setSavedCustomPlaces((prev) =>
      prev.map((sp) =>
        sp.name.toLowerCase() === updatedCustomPlace.name.toLowerCase()
          ? {
              ...sp,
              lat: updatedCustomPlace.lat,
              lng: updatedCustomPlace.lng,
              googleMapsUrl: updatedCustomPlace.googleMapsUrl,
            }
          : sp
      )
    );

    setSelectedStopUid(pinEditStopUid);
    setFitTrigger(`pin-edit-${activeDay}-${Date.now()}`);
    setPinEditStopUid(null);
  };

  const handleFindOnMap = async () => {
    const query = customName.trim() || customLocationInput.trim();
    if (!query) {
      setOsmNotice('Type a place name first, then tap Find on Map.');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setOsmNotice('Offline right now — pick a quick Santa Fe / Bantayan area pin below.');
      return;
    }
    setOsmSearching(true);
    setOsmNotice(null);
    setOsmHits([]);
    try {
      const hits = await findPlaceOnBantayanMap(query);
      if (hits.length === 0) {
        setOsmNotice(
          'No exact pin found on OpenStreetMap. Paste a Google Maps link or pick a quick area pin below.'
        );
      } else if (hits.length === 1) {
        setCustomCoords({
          lat: hits[0].lat,
          lng: hits[0].lng,
          label: hits[0].displayName.split(',').slice(0, 2).join(', '),
          isOnBantayan: true,
        });
      } else {
        setOsmHits(hits);
      }
    } catch {
      setOsmNotice('Could not reach map search — pick an area pin below.');
    } finally {
      setOsmSearching(false);
    }
  };

  const handleCreateCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    if (!trimmedName) return;
    const feeNum = parseFloat(customFee);
    const data: CustomPlaceData = {
      name: trimmedName,
      category: customCategory,
      area: customArea,
      hours: customHours.trim() || undefined,
      feePerPax: !Number.isNaN(feeNum) && feeNum > 0 ? Math.round(feeNum) : undefined,
      lat: customCoords?.lat,
      lng: customCoords?.lng,
      googleMapsUrl: customMapsUrl,
    };
    addCustomPlaceStop(data, {
      time: customTime,
      note: customNote,
      saveForReuse: true,
    });
    // Reset form & close modal
    shortLinkReqIdRef.current++;
    setResolvingShortLink(false);
    setShortLinkStatus(null);
    setCustomName('');
    setCustomHours('');
    setCustomFee('');
    setCustomLocationInput('');
    setLocationInputKind('empty');
    setCustomCoords(null);
    setCustomMapsUrl(undefined);
    setCustomTime('');
    setCustomNote('');
    setOsmHits([]);
    setOsmNotice(null);
    setPickerSearch('');
    setPickerOpen(false);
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

  const handleLoadFullIslandPreset = () => {
    onChangePlan(buildFullIslandCustomPlan());
    setStartedBlank(false);
    setActiveDay(2);
    setFitTrigger(`full-island-${Date.now()}`);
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
              Copy Recommended Plan (Santa Fe + Bantayan)
            </button>
            <button
              type="button"
              onClick={handleLoadFullIslandPreset}
              className="pharrell-yellow-pill inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition"
            >
              <Route className="h-3.5 w-3.5" />
              Load Full-Island Plan (with Madridejos)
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
                  const place = resolveStopPlace(stop);
                  if (!place) return null;
                  const isSelected = activeStop?.uid === stop.uid;
                  const prevLeg = idx > 0 ? routeStats.legs[idx - 1] : null;
                  const LegIcon = prevLeg
                    ? MODE_ICON[prevLeg.estimate.mode]
                    : Footprints;
                  const warnings = getAutoWarningsForPlace(place);
                  const hoursInfo = getPlaceHoursInfo(place);
                  const isPinned = hasStopCoords(stop);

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
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedStopUid(stop.uid);
                                    setDesktopDetailOpen(true);
                                    setMobileSheetOpen(true);
                                  }}
                                  className="truncate text-left text-[13.5px] font-semibold text-[#111315] hover:underline"
                                >
                                  {place.name}
                                </button>
                                {stop.customPlace && (
                                  <span className="rounded bg-[#ECD06F]/60 px-1.5 py-0.2 text-[9.5px] font-semibold text-[#000000]">
                                    Custom
                                  </span>
                                )}
                                {stop.customPlace && !isPinned && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openPinEditorForStop(stop);
                                    }}
                                    className="inline-flex items-center gap-0.5 rounded bg-[#FF9398]/85 px-1.5 py-0.5 text-[9.5px] font-bold text-[#000000] transition hover:bg-[#FF9398]"
                                  >
                                    <MapPin className="h-2.5 w-2.5" />
                                    Set map pin
                                  </button>
                                )}
                                {stop.customPlace && isPinned && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openPinEditorForStop(stop);
                                    }}
                                    title="Adjust map pin location"
                                    className="inline-flex items-center gap-0.5 rounded bg-black/6 px-1.5 py-0.5 text-[9.5px] font-medium text-[#4A4A4A] transition hover:bg-[#ECD06F]/60 hover:text-[#000000]"
                                  >
                                    <MapPin className="h-2.5 w-2.5" />
                                    Edit pin
                                  </button>
                                )}
                              </div>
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
          activePlaceId={activeStop?.uid ?? null}
          routes={routeLines}
          onSelectPlace={(stopUid) => {
            const found = dayStops.find((s) => s.uid === stopUid);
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

      {/* SEARCHABLE "ADD A PLACE" MODAL (Verified Spots + Any Custom Place) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="animate-panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-black/15 bg-white/94 shadow-2xl backdrop-blur-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header + Mode Tabs */}
            <div className="space-y-3 border-b border-black/8 px-5 py-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-[#000000]">
                    Add to Day {activeDay} · {formatDayShort(tripDates[activeDay])}
                  </p>
                  <h3 className="font-editorial text-2xl text-[#000000]">
                    {pickerTab === 'verified'
                      ? `Pick from ${PLACES.length} Verified Spots`
                      : 'Add Any Custom Place'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#4A4A4A] hover:bg-black/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#000000] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setPickerTab('verified')}
                  className={`rounded-md px-3 py-1.5 transition ${
                    pickerTab === 'verified'
                      ? 'bg-[#ECD06F] text-[#000000]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  Verified Spots ({PLACES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTab('custom')}
                  className={`inline-flex items-center justify-center gap-1 rounded-md px-3 py-1.5 transition ${
                    pickerTab === 'custom'
                      ? 'bg-[#FF9398] text-[#000000]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Custom Place
                </button>
              </div>
            </div>

            {pickerTab === 'verified' ? (
              <>
                <div className="space-y-2.5 border-b border-black/8 px-5 py-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76736C]" />
                    <input
                      type="text"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      placeholder="Search places (e.g., Abtanan, Ruins, Virgin Island, Cafe)…"
                      autoFocus
                      className="w-full rounded-lg border border-black/12 bg-[#FAF8F3] py-2 pl-9 pr-8 text-xs text-[#000000] focus:border-[#000000] focus:bg-white focus:outline-none"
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
                            ? 'bg-[#000000] text-[#ECD06F]'
                            : 'text-[#4A4A4A] hover:bg-[#ECD06F]/30'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 divide-y divide-black/7 overflow-y-auto px-5 coastal-scroll">
                  {pickerPlaces.length === 0 && (
                    <div className="py-8 text-center">
                      <p className="text-xs text-[#4A4A4A]">
                        “{pickerSearch}” isn’t in the built-in list yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomName(pickerSearch.trim());
                          setPickerTab('custom');
                        }}
                        className="pharrell-yellow-pill mt-3 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add “{pickerSearch.trim() || 'New Place'}” as a Custom
                        Place
                      </button>
                    </div>
                  )}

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
                            <p className="truncate text-sm font-semibold text-[#000000]">
                              {place.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#4A4A4A]">
                              {place.rating && (
                                <span className="inline-flex items-center gap-0.5 font-semibold text-[#000000]">
                                  <Star className="h-2.5 w-2.5 fill-[#ECD06F] text-[#B59224]" />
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
                              ? 'bg-[#ECD06F]/60 text-[#000000] ring-1 ring-black/15'
                              : 'bg-[#000000] text-[#ECD06F] hover:bg-[#1f1f1f]'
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
              </>
            ) : (
              /* NEW CUSTOM PLACE FORM + SAVED CUSTOM PLACES */
              <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 coastal-scroll">
                <form onSubmit={handleCreateCustomSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#000000]">
                      Place or Establishment Name *
                    </label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g., My Resort, Hidden Seafood Grill, Secret Cafe"
                      required
                      autoFocus
                      className="mt-1 w-full rounded-lg border border-black/15 bg-[#FAF8F3] px-3 py-2 text-xs font-medium text-[#000000] focus:border-[#000000] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A4A4A]">
                        Category
                      </label>
                      <select
                        value={customCategory}
                        onChange={(e) =>
                          setCustomCategory(e.target.value as PlaceCategory)
                        }
                        className="mt-1 w-full rounded-lg border border-black/12 bg-white px-2.5 py-2 text-xs font-medium text-[#000000] focus:border-[#000000] focus:outline-none"
                      >
                        <option value="Food & Eats">Food &amp; Eats</option>
                        <option value="Cafes">Cafes</option>
                        <option value="Beaches">Beaches</option>
                        <option value="Bars & Nightlife">
                          Bars &amp; Nightlife
                        </option>
                        <option value="Resorts">Resorts</option>
                        <option value="Nature & Culture">
                          Nature &amp; Culture
                        </option>
                        <option value="Markets">Markets</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A4A4A]">
                        Area
                      </label>
                      <select
                        value={customArea}
                        onChange={(e) =>
                          setCustomArea(e.target.value as Place['area'])
                        }
                        className="mt-1 w-full rounded-lg border border-black/12 bg-white px-2.5 py-2 text-xs font-medium text-[#000000] focus:border-[#000000] focus:outline-none"
                      >
                        <option value="Santa Fe">Santa Fe</option>
                        <option value="Bantayan Center">Bantayan Town</option>
                        <option value="Madridejos">Madridejos (Lawis)</option>
                        <option value="Offshore Santa Fe">
                          Offshore Islands
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A4A4A]">
                        Opening–Closing Hours (optional)
                      </label>
                      <input
                        type="text"
                        value={customHours}
                        onChange={(e) => setCustomHours(e.target.value)}
                        placeholder="e.g., 10:00 AM – 10:00 PM"
                        className="mt-1 w-full rounded-lg border border-black/12 bg-[#FAF8F3] px-3 py-2 text-xs text-[#000000] focus:border-[#000000] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A4A4A]">
                        Est. Fee / Person ₱ (optional)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={customFee}
                        onChange={(e) => setCustomFee(e.target.value)}
                        placeholder="e.g., 100 or leave blank"
                        className="font-mono-num mt-1 w-full rounded-lg border border-black/12 bg-[#FAF8F3] px-3 py-2 text-xs text-[#000000] focus:border-[#000000] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Easy Map Pin Section */}
                  <div className="space-y-2.5 rounded-xl border border-black/10 bg-[#FAF8F3] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#000000]">
                        <MapPin className="h-3.5 w-3.5" />
                        Map Pin (required to show on map)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowMiniMap((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-md border border-black/15 bg-white px-2 py-1 text-[10.5px] font-semibold text-[#000000] hover:bg-[#ECD06F]/35"
                        >
                          <MapIcon className="h-3 w-3" />
                          {showMiniMap ? 'Hide Map' : 'Tap on Map'}
                        </button>
                        <button
                          type="button"
                          onClick={handleFindOnMap}
                          disabled={osmSearching}
                          className="inline-flex items-center gap-1 rounded-md bg-[#000000] px-2.5 py-1 text-[10.5px] font-semibold text-[#ECD06F] hover:bg-[#1f1f1f] disabled:opacity-50"
                        >
                          {osmSearching ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Search className="h-3 w-3" />
                          )}
                          Find on Map
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={customLocationInput}
                      onChange={(e) => handleLocationInputChange(e.target.value)}
                      placeholder="Paste any Google Maps link (short or full) or coordinates (11.1523, 123.8058)…"
                      className="w-full rounded-lg border border-black/12 bg-white px-3 py-2 text-xs text-[#000000] focus:border-[#000000] focus:outline-none"
                    />

                    {/* Auto-expanding short Google Maps link spinner */}
                    {resolvingShortLink && (
                      <p className="flex items-center gap-1.5 rounded-lg bg-[#ECD06F]/30 px-2.5 py-2 text-[11px] font-semibold text-[#000000]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Expanding short Google Maps link…
                      </p>
                    )}

                    {/* Short Google Maps share link fallback notice (only shown if expansion couldn't find coords) */}
                    {!resolvingShortLink &&
                      (locationInputKind === 'short_gmaps' ||
                        locationInputKind === 'gmaps_no_coords') &&
                      !customCoords && (
                        <div className="rounded-lg border border-[#FF9398] bg-[#FF9398]/18 p-2.5 text-[11px] leading-snug text-[#000000]">
                          <p className="flex items-center gap-1.5 font-bold">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#C81E37]" />
                            {locationInputKind === 'short_gmaps'
                              ? 'Could not read GPS pin from this short link'
                              : 'This Google Maps link has no GPS coordinates inside'}
                          </p>
                          <p className="mt-1 text-[#303030]">
                            {shortLinkStatus ||
                              'Your link is saved for the Google Maps button. Tap the spot on the map below, tap Find on Map, or open the link in Chrome/Safari and paste the full address bar URL.'}
                          </p>
                        </div>
                      )}

                    {/* Viewport-only Google Maps URL heads-up */}
                    {customCoords?.isApproxViewport && (
                      <div className="rounded-lg border border-[#ECD06F] bg-[#ECD06F]/28 p-2.5 text-[11px] leading-snug text-[#000000]">
                        <p className="flex items-center gap-1.5 font-bold">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#9A6B00]" />
                          This URL only contains the map screen center (@lat,lng)
                        </p>
                        <p className="mt-1 text-[#303030]">
                          If the pin below is offset from the actual building,
                          drag/tap the exact spot on the map below — or
                          right-click the red pin on Google Maps and paste its
                          coordinates (e.g. <code>11.1705, 123.7678</code>).
                        </p>
                      </div>
                    )}

                    {/* Interactive Tap-to-Pin Bantayan Mini Map */}
                    {showMiniMap && (
                      <MiniPinPickerMap
                        lat={customCoords?.lat ?? null}
                        lng={customCoords?.lng ?? null}
                        onPick={(lat, lng) => {
                          const onIsland = isWithinBantayan(lat, lng);
                          setCustomCoords({
                            lat,
                            lng,
                            label: onIsland
                              ? `Pinned on map (${lat.toFixed(4)}, ${lng.toFixed(4)})`
                              : `Pin outside Bantayan (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
                            isOnBantayan: onIsland,
                          });
                          setOsmHits([]);
                          setOsmNotice(null);
                        }}
                      />
                    )}

                    {/* Quick Area Pin Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10.5px]">
                      <span className="text-[#76736C]">Quick pin:</span>
                      {AREA_ANCHORS.map((anchor) => (
                        <button
                          key={anchor.id}
                          type="button"
                          onClick={() => {
                            setCustomArea(anchor.area);
                            setCustomCoords({
                              lat: anchor.lat,
                              lng: anchor.lng,
                              label: anchor.label,
                              isOnBantayan: true,
                            });
                            setOsmHits([]);
                            setOsmNotice(null);
                          }}
                          className={`rounded-md px-2 py-1 font-medium transition ${
                            customCoords?.label === anchor.label
                              ? 'bg-[#000000] text-[#ECD06F]'
                              : 'bg-white text-[#4A4A4A] ring-1 ring-black/10 hover:bg-[#ECD06F]/35 hover:text-[#000000]'
                          }`}
                        >
                          {anchor.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setCustomCoords(null);
                          setOsmHits([]);
                        }}
                        className={`rounded-md px-2 py-1 font-medium transition ${
                          !customCoords
                            ? 'bg-[#000000] text-[#ECD06F]'
                            : 'bg-white text-[#76736C] ring-1 ring-black/10 hover:text-[#000000]'
                        }`}
                      >
                        List only
                      </button>
                    </div>

                    {customCoords ? (
                      <p
                        className={`flex items-center gap-1.5 text-[11px] font-semibold ${
                          customCoords.isOnBantayan
                            ? 'text-[#157F53]'
                            : 'text-[#C81E37]'
                        }`}
                      >
                        {customCoords.isOnBantayan ? (
                          <Check className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>
                          {customCoords.isOnBantayan
                            ? `${customCoords.label} — will appear on route map`
                            : `${customCoords.label} — tap the Bantayan map above to correct`}
                        </span>
                      </p>
                    ) : (
                      <p className="text-[10.5px] text-[#76736C]">
                        No map pin selected yet — tap anywhere on the map above
                        or pick a Quick pin so this stop appears on your route
                        map.
                      </p>
                    )}

                    {osmNotice && (
                      <p className="text-[11px] text-[#4A4A4A]">{osmNotice}</p>
                    )}

                    {osmHits.length > 0 && (
                      <div className="divide-y divide-black/7 rounded-lg border border-black/10 bg-white">
                        {osmHits.map((hit, hi) => (
                          <button
                            key={hi}
                            type="button"
                            onClick={() => {
                              setCustomCoords({
                                lat: hit.lat,
                                lng: hit.lng,
                                label: hit.displayName
                                  .split(',')
                                  .slice(0, 2)
                                  .join(', '),
                                isOnBantayan: true,
                              });
                              setOsmHits([]);
                            }}
                            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[11px] hover:bg-[#ECD06F]/25"
                          >
                            <span className="truncate font-medium text-[#000000]">
                              {hit.displayName}
                            </span>
                            <span className="shrink-0 font-semibold text-[#000000]">
                              Use pin
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Optional Visit Time & Note */}
                  <div className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={customTime}
                      onChange={(e) => setCustomTime(e.target.value)}
                      placeholder="Visit time (e.g., 6:30 PM)"
                      className="col-span-5 rounded-lg border border-black/12 bg-[#FAF8F3] px-3 py-2 text-xs text-[#000000] focus:border-[#000000] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      placeholder="Short note (e.g., Seafood dinner)"
                      className="col-span-7 rounded-lg border border-black/12 bg-[#FAF8F3] px-3 py-2 text-xs text-[#000000] focus:border-[#000000] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#000000] px-4 py-2.5 text-xs font-semibold text-[#ECD06F] transition hover:bg-[#1f1f1f]"
                  >
                    <Plus className="h-4 w-4" />
                    Add to Day {activeDay} Itinerary
                  </button>
                </form>

                {/* Reusable Saved Custom Places */}
                {savedCustomPlaces.length > 0 && (
                  <div className="border-t border-black/8 pt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4A4A4A]">
                      Your Saved Custom Places ({savedCustomPlaces.length})
                    </p>
                    <div className="mt-2 divide-y divide-black/7">
                      {savedCustomPlaces.map((sp) => (
                        <div
                          key={sp.id}
                          className="flex items-center justify-between gap-2 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#000000]">
                              {sp.name}
                            </p>
                            <p className="text-[10.5px] text-[#76736C]">
                              {sp.category} · {sp.area}
                              {sp.hours ? ` · ${sp.hours}` : ''}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                addCustomPlaceStop(sp);
                                setPickerOpen(false);
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-[#ECD06F]/65 px-2.5 py-1 text-[11px] font-semibold text-[#000000] hover:bg-[#ECD06F]"
                            >
                              <Plus className="h-3 w-3" />
                              Add
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${sp.name}`}
                              onClick={() =>
                                setSavedCustomPlaces((prev) =>
                                  prev.filter((x) => x.id !== sp.id)
                                )
                              }
                              className="p-1 text-[#76736C] hover:text-[#C81E37]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-black/8 bg-[#FAF8F3] px-5 py-3 text-xs">
              <span className="text-[#4A4A4A]">
                Day {activeDay}:{' '}
                <strong className="text-[#000000]">{dayStops.length}</strong>{' '}
                stops
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg bg-[#000000] px-4 py-1.5 font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PIN EDITOR MODAL FOR EXISTING CUSTOM STOPS */}
      {pinEditStopUid && (() => {
        const target = dayStops.find((s) => s.uid === pinEditStopUid);
        if (!target || !target.customPlace) return null;
        return (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-md sm:items-center sm:p-4"
            onClick={() => setPinEditStopUid(null)}
          >
            <div
              className="animate-panel flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-black/15 bg-white/95 shadow-2xl backdrop-blur-2xl sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2 border-b border-black/8 px-5 py-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4A4A4A]">
                    Set Map Pin
                  </p>
                  <h3 className="font-editorial text-2xl text-[#000000]">
                    {target.customPlace.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPinEditStopUid(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#4A4A4A] hover:bg-black/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 overflow-y-auto px-5 py-4 coastal-scroll">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={pinEditUrlInput}
                    onChange={(e) => handlePinEditUrlChange(e.target.value)}
                    placeholder="Paste full Google Maps URL (@11.15...) or lat, lng…"
                    className="min-w-0 flex-1 rounded-lg border border-black/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#000000] focus:border-[#000000] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handlePinEditFindOnMap(target.customPlace!.name)
                    }
                    disabled={pinEditSearching}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#000000] px-3 py-2 text-[11px] font-semibold text-[#ECD06F] hover:bg-[#1f1f1f] disabled:opacity-50"
                  >
                    {pinEditSearching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Search className="h-3.5 w-3.5" />
                    )}
                    Find
                  </button>
                </div>

                {pinEditResolving && (
                  <p className="flex items-center gap-1.5 rounded-lg bg-[#ECD06F]/30 px-2.5 py-2 text-[11px] font-semibold text-[#000000]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Expanding short Google Maps link…
                  </p>
                )}

                {!pinEditResolving &&
                  (pinEditUrlKind === 'short_gmaps' ||
                    pinEditUrlKind === 'gmaps_no_coords') &&
                  !pinEditCoords && (
                    <p className="rounded-lg border border-[#FF9398] bg-[#FF9398]/18 p-2.5 text-[11px] leading-snug text-[#000000]">
                      Could not read GPS coordinates from this link — just tap
                      the exact location on the map below or paste the full
                      browser URL.
                    </p>
                  )}

                {pinEditCoords?.isApproxViewport && (
                  <p className="rounded-lg border border-[#ECD06F] bg-[#ECD06F]/28 p-2.5 text-[11px] leading-snug text-[#000000]">
                    This URL only had the Google Maps screen center (
                    <code>@lat,lng</code>). Drag or tap the exact spot on the
                    map below, or right-click the red pin in Google Maps to copy
                    its exact coordinates.
                  </p>
                )}

                <MiniPinPickerMap
                  lat={pinEditCoords?.lat ?? null}
                  lng={pinEditCoords?.lng ?? null}
                  onPick={(lat, lng) => {
                    setPinEditCoords({
                      lat,
                      lng,
                      isOnBantayan: isWithinBantayan(lat, lng),
                    });
                    setPinEditHits([]);
                    setPinEditNotice(null);
                  }}
                  className="h-56 w-full"
                />

                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  <span className="text-[#76736C]">Quick pin:</span>
                  {AREA_ANCHORS.map((anchor) => (
                    <button
                      key={anchor.id}
                      type="button"
                      onClick={() => {
                        setPinEditCoords({
                          lat: anchor.lat,
                          lng: anchor.lng,
                          isOnBantayan: true,
                        });
                        setPinEditHits([]);
                      }}
                      className="rounded-md bg-[#FAF8F3] px-2 py-1 font-medium text-[#000000] ring-1 ring-black/10 hover:bg-[#ECD06F]/45"
                    >
                      {anchor.label}
                    </button>
                  ))}
                </div>

                {pinEditNotice && (
                  <p className="text-[11px] text-[#4A4A4A]">{pinEditNotice}</p>
                )}

                {pinEditHits.length > 0 && (
                  <div className="divide-y divide-black/7 rounded-lg border border-black/10 bg-white">
                    {pinEditHits.map((hit, hi) => (
                      <button
                        key={hi}
                        type="button"
                        onClick={() => {
                          setPinEditCoords({
                            lat: hit.lat,
                            lng: hit.lng,
                            isOnBantayan: isWithinBantayan(hit.lat, hit.lng),
                          });
                          setPinEditHits([]);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[11px] hover:bg-[#ECD06F]/25"
                      >
                        <span className="truncate font-medium text-[#000000]">
                          {hit.displayName}
                        </span>
                        <span className="shrink-0 font-semibold text-[#000000]">
                          Use pin
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {pinEditCoords && (
                  <p
                    className={`flex items-center gap-1.5 text-[11px] font-semibold ${
                      pinEditCoords.isOnBantayan
                        ? 'text-[#157F53]'
                        : 'text-[#C81E37]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {pinEditCoords.lat.toFixed(5)},{' '}
                      {pinEditCoords.lng.toFixed(5)}
                      {!pinEditCoords.isOnBantayan &&
                        ' (outside Bantayan Island — tap map to adjust)'}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-black/8 bg-[#FAF8F3] px-5 py-3">
                <button
                  type="button"
                  onClick={() => setPinEditStopUid(null)}
                  className="rounded-lg border border-black/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#4A4A4A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePinEdit}
                  disabled={!pinEditCoords}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#000000] px-4 py-2 text-xs font-semibold text-[#ECD06F] disabled:opacity-40"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Save Map Pin
                </button>
              </div>
            </div>
          </div>
        );
      })()}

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
