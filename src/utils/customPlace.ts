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
  {
    id: 'madridejos-kota',
    label: 'Madridejos / Kota Park',
    area: 'Madridejos',
    lat: 11.2994,
    lng: 123.73,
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
  const fallback =
    CATEGORY_FALLBACK_PHOTO[cp.category] ??
    CATEGORY_FALLBACK_PHOTO['Food & Eats'];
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
        ? 'Pinned on your day route map with road-following distance & travel time.'
        : 'Saved without an exact GPS pin — tap Set Map Pin on the stop card to display it on the map.',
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
  /** 'exact' = true place pin (!3d!4d / coords); 'viewport' = map screen center (@lat,lng only) */
  precision: 'exact' | 'viewport';
  googleMapsUrl?: string;
  extractedName?: string;
}

export type LocationInputKind =
  | 'empty'
  | 'coords'
  | 'short_gmaps'
  | 'gmaps_no_coords'
  | 'other_url'
  | 'text';

export interface LocationInputAnalysis {
  kind: LocationInputKind;
  coords?: ParsedLocationResult;
  googleMapsUrl?: string;
  extractedName?: string;
}

/** Checks if coordinates fall within the Bantayan Island / nearby islets box */
export function isWithinBantayan(lat: number, lng: number): boolean {
  return lat >= 11.08 && lat <= 11.32 && lng >= 123.62 && lng <= 123.90;
}

function safeDecode(str: string): string {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

/** Extracts a clean place name from `/maps/place/<Name>/...` if present */
function extractPlaceNameFromMapsUrl(raw: string): string | undefined {
  const m = raw.match(/\/maps\/(?:place|search)\/([^/@?]+)/i);
  if (!m || !m[1]) return undefined;
  const decoded = safeDecode(m[1].replace(/\+/g, ' ')).trim();
  if (!decoded) return undefined;
  // Ignore if the path segment is itself just raw coordinates or DMS
  if (/^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(decoded)) return undefined;
  if (/\d+°\d+['’]\d/.test(decoded)) return undefined;
  return decoded;
}

/** Parses DMS coordinates such as 11°09'08.5"N 123°48'21.0"E */
function parseDmsPair(text: string): [number, number] | null {
  const decoded = safeDecode(text).replace(/\+/g, ' ');
  const re =
    /(\d{1,2})°\s*(\d{1,2})['’]\s*(\d{1,2}(?:\.\d+)?)["”]\s*([NS])[\s,]+(\d{1,3})°\s*(\d{1,2})['’]\s*(\d{1,2}(?:\.\d+)?)["”]\s*([EW])/i;
  const m = decoded.match(re);
  if (!m) return null;
  let lat = Number(m[1]) + Number(m[2]) / 60 + Number(m[3]) / 3600;
  let lng = Number(m[5]) + Number(m[6]) / 60 + Number(m[7]) / 3600;
  if (m[4].toUpperCase() === 'S') lat = -lat;
  if (m[8].toUpperCase() === 'W') lng = -lng;
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return [lat, lng];
}

function isValidLatLng(lat: number | null, lng: number | null): boolean {
  return (
    lat !== null &&
    lng !== null &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Thoroughly analyzes a pasted Google Maps link or raw coordinate string.
 * Distinguishes between:
 *  - URLs / text with exact extractable coordinates (`coords`)
 *  - Short Google Maps share links (`maps.app.goo.gl`, `goo.gl/maps`, `g.co/kgs`)
 *    whose GPS coordinates are hidden behind a redirect (`short_gmaps`)
 *  - Full Google Maps URLs that lack coordinates (`gmaps_no_coords`)
 */
export function analyzeLocationInput(raw: string): LocationInputAnalysis {
  const input = raw.trim();
  if (!input) return { kind: 'empty' };

  const urlMatch = input.match(/https?:\/\/\S+/i);
  const detectedUrl = urlMatch ? urlMatch[0] : undefined;
  const isUrl = Boolean(detectedUrl);
  const extractedName = detectedUrl
    ? extractPlaceNameFromMapsUrl(detectedUrl)
    : undefined;

  let lat: number | null = null;
  let lng: number | null = null;
  let precision: 'exact' | 'viewport' = 'exact';

  // Helper: scan all regex matches and keep the LAST valid coordinate pair.
  // Crucial for Google Maps URLs when the user searched "Bantayan Island" first
  // and then clicked a resort/restaurant: the 1st !8m2!3d!4d is the search query
  // ("Bantayan Island" center), while the LAST !8m2!3d!4d is the clicked place pin!
  const matchLastPair = (
    regex: RegExp,
    order: 'latLng' | 'lngLat' = 'latLng'
  ): [number, number] | null => {
    let last: [number, number] | null = null;
    for (const m of input.matchAll(regex)) {
      const a = parseFloat(m[1]);
      const b = parseFloat(m[2]);
      const candLat = order === 'latLng' ? a : b;
      const candLng = order === 'latLng' ? b : a;
      if (isValidLatLng(candLat, candLng)) {
        last = [candLat, candLng];
      }
    }
    return last;
  };

  // 1. Google Maps exact place pin: !8m2!3dLAT!4dLNG (take LAST match!)
  const exactPlacePin = matchLastPair(
    /(?:!|%21)8m2(?:!|%21)3d(-?\d+\.\d+)(?:!|%21)4d(-?\d+\.\d+)/gi,
    'latLng'
  );
  if (exactPlacePin) {
    [lat, lng] = exactPlacePin;
    precision = 'exact';
  }

  // 2. Any other Google Maps !3dLAT!4dLNG pin (take LAST match!)
  if (!isValidLatLng(lat, lng)) {
    const bangLatLng = matchLastPair(
      /(?:!|%21)3d(-?\d+\.\d+)(?:!|%21)4d(-?\d+\.\d+)/gi,
      'latLng'
    );
    if (bangLatLng) {
      [lat, lng] = bangLatLng;
      precision = 'exact';
    }
  }

  // 3. Google Maps embed/pb format !2dLNG!3dLAT (when NOT followed by !4d)
  if (!isValidLatLng(lat, lng)) {
    const bangLngLat = matchLastPair(
      /(?:!|%21)2d(-?\d+\.\d+)(?:!|%21)3d(-?\d+\.\d+)(?!(?:!|%21)4d)/gi,
      'lngLat'
    );
    if (bangLngLat) {
      [lat, lng] = bangLngLat;
      precision = 'exact';
    }
  }

  // 4. Query parameters: q=, query=, ll=, center=, destination=, daddr=
  if (!isValidLatLng(lat, lng)) {
    const qMatch = input.match(
      /[?&](?:q|ll|query|center|destination|daddr)=(-?\d+\.\d+)(?:,|%2C|\s*\+\s*)\s*(-?\d+\.\d+)/i
    );
    if (qMatch) {
      lat = parseFloat(qMatch[1]);
      lng = parseFloat(qMatch[2]);
      precision = 'exact';
    }
  }

  // 5. Path coordinates: /search/11.1523,+123.8058 or /place/11.1523,123.8058
  if (!isValidLatLng(lat, lng)) {
    const pathMatch = input.match(
      /\/(?:search|place|dir)\/(-?\d+\.\d+)(?:,|%2C)\+?\s*(-?\d+\.\d+)/i
    );
    if (pathMatch) {
      lat = parseFloat(pathMatch[1]);
      lng = parseFloat(pathMatch[2]);
      precision = 'exact';
    }
  }

  // 6. DMS format (e.g., 11°09'08.5"N 123°48'21.0"E)
  if (!isValidLatLng(lat, lng)) {
    const dms = parseDmsPair(input);
    if (dms) {
      lat = dms[0];
      lng = dms[1];
      precision = 'exact';
    }
  }

  // 7. Plain "11.1523, 123.8058" (exact or embedded in pasted text, excluding @viewport)
  if (!isValidLatLng(lat, lng) && !/@-?\d+\.\d+/.test(input)) {
    const plainMatch = input.match(
      /(?:^|[^\d.-])(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})(?:[^\d]|$)/
    );
    if (plainMatch) {
      lat = parseFloat(plainMatch[1]);
      lng = parseFloat(plainMatch[2]);
      precision = 'exact';
    }
  }

  // 8. Last resort: Google Maps @LAT,LNG (map camera/viewport center — may be offset from the red pin!)
  if (!isValidLatLng(lat, lng)) {
    const atMatch = input.match(/@(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i);
    if (atMatch) {
      lat = parseFloat(atMatch[1]);
      lng = parseFloat(atMatch[2]);
      precision = 'viewport';
    }
  }

  if (isValidLatLng(lat, lng) && lat !== null && lng !== null) {
    return {
      kind: 'coords',
      googleMapsUrl: detectedUrl,
      extractedName,
      coords: {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        isOnBantayan: isWithinBantayan(lat, lng),
        precision,
        googleMapsUrl: detectedUrl,
        extractedName,
      },
    };
  }

  if (isUrl && detectedUrl) {
    const lower = detectedUrl.toLowerCase();
    if (
      lower.includes('maps.app.goo.gl') ||
      lower.includes('goo.gl/maps') ||
      lower.includes('g.co/kgs') ||
      lower.includes('share.google')
    ) {
      return {
        kind: 'short_gmaps',
        googleMapsUrl: detectedUrl,
        extractedName,
      };
    }

    if (
      lower.includes('google.com/maps') ||
      lower.includes('maps.google.') ||
      lower.includes('google.com.ph/maps')
    ) {
      return {
        kind: 'gmaps_no_coords',
        googleMapsUrl: detectedUrl,
        extractedName,
      };
    }

    return {
      kind: 'other_url',
      googleMapsUrl: detectedUrl,
    };
  }

  return { kind: 'text' };
}

/**
 * Unwraps Google consent/redirect wrapper URLs (e.g. consent.google.com/m?continue=...)
 * so embedded Google Maps coordinates are never lost when expanding short links.
 */
function unwrapRedirectUrl(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    if (
      u.hostname.includes('consent.google.') ||
      u.hostname.includes('google.com')
    ) {
      const cont = u.searchParams.get('continue') || u.searchParams.get('url');
      if (cont && /^https?:\/\//i.test(cont)) {
        return cont;
      }
    }
  } catch {
    // Ignore invalid URL
  }
  return urlStr;
}

export interface ShortLinkResolveResult {
  ok: boolean;
  resolvedUrl?: string;
  analysis?: LocationInputAnalysis;
  reason?: 'offline' | 'rate_limited' | 'no_coords' | 'failed';
}

const shortLinkCache = new Map<string, ShortLinkResolveResult>();

/**
 * Expands shortened Google Maps share links (maps.app.goo.gl, goo.gl/maps, g.co/kgs)
 * 100% client-side using the CORS-enabled unshorten.me JSON endpoint,
 * then unwraps any consent.google.com wrapper and extracts exact pin coordinates.
 */
export async function resolveShortMapsUrl(
  shortUrl: string
): Promise<ShortLinkResolveResult> {
  const cleanUrl = shortUrl.trim();
  if (!cleanUrl) return { ok: false, reason: 'failed' };

  const cached = shortLinkCache.get(cleanUrl);
  if (cached) return cached;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, reason: 'offline' };
  }

  try {
    const endpoint = `https://unshorten.me/json/${encodeURIComponent(cleanUrl)}`;
    const res = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7500),
    });

    if (res.status === 429) {
      return { ok: false, reason: 'rate_limited' };
    }
    if (!res.ok) {
      return { ok: false, reason: 'failed' };
    }

    const data = (await res.json()) as {
      success?: boolean;
      resolved_url?: string;
      error?: string;
    };

    if (!data?.success || !data.resolved_url) {
      const isLimit =
        typeof data?.error === 'string' &&
        data.error.toLowerCase().includes('limit');
      return { ok: false, reason: isLimit ? 'rate_limited' : 'failed' };
    }

    const unwrapped = unwrapRedirectUrl(data.resolved_url);
    const analysis = analyzeLocationInput(unwrapped);

    const result: ShortLinkResolveResult =
      analysis.kind === 'coords'
        ? { ok: true, resolvedUrl: unwrapped, analysis }
        : {
            ok: false,
            resolvedUrl: unwrapped,
            analysis,
            reason: 'no_coords',
          };

    shortLinkCache.set(cleanUrl, result);
    return result;
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/**
 * Parses coordinates from either raw "lat, lng" text or a pasted Google Maps URL.
 */
export function parseLocationFromText(raw: string): ParsedLocationResult | null {
  const analysis = analyzeLocationInput(raw);
  return analysis.coords ?? null;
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
    `&viewbox=123.64,11.32,123.86,11.09&bounded=1` +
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
