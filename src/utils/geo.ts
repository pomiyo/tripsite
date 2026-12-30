import { Place } from '../types';

/** Haversine straight-line distance in kilometers */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface RouteEstimate {
  distanceText: string;
  durationText: string;
  distanceKm: number;
  durationMin: number;
  mode: 'walk' | 'trike' | 'boat';
  isSamePoint: boolean;
}

function parseMinutesFromText(durationText: string, fallback: number): number {
  const match = durationText.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : fallback;
}

/**
 * Computes realistic Bantayan Island travel distance & duration between two pins.
 * Single source of truth for both PlacesExplorer and CustomItineraryBuilder stats.
 */
export function estimateTravelBetween(from: Place, to: Place): RouteEstimate {
  if (from.id === to.id) {
    return {
      distanceText: '0 m',
      durationText: 'Starting point',
      distanceKm: 0,
      durationMin: 0,
      mode: 'walk',
      isSamePoint: true,
    };
  }

  // Exact verified reference from Kota Beach
  if (from.id === 'kota-beach') {
    const mins = parseMinutesFromText(
      to.refFromKota.durationText,
      Math.max(4, Math.round((to.refFromKota.distanceKm / 25) * 60))
    );
    return {
      distanceText: to.refFromKota.label,
      durationText: to.refFromKota.durationText,
      distanceKm: to.refFromKota.distanceKm,
      durationMin: mins,
      mode: to.refFromKota.mode,
      isSamePoint: false,
    };
  }

  // Exact verified pairs from itinerary
  const pairKey = [from.id, to.id].sort().join('__');
  const exactPairs: Record<string, RouteEstimate> = {
    'kota-beach__mj-square': {
      distanceText: '550 m',
      durationText: '~7 min walk',
      distanceKm: 0.55,
      durationMin: 7,
      mode: 'walk',
      isSamePoint: false,
    },
    'ayo-cafe__sugar-beach': {
      distanceText: '850 m',
      durationText: '~11 min walk',
      distanceKm: 0.85,
      durationMin: 11,
      mode: 'walk',
      isSamePoint: false,
    },
    'omagieca-mangrove__sandira-beach': {
      distanceText: '3.8 km',
      durationText: '~10 min trike',
      distanceKm: 3.8,
      durationMin: 10,
      mode: 'trike',
      isSamePoint: false,
    },
    'omagieca-mangrove__st-peter-parish': {
      distanceText: '4.7 km',
      durationText: '~12 min trike',
      distanceKm: 4.7,
      durationMin: 12,
      mode: 'trike',
      isSamePoint: false,
    },
    'bantayan-dried-fish-market__st-peter-parish': {
      distanceText: '220 m',
      durationText: '~3 min walk',
      distanceKm: 0.22,
      durationMin: 3,
      mode: 'walk',
      isSamePoint: false,
    },
  };
  if (exactPairs[pairKey]) {
    return exactPairs[pairKey];
  }

  const straightKm = haversineKm(from.lat, from.lng, to.lat, to.lng);

  // Offshore boat routes (Virgin Island & Hilantagaan Island)
  const isOffshore = (p: Place) =>
    p.id === 'virgin-island' ||
    p.id === 'hilantagaan-island' ||
    p.area === 'Offshore Santa Fe';
  if (isOffshore(from) || isOffshore(to)) {
    const seaKm = Math.max(straightKm * 1.15, 1);
    const mins = Math.max(20, Math.round((seaKm / 18) * 60));
    return {
      distanceText: `${seaKm.toFixed(1)} km by sea`,
      durationText: `~${mins} min boat`,
      distanceKm: seaKm,
      durationMin: mins,
      mode: 'boat',
      isSamePoint: false,
    };
  }

  // Road distance multiplier for Bantayan coastal roads
  const roadKm = straightKm * 1.24;
  if (roadKm < 1.1) {
    const meters = Math.max(50, Math.round((roadKm * 1000) / 50) * 50);
    const walkMins = Math.max(2, Math.round(roadKm * 13));
    return {
      distanceText: `${meters} m`,
      durationText: `~${walkMins} min walk`,
      distanceKm: meters / 1000,
      durationMin: walkMins,
      mode: 'walk',
      isSamePoint: false,
    };
  }

  // Tricycle / multicab speed (~26 km/h average)
  const trikeMins = Math.max(5, Math.round((roadKm / 26) * 60));
  return {
    distanceText: `${roadKm.toFixed(1)} km`,
    durationText: `~${trikeMins} min trike`,
    distanceKm: roadKm,
    durationMin: trikeMins,
    mode: 'trike',
    isSamePoint: false,
  };
}

export function googleMapsUrl(lat: number, lng: number, label?: string): string {
  const q = label ? `${lat},${lng} (${label})` : `${lat},${lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
