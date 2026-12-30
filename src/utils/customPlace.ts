import { PLACES_BY_ID } from '../data/places';
import {
  CustomPlaceData,
  CustomStop,
  Place,
  PlaceCategory,
} from '../types';
import { haversineKm } from './geo';

export const SAVED_CUSTOM_PLACES_KEY = 'bantayan2027_saved_custom_places_v1';

export interface SavedCustomPlace extends CustomPlaceData {
  id: string;
  createdAt: number;
}

const CATEGORY_FALLBACK_PHOTO: Record<
  PlaceCategory,
  { fallbackUrl: string; gradient: string }
> = {
  Beaches: {
    fallbackUrl: './images/fallback-beaches.jpg',
    gradient: 'from-cyan-700 via-teal-600 to-amber-200',
  },
  'Food & Eats': {
    fallbackUrl: './images/fallback-food.jpg',
    gradient: 'from-amber-700 via-orange-600 to-yellow-500',
  },
  Cafes: {
    fallbackUrl: './images/fallback-cafes.jpg',
    gradient: 'from-amber-900 via-stone-700 to-amber-500',
  },
  'Bars & Nightlife': {
    fallbackUrl: './images/fallback-bars.jpg',
    gradient: 'from-slate-900 via-indigo-900 to-amber-700',
  },
  Resorts: {
    fallbackUrl: './images/fallback-resorts.jpg',
    gradient: 'from-sky-800 via-teal-700 to-emerald-500',
  },
  'Nature & Culture': {
    fallbackUrl: './images/fallback-nature.jpg',
    gradient: 'from-emerald-800 via-teal-700 to-lime-600',
  },
  Markets: {
    fallbackUrl: './images/fallback-markets.jpg',
    gradient: 'from-orange-800 via-amber-700 to-yellow-500',
  },
};

export interface AreaAnchor {
  id: string;
  label: string;
  area: Place['area'];
  lat: number;
  lng: number;
}

export const AREA_ANCHORS: AreaAnchor[] = [
  {
    id: 'sf-proper',
    label: 'Santa Fe Proper / MJ Square',
    area: 'Santa Fe',
    lat: 11.1555,
    lng: 123.8071,
  },
  {
    id: 'sf-kota',
    label: 'Kota / Saagundo Beachfront',
    area: 'Santa Fe',
    lat: 11.1522,
    lng: 123.8065,
  },
  {
    id: 'sf-port',
    label: 'Santa Fe Port Area',
    area: 'Santa Fe',
    lat: 11.1674,
    lng: 123.8049,
  },
  {
    id: 'bty-center',
    label: 'Bantayan Town Plaza',
    area: 'Bantayan Center',
    lat: 11.1667,
    lng: 123.7194,
  },
];

export function hasStopCoords(stop: CustomStop): boolean {
  if (!stop.customPlace) {
    return Boolean(PLACES_BY_ID[stop.placeId]);
  }
  return (
    typeof stop.customPlace.lat === 'number' &&
    typeof stop.customPlace.lng === 'number' &&
    Number.isFinite(stop.customPlace.lat) &&
    Number.isFinite(stop.customPlace.lng)
  );
}

/**
 * Resolves any CustomStop (either a built-in verified place or a user-created
 * custom place) into a full Place object for map markers, detail sheets & stats.
 */
export function resolveStopPlace(stop: CustomStop): Place | null {
  if (!stop.customPlace) {
    return PLACES_BY_ID[stop.placeId] ?? null;
  }

  const cp = stop.customPlace;
  const fallback = CATEGORY_FALLBACK_PHOTO[cp.category] ?? CATEGORY_FALLBACK_PHOTO['Food & Eats'];
  const lat = typeof cp.lat === 'number' ? cp.lat : 11.1555;
  const lng = typeof cp.lng === 'number' ? cp.lng : 123.8071;
  const straightKm = haversineKm(11.1519891, 123.8080014, lat, lng);
  const roadKm = straightKm * 1.24;
  const isWalk = roadKm < 1.1;

  const feeShort =
    typeof cp.feePerPax === 'number' && cp.feePerPax > 0
      ? `₱${Math.round(cp.feePerPax).toLocaleString('en-PH')}/pax`
      : 'Custom spot';

  const mapsSearchUrl =
    cp.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${cp.name} ${cp.area} Bantayan Island Cebu`
    )}`;

  return {
    id: stop.placeId,
    slug: 'custom-place',
    name: cp.name,
    area: cp.area,
    address: cp.address || `${cp.area}, Bantayan Island, Cebu`,
    category: cp.category,
    lat,
    lng,
    fee:
      typeof cp.feePerPax === 'number' && cp.feePerPax > 0
        ? `Estimated ₱${Math.round(cp.feePerPax).toLocaleString('en-PH')}/person (custom entry)`
        : 'Pay per order / custom entry',
    feeShort,
    hours: cp.hours?.trim() || 'Confirm opening hours locally',
    tagline: cp.address
      ? `Custom stop · ${cp.address}`
      : `Custom stop added by your group in ${cp.area}`,
    description:
      'Custom establishment added directly to your group itinerary. Tap Latest Photos (Google Maps) below to view recent photos, reviews, and live directions.',
    tips: [
      'Added as a custom stop — automatically included when you share your itinerary link.',
      hasStopCoords(stop)
        ? 'Pinned on your day route map with estimated distance & travel time.'
        : 'Saved without an exact GPS pin (list-only stop).',
    ],
    googleMapsUrl: mapsSearchUrl,
    refFromKota: {
      distanceKm: Number(roadKm.toFixed(2)),
      label: isWalk
        ? `${Math.max(50, Math.round((roadKm * 1000) / 50) * 50)} m`
        : `${roadKm.toFixed(1)} km`,
      mode: cp.area === 'Offshore Santa Fe' ? 'boat' : isWalk ? 'walk' : 'trike',
      durationText: isWalk
        ? `~${Math.max(2, Math.round(roadKm * 13))} min walk`
        : `~${Math.max(5, Math.round((roadKm / 26) * 60))} min trike`,
    },
    photos: [
      {
        url: fallback.fallbackUrl,
        fallbackUrl: fallback.fallbackUrl,
        caption: `${cp.name} — Custom ${cp.category} stop`,
        credit: 'Custom group stop · tap Latest Photos (Google Maps) below',
        fallbackGradient: fallback.gradient,
      },
    ],
  };
}

export interface ParsedLocationResult {
  lat: number;
  lng: number;
  isOnBantayan: boolean;
  googleMapsUrl?: string;
}

/** Checks if coordinates fall within the Bantayan Island / nearby islets box */
export function isWithinBantayan(lat: number, lng: number): boolean {
  return lat >= 11.08 && lat <= 11.32 && lng >= 123.62 && lng <= 123.90;
}

/**
 * Parses coordinates from either raw "lat, lng" text or a pasted Google Maps URL
 * (supports @lat,lng, !3dlat!4dlng, ?q=lat,lng, ll=lat,lng).
 */
export function parseLocationFromText(raw: string): ParsedLocationResult | null {
  const input = raw.trim();
  if (!input) return null;

  const isUrl = /^https?:\/\//i.test(input);
  let lat: number | null = null;
  let lng: number | null = null;

  // 1. Google Maps !3dLAT!4dLNG (exact pin coordinate takes highest priority)
  const bangMatch = input.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (bangMatch) {
    lat = parseFloat(bangMatch[1]);
    lng = parseFloat(bangMatch[2]);
  }

  // 2. Google Maps @LAT,LNG
  if (lat === null) {
    const atMatch = input.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    if (atMatch) {
      lat = parseFloat(atMatch[1]);
      lng = parseFloat(atMatch[2]);
    }
  }

  // 3. Query param q=LAT,LNG or ll=LAT,LNG
  if (lat === null) {
    const qMatch = input.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i);
    if (qMatch) {
      lat = parseFloat(qMatch[1]);
      lng = parseFloat(qMatch[2]);
    }
  }

  // 4. Plain "11.1523, 123.8058"
  if (lat === null) {
    const plainMatch = input.match(/^(-?\d+\.\d+)\s*[,\s]\s*(-?\d+\.\d+)$/);
    if (plainMatch) {
      lat = parseFloat(plainMatch[1]);
      lng = parseFloat(plainMatch[2]);
    }
  }

  if (
    lat === null ||
    lng === null ||
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    isOnBantayan: isWithinBantayan(lat, lng),
    googleMapsUrl: isUrl ? input : undefined,
  };
}

export interface OsmSearchHit {
  displayName: string;
  lat: number;
  lng: number;
}

/**
 * Searches OpenStreetMap Nominatim strictly bounded to Bantayan Island
 * so it never mistakenly pins mainland Cebu City.
 */
export async function findPlaceOnBantayanMap(
  query: string
): Promise<OsmSearchHit[]> {
  const q = query.trim();
  if (!q) return [];
  const url =
    `https://nominatim.openstreetmap.org/search?format=json&limit=4` +
    `&viewbox=123.66,11.28,123.86,11.10&bounded=1` +
    `&q=${encodeURIComponent(`${q}, Bantayan, Cebu`)}`;

  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(6500),
  });
  if (!res.ok) return [];
  const rows = (await res.json()) as Array<{
    display_name?: string;
    lat?: string;
    lon?: string;
  }>;
  if (!Array.isArray(rows)) return [];

  return rows
    .map((r) => ({
      displayName: r.display_name || q,
      lat: parseFloat(r.lat || ''),
      lng: parseFloat(r.lon || ''),
    }))
    .filter((r) => !Number.isNaN(r.lat) && !Number.isNaN(r.lng));
}

export function loadSavedCustomPlaces(): SavedCustomPlace[] {
  try {
    const raw = localStorage.getItem(SAVED_CUSTOM_PLACES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPlacesList(list: SavedCustomPlace[]): void {
  try {
    localStorage.setItem(SAVED_CUSTOM_PLACES_KEY, JSON.stringify(list));
  } catch {}
}
