import { ITINERARY_DAYS } from '../data/itinerary';
import { PLACES_BY_ID } from '../data/places';
import { CustomPlan, CustomStop, Place, TripDay } from '../types';
import {
  areDatesDefault,
  DEFAULT_TRIP_DATES,
  formatDayShort,
  formatTripRange,
  isValidIsoDate,
  TripDates,
} from './dates';
import { estimateTravelBetween, haversineKm, RouteEstimate } from './geo';

export const CUSTOM_PLAN_STORAGE_KEY = 'bantayan2027_custom_plan_v1';
export const CUSTOM_PLAN_HASH_PREFIX = '#custom-plan=';

export const DAY_META: Record<
  TripDay,
  { dateLabel: string; shortLabel: string; themeColor: string }
> = {
  1: {
    dateLabel: 'Friday, January 1, 2027',
    shortLabel: 'Day 1 • Fri, Jan 1',
    themeColor: '#0284c7',
  },
  2: {
    dateLabel: 'Saturday, January 2, 2027',
    shortLabel: 'Day 2 • Sat, Jan 2',
    themeColor: '#0891b2',
  },
  3: {
    dateLabel: 'Sunday, January 3, 2027',
    shortLabel: 'Day 3 • Sun, Jan 3',
    themeColor: '#4f46e5',
  },
};

export function createEmptyCustomPlan(): CustomPlan {
  return { 1: [], 2: [], 3: [] };
}

export function isCustomPlanEmpty(plan: CustomPlan): boolean {
  return plan[1].length === 0 && plan[2].length === 0 && plan[3].length === 0;
}

export function countCustomStops(plan: CustomPlan): number {
  return plan[1].length + plan[2].length + plan[3].length;
}

export function makeStopUid(): string {
  return `cs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Pre-loads the curated 3-day recommended itinerary into an editable CustomPlan */
export function buildRecommendedCustomPlan(): CustomPlan {
  const plan: CustomPlan = { 1: [], 2: [], 3: [] };
  ITINERARY_DAYS.forEach((dayPlan) => {
    plan[dayPlan.day] = dayPlan.stops.map((stop, idx) => ({
      uid: `rec-d${dayPlan.day}-${idx}-${stop.placeId}`,
      placeId: stop.placeId,
      time: stop.timeRange,
      note: stop.activity.length > 78
        ? stop.activity.slice(0, 75).trimEnd() + '…'
        : stop.activity,
    }));
  });
  return plan;
}

/** Returns which days (1 | 2 | 3) currently contain a given placeId */
export function getPlaceAssignedDays(
  plan: CustomPlan,
  placeId: string
): TripDay[] {
  const days: TripDay[] = [];
  ([1, 2, 3] as TripDay[]).forEach((d) => {
    if (plan[d].some((s) => s.placeId === placeId)) {
      days.push(d);
    }
  });
  return days;
}

// ---------------------------------------------------------------------------
// Compact URL Hash Serialization (#custom-plan=<url-safe-base64>)
// ---------------------------------------------------------------------------

type CompactStopTuple = [string] | [string, string] | [string, string, string];
type CompactPayload =
  | [CompactStopTuple[], CompactStopTuple[], CompactStopTuple[]]
  | [
      CompactStopTuple[],
      CompactStopTuple[],
      CompactStopTuple[],
      [string, string, string]
    ];

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeCustomPlanToHash(
  plan: CustomPlan,
  tripDates?: TripDates
): string {
  const serializeDay = (stops: CustomStop[]): CompactStopTuple[] =>
    stops.map((s) => {
      const t = (s.time || '').trim();
      const n = (s.note || '').trim();
      if (n) return [s.placeId, t, n];
      if (t) return [s.placeId, t];
      return [s.placeId];
    });

  const payload: CompactPayload =
    tripDates && !areDatesDefault(tripDates)
      ? [
          serializeDay(plan[1]),
          serializeDay(plan[2]),
          serializeDay(plan[3]),
          [tripDates[1], tripDates[2], tripDates[3]],
        ]
      : [serializeDay(plan[1]), serializeDay(plan[2]), serializeDay(plan[3])];

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return `${CUSTOM_PLAN_HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export interface DecodedSharedItinerary {
  plan: CustomPlan;
  dates: TripDates | null;
}

export function decodeSharedHash(hash: string): DecodedSharedItinerary | null {
  if (!hash.startsWith(CUSTOM_PLAN_HASH_PREFIX)) return null;
  const encoded = hash.slice(CUSTOM_PLAN_HASH_PREFIX.length).trim();
  if (!encoded) return null;

  try {
    const bytes = base64UrlToBytes(encoded);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed) || parsed.length < 3) return null;

    const hydrateDay = (rawDay: unknown, dayNum: TripDay): CustomStop[] => {
      if (!Array.isArray(rawDay)) return [];
      const result: CustomStop[] = [];
      rawDay.forEach((entry, idx) => {
        if (!Array.isArray(entry) || typeof entry[0] !== 'string') return;
        const placeId = entry[0];
        if (!PLACES_BY_ID[placeId]) return;
        result.push({
          uid: `shared-d${dayNum}-${idx}-${placeId}`,
          placeId,
          time: typeof entry[1] === 'string' && entry[1] ? entry[1] : undefined,
          note: typeof entry[2] === 'string' && entry[2] ? entry[2] : undefined,
        });
      });
      return result;
    };

    let dates: TripDates | null = null;
    if (
      Array.isArray(parsed[3]) &&
      parsed[3].length === 3 &&
      isValidIsoDate(parsed[3][0]) &&
      isValidIsoDate(parsed[3][1]) &&
      isValidIsoDate(parsed[3][2])
    ) {
      dates = { 1: parsed[3][0], 2: parsed[3][1], 3: parsed[3][2] };
    }

    return {
      plan: {
        1: hydrateDay(parsed[0], 1),
        2: hydrateDay(parsed[1], 2),
        3: hydrateDay(parsed[2], 3),
      },
      dates,
    };
  } catch {
    return null;
  }
}

export function decodeCustomPlanFromHash(hash: string): CustomPlan | null {
  return decodeSharedHash(hash)?.plan ?? null;
}

export function buildShareableCustomPlanUrl(
  plan: CustomPlan,
  tripDates?: TripDates
): string {
  const base = window.location.href.split('#')[0];
  return `${base}${encodeCustomPlanToHash(plan, tripDates)}`;
}

// ---------------------------------------------------------------------------
// Auto-Surfaced Warnings per Place
// ---------------------------------------------------------------------------

export interface AutoWarning {
  text: string;
  severity: 'danger' | 'amber';
}

export function getAutoWarningsForPlace(place: Place): AutoWarning[] {
  const warnings: AutoWarning[] = [];
  const combined = `${place.fee} ${place.feeShort} ${place.hours} ${place.description} ${place.tips.join(' ')}`.toLowerCase();

  if (place.warningBadge) {
    warnings.push({
      text: place.warningBadge.replace(/^WARNING:\s*/i, ''),
      severity: 'danger',
    });
  }

  if (combined.includes('cash only')) {
    warnings.push({ text: 'Cash only', severity: 'amber' });
  }

  if (
    combined.includes('call ahead') ||
    combined.includes('confirm locally') ||
    combined.includes('confirm hours') ||
    combined.includes('verify sat–sun')
  ) {
    warnings.push({ text: 'Confirm / call ahead', severity: 'amber' });
  }

  if (combined.includes('no-outside-food')) {
    warnings.push({ text: 'No outside food', severity: 'amber' });
  }

  if (place.id === 'izla-sugba') {
    warnings.push({
      text: 'Navigate via G. Borraska St, Santa Fe (Google Maps pin bug)',
      severity: 'amber',
    });
  }

  return warnings;
}

// ---------------------------------------------------------------------------
// Day Route & Distance Calculations
// ---------------------------------------------------------------------------

export interface LegSummary {
  fromStopId: string;
  toStopId: string;
  estimate: RouteEstimate;
  kmValue: number;
  minutesValue: number;
}

export interface DayRouteStats {
  legs: LegSummary[];
  totalRoadKm: number;
  totalSeaKm: number;
  totalMinutes: number;
}

export function computeDayRouteStats(stops: CustomStop[]): DayRouteStats {
  const legs: LegSummary[] = [];
  let totalRoadKm = 0;
  let totalSeaKm = 0;
  let totalMinutes = 0;

  for (let i = 0; i < stops.length - 1; i++) {
    const p1 = PLACES_BY_ID[stops[i].placeId];
    const p2 = PLACES_BY_ID[stops[i + 1].placeId];
    if (!p1 || !p2) continue;

    const est = estimateTravelBetween(p1, p2);
    const straightKm = haversineKm(p1.lat, p1.lng, p2.lat, p2.lng);

    let kmVal = 0;
    let minsVal = 0;

    if (!est.isSamePoint) {
      if (est.mode === 'boat') {
        kmVal = Math.max(straightKm * 1.15, 1);
        minsVal = Math.max(20, Math.round((kmVal / 18) * 60));
        totalSeaKm += kmVal;
      } else {
        kmVal = straightKm * 1.24;
        minsVal =
          est.mode === 'walk'
            ? Math.max(2, Math.round(kmVal * 13))
            : Math.max(4, Math.round((kmVal / 26) * 60));
        totalRoadKm += kmVal;
      }
      totalMinutes += minsVal;
    }

    legs.push({
      fromStopId: stops[i].uid,
      toStopId: stops[i + 1].uid,
      estimate: est,
      kmValue: kmVal,
      minutesValue: minsVal,
    });
  }

  return {
    legs,
    totalRoadKm,
    totalSeaKm,
    totalMinutes,
  };
}

// ---------------------------------------------------------------------------
// Entrance & Activity Fees Estimator for Custom Plan
// ---------------------------------------------------------------------------

export interface CustomFeeItem {
  placeId: string;
  name: string;
  feeNote: string;
  perPaxMin: number;
  perPaxMax: number;
  groupMin: number;
  groupMax: number;
}

export interface CustomPlanFeesSummary {
  travelers: number;
  perPaxMin: number;
  perPaxMax: number;
  groupMin: number;
  groupMax: number;
  items: CustomFeeItem[];
}

const KNOWN_ACTIVITY_FEES: Record<
  string,
  {
    feeNote: string;
    perPaxMin: number;
    perPaxMax: number;
    fixedGroupMin?: number;
    fixedGroupMax?: number;
  }
> = {
  'virgin-island': {
    feeNote: '₱250–₱350 entrance + ₱100 eco + ₱1,500–₱2,000 private boat',
    perPaxMin: 350,
    perPaxMax: 450,
    fixedGroupMin: 1500,
    fixedGroupMax: 2000,
  },
  'sandira-beach': {
    feeNote: '₱70/pax entrance',
    perPaxMin: 70,
    perPaxMax: 70,
  },
  'omagieca-mangrove': {
    feeNote: '₱50/pax entrance',
    perPaxMin: 50,
    perPaxMax: 50,
  },
  'santa-fe-beach-club': {
    feeNote: '₱100/pax walk-in beach access',
    perPaxMin: 100,
    perPaxMax: 100,
  },
  'anika-island-resort': {
    feeNote: '₱888/pax consumable day-use',
    perPaxMin: 888,
    perPaxMax: 888,
  },
  'bantayan-island-nature-park': {
    feeNote: '~₱250/pax day-use',
    perPaxMin: 250,
    perPaxMax: 250,
  },
};

export function estimateCustomPlanFees(
  plan: CustomPlan,
  travelers = 6
): CustomPlanFeesSummary {
  const seen = new Set<string>();
  const items: CustomFeeItem[] = [];

  ([1, 2, 3] as TripDay[]).forEach((day) => {
    plan[day].forEach((stop) => {
      if (seen.has(stop.placeId)) return;
      seen.add(stop.placeId);
      const spec = KNOWN_ACTIVITY_FEES[stop.placeId];
      const place = PLACES_BY_ID[stop.placeId];
      if (!spec || !place) return;

      const boats =
        stop.placeId === 'virgin-island' ? Math.ceil(travelers / 8) : 1;
      const groupMin =
        spec.perPaxMin * travelers + (spec.fixedGroupMin ?? 0) * boats;
      const groupMax =
        spec.perPaxMax * travelers + (spec.fixedGroupMax ?? 0) * boats;
      items.push({
        placeId: stop.placeId,
        name: place.name,
        feeNote:
          stop.placeId === 'virgin-island' && boats > 1
            ? `₱250–₱350 entrance + ₱100 eco + ${boats}× private boats`
            : spec.feeNote,
        perPaxMin: groupMin / travelers,
        perPaxMax: groupMax / travelers,
        groupMin,
        groupMax,
      });
    });
  });

  const groupMin = items.reduce((s, it) => s + it.groupMin, 0);
  const groupMax = items.reduce((s, it) => s + it.groupMax, 0);

  return {
    travelers,
    perPaxMin: groupMin / travelers,
    perPaxMax: groupMax / travelers,
    groupMin,
    groupMax,
    items,
  };
}

// ---------------------------------------------------------------------------
// Messenger / Group Chat Plain Text Summary Formatter
// ---------------------------------------------------------------------------

export function formatCustomPlanForChat(
  plan: CustomPlan,
  travelers = 6,
  tripDates: TripDates = DEFAULT_TRIP_DATES
): string {
  const lines: string[] = [
    `BANTAYAN ISLAND TRIP — CUSTOM ITINERARY (${travelers} Pax)`,
    `${formatTripRange(tripDates)} (Santa Fe & Bantayan Center)`,
    '',
  ];

  ([1, 2, 3] as TripDay[]).forEach((day) => {
    const stops = plan[day];
    const stats = computeDayRouteStats(stops);
    const distParts: string[] = [];
    if (stats.totalRoadKm > 0) distParts.push(`${stats.totalRoadKm.toFixed(1)} km road`);
    if (stats.totalSeaKm > 0) distParts.push(`${stats.totalSeaKm.toFixed(1)} km sea`);

    lines.push(
      `DAY ${day} • ${formatDayShort(tripDates[day]).toUpperCase()}${
        distParts.length ? ` (${distParts.join(' + ')})` : ''
      }`
    );

    if (stops.length === 0) {
      lines.push('  (No stops planned yet)');
    } else {
      stops.forEach((stop, idx) => {
        const place = PLACES_BY_ID[stop.placeId];
        if (!place) return;
        const timePart = stop.time ? `[${stop.time}] ` : '';
        const notePart = stop.note ? ` — ${stop.note}` : '';
        lines.push(`  ${idx + 1}. ${timePart}${place.name}${notePart}`);
      });
    }
    lines.push('');
  });

  const fees = estimateCustomPlanFees(plan, travelers);
  if (fees.items.length > 0) {
    const fmt = (n: number) => `₱${Math.round(n).toLocaleString('en-PH')}`;
    const perPaxStr =
      Math.round(fees.perPaxMin) === Math.round(fees.perPaxMax)
        ? fmt(fees.perPaxMin)
        : `${fmt(fees.perPaxMin)}–${fmt(fees.perPaxMax)}`;
    const groupStr =
      Math.round(fees.groupMin) === Math.round(fees.groupMax)
        ? fmt(fees.groupMin)
        : `${fmt(fees.groupMin)}–${fmt(fees.groupMax)}`;
    lines.push(
      `Est. Entrance & Activity Fees: ${perPaxStr}/pax (${groupStr} for ${travelers})`
    );
  }

  return lines.join('\n').trim();
}
