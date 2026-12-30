import { Place } from '../types';

export interface DailyWindow {
  /** Minutes since midnight (0–1439) */
  openMin: number;
  /** Minutes since midnight; values > 1440 represent closing past midnight (e.g. 2:00 AM = 1560) */
  closeMin: number;
}

export interface PlaceScheduleSpec {
  is24h?: boolean;
  /** Default daily window (used for all days unless overridden in `byDay`) */
  daily?: DailyWindow;
  /** Optional per-weekday overrides: 0=Sun, 1=Mon, ..., 6=Sat (`null` = closed that day) */
  byDay?: Partial<Record<number, DailyWindow | null>>;
  /** Clean short display range shown on cards */
  compactRange: string;
  /** Explicit opening time label */
  openLabel: string;
  /** Explicit closing time label */
  closeLabel: string;
  /** Optional qualifier (e.g. "Closed Tue", "Dinner only", "Confirm locally") */
  note?: string;
  /** True when official hours are unposted / estimated */
  approximate?: boolean;
}

const hm = (h: number, m = 0) => h * 60 + m;

/**
 * Verified opening & closing schedules for all 48 Bantayan Island (Santa Fe, Bantayan, Madridejos & Offshore) spots.
 * All times are in Philippine Standard Time (Asia/Manila, UTC+8).
 */
export const PLACE_SCHEDULES: Record<string, PlaceScheduleSpec> = {
  'kota-beach': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'No closing time',
  },
  'mj-square': {
    daily: { openMin: hm(7, 0), closeMin: hm(24, 0) },
    compactRange: '7:00 AM – 12:00 AM',
    openLabel: '7:00 AM',
    closeLabel: '10:00 PM – 12:00 AM',
    note: 'Dining strip peaks 6–10 PM',
  },
  'virgin-island': {
    daily: { openMin: hm(8, 0), closeMin: hm(16, 0) },
    compactRange: '8:00 AM – 4:00 PM',
    openLabel: '8:00 AM',
    closeLabel: '4:00 PM',
    note: 'Boat tours; best 8 AM–12 PM',
  },
  'sandira-beach': {
    daily: { openMin: hm(6, 0), closeMin: hm(17, 30) },
    compactRange: '6:00 AM – 5:30 PM',
    openLabel: '6:00 AM',
    closeLabel: '5:30 PM',
  },
  'omagieca-mangrove': {
    daily: { openMin: hm(6, 0), closeMin: hm(18, 0) },
    compactRange: '6:00 AM – 6:00 PM',
    openLabel: '6:00 AM',
    closeLabel: '6:00 PM',
  },
  'st-peter-parish': {
    is24h: true,
    compactRange: 'Open 24h (Plaza)',
    openLabel: 'Open 24 hours',
    closeLabel: 'Open plaza',
    note: 'Best 4:30–6:30 PM (church interior closed)',
  },
  'sugar-beach': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'No closing time',
    note: 'Best 6:30–8:30 AM',
  },
  'ayo-cafe': {
    daily: { openMin: hm(6, 0), closeMin: hm(23, 0) },
    compactRange: '6:00 AM – 11:00 PM',
    openLabel: '6:00 AM',
    closeLabel: '11:00 PM',
  },
  'bantayan-dried-fish-market': {
    daily: { openMin: hm(5, 0), closeMin: hm(19, 0) },
    compactRange: '5:00 AM – 7:00 PM',
    openLabel: '5:00 AM',
    closeLabel: '7:00 PM',
  },
  'bantayan-burrito-company': {
    daily: { openMin: hm(10, 0), closeMin: hm(22, 0) },
    compactRange: '10:00 AM – 10:00 PM',
    openLabel: '10:00 AM',
    closeLabel: '10:00 PM',
  },
  'stumble-inn-beach-club': {
    daily: { openMin: hm(8, 30), closeMin: hm(22, 0) },
    compactRange: '8:30 AM – 10:00 PM',
    openLabel: '8:30 AM',
    closeLabel: '10:00 PM',
  },
  'larrys-sarapoi': {
    daily: { openMin: hm(17, 0), closeMin: hm(22, 0) },
    compactRange: '5:00 PM – 10:00 PM',
    openLabel: '5:00 PM',
    closeLabel: '10:00 PM',
    note: 'Dinner only',
  },
  'pizzeria-la-filomina': {
    daily: { openMin: hm(11, 30), closeMin: hm(21, 30) },
    compactRange: '11:30 AM – 9:30 PM',
    openLabel: '11:30 AM',
    closeLabel: '9:30 PM',
  },
  'coucou-bar-hotel': {
    daily: { openMin: hm(7, 0), closeMin: hm(23, 0) },
    compactRange: '7:00 AM – 11:00 PM',
    openLabel: '7:00 AM',
    closeLabel: '11:00 PM',
  },
  liquido: {
    daily: { openMin: hm(15, 0), closeMin: hm(26, 0) },
    compactRange: '3:00 PM – 2:00 AM',
    openLabel: '3:00 PM',
    closeLabel: '2:00 AM',
    note: 'Late-night bar',
  },
  'tapamaster-bantayan-island': {
    daily: { openMin: hm(10, 0), closeMin: hm(24, 0) },
    compactRange: '~10:00 AM – 12:00 AM',
    openLabel: '~10:00 AM',
    closeLabel: '~12:00 AM',
    note: 'Confirm locally (unposted)',
    approximate: true,
  },
  'izla-sugba': {
    daily: { openMin: hm(9, 0), closeMin: hm(21, 0) },
    compactRange: '9:00 AM – 9:00 PM',
    openLabel: '9:00 AM',
    closeLabel: '9:00 PM',
  },
  'tiki-bar-bantayan': {
    daily: { openMin: hm(7, 0), closeMin: hm(23, 0) },
    compactRange: '7:00 AM – 11:00 PM',
    openLabel: '7:00 AM',
    closeLabel: '11:00 PM',
  },
  'the-hungry-beach-co': {
    daily: { openMin: hm(8, 0), closeMin: hm(25, 0) },
    compactRange: '8:00 AM – 1:00 AM',
    openLabel: '8:00 AM',
    closeLabel: '1:00 AM',
  },
  'abtanan-sa-isla': {
    daily: { openMin: hm(11, 0), closeMin: hm(21, 0) },
    byDay: {
      5: { openMin: hm(11, 0), closeMin: hm(23, 0) },
      6: { openMin: hm(11, 0), closeMin: hm(23, 0) },
      0: { openMin: hm(11, 0), closeMin: hm(23, 0) },
    },
    compactRange: '11:00 AM – 9/11 PM',
    openLabel: '11:00 AM',
    closeLabel: '9:00 PM (11 PM Fri–Sun)',
    note: 'Open till 11 PM Fri–Sun',
  },
  'thai-phoon': {
    daily: { openMin: hm(11, 0), closeMin: hm(21, 0) },
    byDay: {
      2: null, // Closed Tuesdays
      5: { openMin: hm(11, 0), closeMin: hm(22, 0) },
      6: { openMin: hm(11, 0), closeMin: hm(22, 0) },
      0: { openMin: hm(11, 0), closeMin: hm(22, 0) },
    },
    compactRange: '11:00 AM – 9/10 PM',
    openLabel: '11:00 AM',
    closeLabel: '9:00 PM (10 PM Fri–Sun)',
    note: 'Closed Tuesdays',
  },
  'everyday-sunday-cafe': {
    daily: { openMin: hm(7, 0), closeMin: hm(20, 0) },
    byDay: {
      2: { openMin: hm(7, 0), closeMin: hm(14, 0) },
      3: { openMin: hm(7, 0), closeMin: hm(14, 0) },
    },
    compactRange: '7:00 AM – 8:00 PM',
    openLabel: '7:00 AM',
    closeLabel: '8:00 PM (2 PM Tue–Wed)',
    note: 'Closes 2 PM Tue–Wed',
  },
  'kermits-cafe-and-pastry': {
    daily: { openMin: hm(9, 0), closeMin: hm(21, 0) },
    compactRange: '9:00 AM – 9:00 PM',
    openLabel: '9:00 AM',
    closeLabel: '9:00 PM',
  },
  'diegos-kitchen': {
    daily: { openMin: hm(10, 0), closeMin: hm(20, 30) },
    compactRange: '10:00 AM – 8:30 PM',
    openLabel: '10:00 AM',
    closeLabel: '8:30 PM',
    note: 'Confirm locally',
    approximate: true,
  },
  'kota-beach-resort': {
    daily: { openMin: hm(8, 0), closeMin: hm(21, 0) },
    compactRange: '8:00 AM – 9:00 PM',
    openLabel: '8:00 AM',
    closeLabel: '9:00 PM',
    note: 'Restaurant & walk-ins',
  },
  'amihan-beach-cabanas': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'Resort open 24h',
  },
  'ogtong-cave-resort': {
    is24h: true,
    compactRange: 'Open 24h (Resort)',
    openLabel: 'Open 24 hours',
    closeLabel: 'Resort open 24h',
    note: 'Cave closed post-earthquake',
  },
  'anika-island-resort': {
    daily: { openMin: hm(6, 0), closeMin: hm(22, 0) },
    compactRange: '6:00 AM – 10:00 PM',
    openLabel: '6:00 AM',
    closeLabel: '10:00 PM',
    note: 'Day-use 8 AM–8 PM',
  },
  'santa-fe-beach-club': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'Resort open 24h',
  },
  'la-playa-estrella-beach-resort': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'Resort open 24h',
  },
  'marlins-beach-resort': {
    daily: { openMin: hm(6, 0), closeMin: hm(21, 0) },
    compactRange: '~6:00 AM – 9:00 PM',
    openLabel: '~6:00 AM',
    closeLabel: '~9:00 PM',
    note: 'Front desk & dining; confirm directly',
    approximate: true,
  },
  'kandugyap-house-by-the-sea': {
    daily: { openMin: hm(9, 0), closeMin: hm(20, 0) },
    compactRange: '9:00 AM – 8:00 PM',
    openLabel: '9:00 AM',
    closeLabel: '8:00 PM',
    note: 'Front desk hours',
  },
  'jellys-haven-resort': {
    daily: { openMin: hm(6, 0), closeMin: hm(24, 0) },
    compactRange: '6:00 AM – 12:00 AM',
    openLabel: '6:00 AM',
    closeLabel: '12:00 AM',
  },
  'beach-placid-resort': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'Resort open 24h',
  },
  'hoyohoy-villas': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'Resort open 24h',
  },
  'sta-fe-public-market': {
    daily: { openMin: hm(5, 30), closeMin: hm(23, 0) },
    compactRange: '5:30 AM – 11:00 PM',
    openLabel: '5:30 AM',
    closeLabel: '11:00 PM',
  },
  'bantayan-island-nature-park': {
    daily: { openMin: hm(8, 0), closeMin: hm(22, 0) },
    compactRange: '8:00 AM – 10:00 PM',
    openLabel: '8:00 AM',
    closeLabel: '10:00 PM',
  },
  'the-ruins': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'Sightseeing only',
  },
  'madridejos-kota-park': {
    daily: { openMin: hm(5, 0), closeMin: hm(21, 0) },
    compactRange: '5:00 AM – 9:00 PM',
    openLabel: '5:00 AM',
    closeLabel: '9:00 PM',
    note: 'Best at sunset (4:45–6:00 PM)',
  },
  'lawisanon-cafe-madridejos': {
    daily: { openMin: hm(7, 0), closeMin: hm(20, 0) },
    compactRange: '7:00 AM – 8:00 PM',
    openLabel: '7:00 AM',
    closeLabel: '8:00 PM',
    approximate: true,
  },
  'madridejos-fish-port': {
    daily: { openMin: hm(4, 30), closeMin: hm(19, 0) },
    compactRange: '4:30 AM – 7:00 PM',
    openLabel: '4:30 AM',
    closeLabel: '7:00 PM',
    note: 'Fresh catch peaks 5:30–8:00 AM',
  },
  'madridejos-parish-plaza': {
    daily: { openMin: hm(6, 0), closeMin: hm(20, 0) },
    compactRange: '6:00 AM – 8:00 PM',
    openLabel: '6:00 AM',
    closeLabel: '8:00 PM',
  },
  'maalat-baywalk': {
    is24h: true,
    compactRange: 'Open 24h',
    openLabel: 'Open 24 hours',
    closeLabel: 'Open promenade',
    note: 'Best at sunset',
  },
  'masters-inn-madridejos': {
    is24h: true,
    compactRange: 'Open 24h (Inn)',
    openLabel: 'Open 24 hours',
    closeLabel: 'Inn open 24h',
    approximate: true,
  },
  'hilantagaan-island': {
    daily: { openMin: hm(8, 0), closeMin: hm(16, 0) },
    compactRange: '8:00 AM – 4:00 PM',
    openLabel: '8:00 AM',
    closeLabel: '4:00 PM',
    note: 'Daylight boat tours',
  },
  'baigad-lagoon-beach': {
    daily: { openMin: hm(7, 30), closeMin: hm(17, 0) },
    compactRange: '7:30 AM – 5:00 PM',
    openLabel: '7:30 AM',
    closeLabel: '5:00 PM',
  },
  'liquido-by-the-c': {
    daily: { openMin: hm(7, 30), closeMin: hm(23, 0) },
    compactRange: '7:30 AM – 11:00 PM',
    openLabel: '7:30 AM',
    closeLabel: '11:00 PM',
  },
  'colina-isla-de-bantayan': {
    daily: { openMin: hm(7, 0), closeMin: hm(18, 0) },
    compactRange: '7:00 AM – 6:00 PM',
    openLabel: '7:00 AM',
    closeLabel: '6:00 PM',
    approximate: true,
  },
};

export interface LiveHoursStatus {
  state: 'open24' | 'open' | 'closed' | 'approx';
  label: string;
}

export interface PlaceHoursInfo {
  openLabel: string;
  closeLabel: string;
  compactRange: string;
  note?: string;
  live: LiveHoursStatus;
}

function getManilaClock(): { day: number; minutes: number } {
  // Pure UTC+8 arithmetic (Asia/Manila has no DST) — immune to local device DST transitions
  const manila = new Date(Date.now() + 8 * 3600000);
  return {
    day: manila.getUTCDay(),
    minutes: manila.getUTCHours() * 60 + manila.getUTCMinutes(),
  };
}

function getWindowForDay(
  spec: PlaceScheduleSpec,
  day: number
): DailyWindow | null {
  if (spec.byDay && day in spec.byDay) {
    return spec.byDay[day] ?? null;
  }
  return spec.daily ?? null;
}

export function getPlaceHoursInfo(place: Place): PlaceHoursInfo {
  const spec = PLACE_SCHEDULES[place.id];
  if (!spec) {
    return {
      openLabel: place.hours,
      closeLabel: '',
      compactRange: place.hours,
      live: { state: 'approx', label: 'Check hours' },
    };
  }

  if (spec.is24h) {
    return {
      openLabel: spec.openLabel,
      closeLabel: spec.closeLabel,
      compactRange: spec.compactRange,
      note: spec.note,
      live: { state: 'open24', label: 'Open 24h' },
    };
  }

  const { day, minutes } = getManilaClock();
  const todayWin = getWindowForDay(spec, day);
  const prevDay = (day + 6) % 7;
  const prevWin = getWindowForDay(spec, prevDay);

  let isOpenNow = false;
  // Check if still open from previous day's after-midnight closing (e.g. Liquido until 2:00 AM)
  if (prevWin && prevWin.closeMin > 1440 && minutes < prevWin.closeMin - 1440) {
    isOpenNow = true;
  } else if (todayWin && minutes >= todayWin.openMin && minutes < todayWin.closeMin) {
    isOpenNow = true;
  }

  return {
    openLabel: spec.openLabel,
    closeLabel: spec.closeLabel,
    compactRange: spec.compactRange,
    note: spec.note,
    live: spec.approximate
      ? { state: 'approx', label: isOpenNow ? 'Likely open' : 'Confirm hours' }
      : isOpenNow
      ? { state: 'open', label: 'Open now' }
      : { state: 'closed', label: 'Closed now' },
  };
}
