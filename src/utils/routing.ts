import { haversineKm } from './geo';

export type LatLngPoint = [number, number];

const ROUTE_CACHE_STORAGE_KEY = 'bantayan2027_osrm_routes_v1';
const MAX_STORED_ROUTES = 80;

const memoryCache = new Map<string, LatLngPoint[]>();
const inFlight = new Map<string, Promise<LatLngPoint[] | null>>();
let storageHydrated = false;

function roundCoord(n: number): number {
  return Math.round(n * 100000) / 100000;
}

export function makeRouteKey(from: LatLngPoint, to: LatLngPoint): string {
  return `${roundCoord(from[0])},${roundCoord(from[1])}->${roundCoord(
    to[0]
  )},${roundCoord(to[1])}`;
}

function hydrateStorageCache(): void {
  if (storageHydrated) return;
  storageHydrated = true;
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(ROUTE_CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, LatLngPoint[]>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [k, pts] of Object.entries(parsed)) {
      if (Array.isArray(pts) && pts.length >= 2) {
        memoryCache.set(k, pts);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function persistStorageCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Array.from(memoryCache.entries()).slice(-MAX_STORED_ROUTES);
    const obj: Record<string, LatLngPoint[]> = {};
    for (const [k, pts] of entries) {
      obj[k] = pts;
    }
    localStorage.setItem(ROUTE_CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota errors
  }
}

/** Synchronously returns a cached road polyline if already fetched before. */
export function getCachedRoadGeometry(
  from: LatLngPoint,
  to: LatLngPoint
): LatLngPoint[] | null {
  hydrateStorageCache();
  const key = makeRouteKey(from, to);
  const direct = memoryCache.get(key);
  if (direct) return direct;

  // Also reuse reversed cached road geometry for instant rendering when backtracking
  const reverseKey = makeRouteKey(to, from);
  const reversed = memoryCache.get(reverseKey);
  if (reversed) {
    return [...reversed].reverse();
  }
  return null;
}

/**
 * Fetches real road-following coordinates from the free, zero-API-key OSRM
 * OpenStreetMap routing engine and caches them in memory + localStorage
 * (so previously loaded routes keep following roads even offline).
 */
export async function fetchRoadGeometry(
  from: LatLngPoint,
  to: LatLngPoint
): Promise<LatLngPoint[] | null> {
  hydrateStorageCache();

  const straightKm = haversineKm(from[0], from[1], to[0], to[1]);
  if (straightKm < 0.08) {
    return [from, to];
  }

  const key = makeRouteKey(from, to);
  const cached = memoryCache.get(key);
  if (cached) return cached;

  const existing = inFlight.get(key);
  if (existing) return existing;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return getCachedRoadGeometry(from, to);
  }

  const promise = (async (): Promise<LatLngPoint[] | null> => {
    try {
      // OSRM expects lon,lat order
      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${from[1].toFixed(6)},${from[0].toFixed(6)};` +
        `${to[1].toFixed(6)},${to[0].toFixed(6)}` +
        `?overview=full&geometries=geojson`;

      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) return null;

      const data = (await res.json()) as {
        code?: string;
        routes?: Array<{
          distance?: number;
          geometry?: { coordinates?: [number, number][] };
        }>;
      };

      const route = data?.routes?.[0];
      const rawCoords = route?.geometry?.coordinates;
      if (!rawCoords || rawCoords.length < 2) return null;

      // Sanity check against absurd detours (e.g. snapped across water)
      const routeKm = (route.distance ?? 0) / 1000;
      if (routeKm > Math.max(straightKm * 4 + 3, 45)) {
        return null;
      }

      const latLngs: LatLngPoint[] = rawCoords.map(([lng, lat]) => [
        roundCoord(lat),
        roundCoord(lng),
      ]);

      // Seamlessly connect the exact pin centers if slightly off-road (e.g. beachfront)
      const first = latLngs[0];
      if (haversineKm(from[0], from[1], first[0], first[1]) > 0.008) {
        latLngs.unshift([roundCoord(from[0]), roundCoord(from[1])]);
      }
      const last = latLngs[latLngs.length - 1];
      if (haversineKm(to[0], to[1], last[0], last[1]) > 0.008) {
        latLngs.push([roundCoord(to[0]), roundCoord(to[1])]);
      }

      memoryCache.set(key, latLngs);
      persistStorageCache();
      return latLngs;
    } catch {
      return null;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}

/**
 * Generates a gentle curved nautical path for boat / island-hopping legs
 * (e.g., Santa Fe <-> Virgin Island) so sea crossings stay distinct from roads.
 */
export function buildCurvedSeaPath(
  from: LatLngPoint,
  to: LatLngPoint,
  steps = 18
): LatLngPoint[] {
  const dLat = to[0] - from[0];
  const dLng = to[1] - from[1];
  const dist = Math.hypot(dLat, dLng);
  if (dist < 0.0005) return [from, to];

  // Subtle eastward bow over open sea
  const midLat = (from[0] + to[0]) / 2;
  const midLng = (from[1] + to[1]) / 2;
  const nx = -dLng / dist;
  const ny = dLat / dist;
  const curveOffset = Math.min(dist * 0.16, 0.012);
  const ctrlLat = midLat + nx * curveOffset;
  const ctrlLng = midLng + ny * curveOffset;

  const pts: LatLngPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lat = inv * inv * from[0] + 2 * inv * t * ctrlLat + t * t * to[0];
    const lng = inv * inv * from[1] + 2 * inv * t * ctrlLng + t * t * to[1];
    pts.push([lat, lng]);
  }
  return pts;
}

/**
 * Returns the exact point at `fraction` (0..1) along the true length of a
 * multi-segment polyline so distance pills sit cleanly ON the road curve.
 */
export function getPointAlongPolyline(
  points: LatLngPoint[],
  fraction = 0.5
): LatLngPoint {
  if (points.length === 0) return [11.1555, 123.8071];
  if (points.length === 1) return points[0];

  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = Math.hypot(
      points[i + 1][0] - points[i][0],
      points[i + 1][1] - points[i][1]
    );
    segLens.push(d);
    total += d;
  }

  if (total === 0) return points[0];

  const target = total * Math.max(0.05, Math.min(0.95, fraction));
  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    const len = segLens[i];
    if (acc + len >= target) {
      const localT = len > 0 ? (target - acc) / len : 0;
      return [
        points[i][0] + (points[i + 1][0] - points[i][0]) * localT,
        points[i][1] + (points[i + 1][1] - points[i][1]) * localT,
      ];
    }
    acc += len;
  }
  return points[points.length - 1];
}
