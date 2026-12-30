import { ITINERARY_DAYS } from '../data/itinerary';
import { PLACES_BY_ID } from '../data/places';
import {
  CustomPlaceData,
  CustomPlan,
  CustomStop,
  Place,
  PlaceCategory,
  TripDay,
} from '../types';
import { hasStopCoords, resolveStopPlace } from './customPlace';
import {
  areDatesDefault,
  DEFAULT_TRIP_DATES,
  formatDayShort,
  formatTripRange,
  isValidIsoDate,
  TripDates,
} from './dates';
import { estimateTravelBetween, RouteEstimate } from './geo';

export const CUSTOM_PLAN_STORAGE_KEY = 'bantayan2027_custom_plan_v1';
export const CUSTOM_PLAN_HASH_PREFIX = '#custom-plan=';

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
      note:
        stop.activity.length > 78
          ? stop.activity.slice(0, 75).trimEnd() + '…'
          : stop.activity,
    }));
  });
  return plan;
}

/** Pre-loads a full-island 3-day preset covering Santa Fe, Bantayan Center & Madridejos Kota Park */
export function buildFullIslandCustomPlan(): CustomPlan {
  return {
    1: [
      {
        uid: 'full-d1-0-kota',
        placeId: 'kota-beach',
        time: '3:00 PM – 5:30 PM',
        note: 'First swim, sandbar sunset & book Day 2 Virgin + Hilantagaan boat',
      },
      {
        uid: 'full-d1-1-mj',
        placeId: 'mj-square',
        time: '6:30 PM – 9:00 PM',
        note: 'Group seafood dinner in Santa Fe',
      },
    ],
    2: [
      {
        uid: 'full-d2-0-virgin',
        placeId: 'virgin-island',
        time: '8:00 AM – 11:00 AM',
        note: 'Morning island hopping (option to pair with Hilantagaan Island)',
      },
      {
        uid: 'full-d2-1-sandira',
        placeId: 'sandira-beach',
        time: '1:00 PM – 2:15 PM',
        note: 'Afternoon scooter/trike coastal loop stop',
      },
      {
        uid: 'full-d2-2-omagieca',
        placeId: 'omagieca-mangrove',
        time: '2:30 PM – 3:15 PM',
        note: 'Bamboo boardwalk & Camp Sawi viewing tower',
      },
      {
        uid: 'full-d2-3-church',
        placeId: 'st-peter-parish',
        time: '3:30 PM – 4:15 PM',
        note: 'Historic coral-stone church exterior & Bantayan Plaza',
      },
      {
        uid: 'full-d2-4-kotapark',
        placeId: 'madridejos-kota-park',
        time: '4:45 PM – 6:15 PM',
        note: 'Golden hour & sunset along Madridejos Kota Park boardwalk',
      },
    ],
    3: [
      {
        uid: 'full-d3-0-sugar',
        placeId: 'sugar-beach',
        time: '7:00 AM – 8:00 AM',
        note: 'Sunrise swim in Santa Fe',
      },
      {
        uid: 'full-d3-1-ayo',
        placeId: 'ayo-cafe',
        time: '8:15 AM – 9:15 AM',
        note: 'Coffee & breakfast before checkout',
      },
      {
        uid: 'full-d3-2-market',
        placeId: 'bantayan-dried-fish-market',
        time: '9:45 AM – 10:45 AM',
        note: 'Danggit & dried squid pasalubong before heading to Santa Fe Port',
      },
    ],
  };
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
// Supports both built-in place IDs and user-created custom stops!
// ---------------------------------------------------------------------------

interface CompactCustomPlace {
  n: string;
  c: PlaceCategory;
  a: Place['area'];
  ad?: string;
  la?: number;
  ln?: number;
  h?: string;
  f?: number;
  u?: string;
}

type CompactStopTuple =
  | [string]
  | [string, string]
  | [string, string, string]
  | ['~', string, string, CompactCustomPlace];

type CompactPayload =
  | [CompactStopTuple[], CompactStopTuple[], CompactStopTuple[]]
  | [
      CompactStopTuple[],
      CompactStopTuple[],
      CompactStopTuple[],
      [string, string, string]
    ];

const VALID_CATEGORIES = new Set<PlaceCategory>([
  'Beaches',
  'Food & Eats',
  'Cafes',
  'Bars & Nightlife',
  'Resorts',
  'Nature & Culture',
  'Markets',
]);

const VALID_AREAS = new Set<Place['area']>([
  'Santa Fe',
  'Offshore Santa Fe',
  'Bantayan Center',
  'Madridejos',
]);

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
      if (s.customPlace) {
        const cp = s.customPlace;
        const compact: CompactCustomPlace = {
          n: cp.name.trim(),
          c: cp.category,
          a: cp.area,
        };
        if (cp.address?.trim()) compact.ad = cp.address.trim();
        if (typeof cp.lat === 'number' && typeof cp.lng === 'number') {
          compact.la = Number(cp.lat.toFixed(6));
          compact.ln = Number(cp.lng.toFixed(6));
        }
        if (cp.hours?.trim()) compact.h = cp.hours.trim();
        if (typeof cp.feePerPax === 'number' && cp.feePerPax > 0) {
          compact.f = Math.round(cp.feePerPax);
        }
        if (cp.googleMapsUrl?.trim()) compact.u = cp.googleMapsUrl.trim();
        return ['~', t, n, compact];
      }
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

        // Custom user-added place stop
        if (entry[0] === '~' && entry[3] && typeof entry[3] === 'object') {
          const raw = entry[3] as Partial<CompactCustomPlace>;
          const name = typeof raw.n === 'string' ? raw.n.trim() : '';
          if (!name) return;
          const category: PlaceCategory =
            raw.c && VALID_CATEGORIES.has(raw.c) ? raw.c : 'Food & Eats';
          const area: Place['area'] =
            raw.a && VALID_AREAS.has(raw.a) ? raw.a : 'Santa Fe';
          const customPlace: CustomPlaceData = {
            name,
            category,
            area,
            address:
              typeof raw.ad === 'string' && raw.ad.trim()
                ? raw.ad.trim()
                : undefined,
            lat:
              typeof raw.la === 'number' && Number.isFinite(raw.la)
                ? raw.la
                : undefined,
            lng:
              typeof raw.ln === 'number' && Number.isFinite(raw.ln)
                ? raw.ln
                : undefined,
            hours:
              typeof raw.h === 'string' && raw.h.trim()
                ? raw.h.trim()
                : undefined,
            feePerPax:
              typeof raw.f === 'number' && raw.f > 0 ? raw.f : undefined,
            googleMapsUrl:
              typeof raw.u === 'string' && /^https?:\/\//i.test(raw.u)
                ? raw.u
                : undefined,
          };
          const uid = `shared-custom-d${dayNum}-${idx}`;
          result.push({
            uid,
            placeId: `custom:${uid}`,
            customPlace,
            time:
              typeof entry[1] === 'string' && entry[1] ? entry[1] : undefined,
            note:
              typeof entry[2] === 'string' && entry[2] ? entry[2] : undefined,
          });
          return;
        }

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
// Day Route & Distance Calculations (handles both built-in & custom stops)
// ---------------------------------------------------------------------------

export interface LegSummary {
  fromStopId: string;
  toStopId: string;
  estimate: RouteEstimate;
  kmValue: number;
  minutesValue: number;
}

export interface DayRouteStats {
  /** Indexed by stop index `i` (representing leg from stop i to stop i+1, or null if either is unpinned) */
  legs: Array<LegSummary | null>;
  totalRoadKm: number;
  totalSeaKm: number;
  totalMinutes: number;
}

export function computeDayRouteStats(stops: CustomStop[]): DayRouteStats {
  const legs: Array<LegSummary | null> = [];
  let totalRoadKm = 0;
  let totalSeaKm = 0;
  let totalMinutes = 0;

  for (let i = 0; i < stops.length - 1; i++) {
    const s1 = stops[i];
    const s2 = stops[i + 1];
    if (!hasStopCoords(s1) || !hasStopCoords(s2)) {
      legs.push(null);
      continue;
    }
    const p1 = resolveStopPlace(s1);
    const p2 = resolveStopPlace(s2);
    if (!p1 || !p2) {
      legs.push(null);
      continue;
    }

    const est = estimateTravelBetween(p1, p2);
    const kmVal = est.distanceKm;
    const minsVal = est.durationMin;

    if (!est.isSamePoint) {
      if (est.mode === 'boat') {
        totalSeaKm += kmVal;
      } else {
        totalRoadKm += kmVal;
      }
      totalMinutes += minsVal;
    }

    legs.push({
      fromStopId: s1.uid,
      toStopId: s2.uid,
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
  'baigad-lagoon-beach': {
    feeNote: '₱250 entrance + ₱150 RT pumpboat',
    perPaxMin: 400,
    perPaxMax: 400,
  },
  'colina-isla-de-bantayan': {
    feeNote: '~₱50/pax entrance',
    perPaxMin: 50,
    perPaxMax: 50,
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
      // Custom user-entered per-person fee
      if (stop.customPlace) {
        const fee = stop.customPlace.feePerPax;
        if (typeof fee === 'number' && fee > 0) {
          const dedupeKey = `custom:${stop.customPlace.name.toLowerCase()}`;
          if (seen.has(dedupeKey)) return;
          seen.add(dedupeKey);
          items.push({
            placeId: stop.placeId,
            name: stop.customPlace.name,
            feeNote: `₱${Math.round(fee).toLocaleString('en-PH')}/pax (custom)`,
            perPaxMin: fee,
            perPaxMax: fee,
            groupMin: fee * travelers,
            groupMax: fee * travelers,
          });
        }
        return;
      }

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
    `${formatTripRange(tripDates)} (Santa Fe · Bantayan · Madridejos)`,
    '',
  ];

  ([1, 2, 3] as TripDay[]).forEach((day) => {
    const stops = plan[day];
    const stats = computeDayRouteStats(stops);
    const distParts: string[] = [];
    if (stats.totalRoadKm > 0)
      distParts.push(`${stats.totalRoadKm.toFixed(1)} km road`);
    if (stats.totalSeaKm > 0)
      distParts.push(`${stats.totalSeaKm.toFixed(1)} km sea`);

    lines.push(
      `DAY ${day} • ${formatDayShort(tripDates[day]).toUpperCase()}${
        distParts.length ? ` (${distParts.join(' + ')})` : ''
      }`
    );

    if (stops.length === 0) {
      lines.push('  (No stops planned yet)');
    } else {
      stops.forEach((stop, idx) => {
        const place = resolveStopPlace(stop);
        if (!place) return;
        const timePart = stop.time ? `[${stop.time}] ` : '';
        const notePart = stop.note ? ` — ${stop.note}` : '';
        const customTag = stop.customPlace ? ' (Custom)' : '';
        lines.push(
          `  ${idx + 1}. ${timePart}${place.name}${customTag}${notePart}`
        );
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
