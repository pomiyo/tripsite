export type PlaceCategory =
  | 'Beaches'
  | 'Food & Eats'
  | 'Cafes'
  | 'Bars & Nightlife'
  | 'Resorts'
  | 'Nature & Culture'
  | 'Markets';

export type CategoryFilter = 'All' | PlaceCategory;

export interface PlacePhoto {
  /** Local relative path `./images/<slug>.jpg` */
  url: string;
  /** Local relative category fallback `./images/fallback-<category>.jpg` */
  fallbackUrl: string;
  caption: string;
  credit: string;
  /** Coastal gradient fallback if offline or both images fail */
  fallbackGradient: string;
}

export type PlaceArea =
  | 'Santa Fe'
  | 'Bantayan Center'
  | 'Madridejos'
  | 'Offshore Santa Fe';

export type AreaFilter = 'All' | PlaceArea;

export interface Place {
  id: string;
  /** Slug matching `./images/<slug>.jpg` */
  slug: string;
  name: string;
  area: PlaceArea;
  address?: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  rating?: number;
  reviewCount?: string;
  fee: string;
  feeShort: string;
  hours: string;
  tagline: string;
  description: string;
  tips: string[];
  /** Verified Google Maps venue URL for "Latest Photos (Google Maps)" */
  googleMapsUrl?: string;
  /** Optional safety/closure warning badge shown prominently on card & detail view */
  warningBadge?: string;
  /** Reference distance/time from Kota Beach / Santa Fe Proper */
  refFromKota: {
    distanceKm: number;
    label: string;
    mode: 'walk' | 'trike' | 'boat';
    durationText: string;
  };
  photos: PlacePhoto[];
}

export interface ItineraryStop {
  id: string;
  placeId: string;
  order: number;
  timeRange: string;
  title: string;
  activity: string;
  legFromPrev?: {
    distanceText: string;
    durationText: string;
    mode: 'walk' | 'trike' | 'boat' | 'ferry';
    note?: string;
  };
  tip: string;
}

export interface DayPlan {
  day: 1 | 2 | 3;
  subtitle: string;
  transitBanner?: {
    title: string;
    time: string;
    steps: string[];
    alert?: string;
  };
  departureNote?: {
    title: string;
    time: string;
    detail: string;
  };
  stops: ItineraryStop[];
}

export interface DailyWeather {
  date: string; // YYYY-MM-DD
  dayLabel: string;
  condition: string;
  icon: 'sun' | 'partly-cloudy' | 'wind' | 'cloud-rain';
  tempMin: number;
  tempMax: number;
  rainChance: number;
  windKmh: number;
  windDir: string;
  waveHeightM: string;
  seaState: string;
}

export interface WeatherState {
  source: 'open-meteo-live' | 'jan2027-forecast';
  updatedAt: string;
  note: string;
  days: DailyWeather[];
}

export interface SharedExpense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splitAmong: string[];
  category:
    | 'Boat & Tours'
    | 'Food & Drinks'
    | 'Transport'
    | 'Stay & Fees'
    | 'Other';
  createdAt: number;
}

export type TripDay = 1 | 2 | 3;

export interface CustomPlaceData {
  name: string;
  category: PlaceCategory;
  area: Place['area'];
  address?: string;
  lat?: number;
  lng?: number;
  hours?: string;
  feePerPax?: number;
  googleMapsUrl?: string;
}

export interface CustomStop {
  uid: string;
  placeId: string;
  customPlace?: CustomPlaceData;
  time?: string;
  note?: string;
}

export type CustomPlan = Record<TripDay, CustomStop[]>;

