import { DailyWeather, WeatherState } from '../types';
import {
  DEFAULT_TRIP_DATES,
  formatDayShort,
  formatTripRange,
  TripDates,
} from '../utils/dates';

export const SANTA_FE_COORDS = {
  lat: 11.1536,
  lon: 123.809,
};

const WEATHER_CACHE_STORAGE_KEY = 'bantayan2027_weather_cache_v1';

/** Build fallback outlook labeled with the user's selected 3 trip dates */
export function buildFallbackWeather(
  tripDates: TripDates = DEFAULT_TRIP_DATES
): WeatherState {
  const rangeLabel = formatTripRange(tripDates);
  return {
    source: 'jan2027-forecast',
    updatedAt: `Curated ${rangeLabel} outlook`,
    note: 'Mostly sunny to partly cloudy, smooth-to-slight seas (0.5–2 ft / 0.15–0.6 m), no LPA/typhoon monitored. Breezy NE Amihan winds expected on Day 2.',
    days: [
      {
        date: tripDates[1],
        dayLabel: formatDayShort(tripDates[1]),
        condition: 'Mostly Sunny',
        icon: 'sun',
        tempMin: 26,
        tempMax: 30,
        rainChance: 15,
        windKmh: 16,
        windDir: 'NE',
        waveHeightM: '0.2–0.4 m (0.5–1.3 ft)',
        seaState: 'Smooth to slight',
      },
      {
        date: tripDates[2],
        dayLabel: formatDayShort(tripDates[2]),
        condition: 'Partly Cloudy & Breezy',
        icon: 'wind',
        tempMin: 26,
        tempMax: 29,
        rainChance: 25,
        windKmh: 24,
        windDir: 'NE Amihan',
        waveHeightM: '0.3–0.6 m (1–2 ft)',
        seaState: 'Slight • morning best for Virgin Island',
      },
      {
        date: tripDates[3],
        dayLabel: formatDayShort(tripDates[3]),
        condition: 'Partly Cloudy',
        icon: 'partly-cloudy',
        tempMin: 26,
        tempMax: 30,
        rainChance: 20,
        windKmh: 18,
        windDir: 'NE',
        waveHeightM: '0.2–0.5 m (0.7–1.6 ft)',
        seaState: 'Smooth to slight',
      },
    ],
  };
}

export const FALLBACK_JAN_2027_WEATHER: WeatherState =
  buildFallbackWeather(DEFAULT_TRIP_DATES);

function mapWmoCode(
  code: number,
  windKmh: number
): {
  condition: string;
  icon: DailyWeather['icon'];
} {
  if (code <= 1) return { condition: 'Mostly Sunny', icon: 'sun' };
  if (code <= 3) {
    return windKmh >= 22
      ? { condition: 'Partly Cloudy & Breezy', icon: 'wind' }
      : { condition: 'Partly Cloudy', icon: 'partly-cloudy' };
  }
  if (code >= 51 && code <= 99) {
    return { condition: 'Passing Showers', icon: 'cloud-rain' };
  }
  return { condition: 'Partly Cloudy', icon: 'partly-cloudy' };
}

function degToCompass(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function formatWaveHeight(meters: number | null | undefined): {
  waveHeightM: string;
  seaState: string;
} {
  if (meters == null || Number.isNaN(meters)) {
    return { waveHeightM: '0.2–0.6 m (0.5–2 ft)', seaState: 'Smooth to slight' };
  }
  const ft = meters * 3.28084;
  const seaState =
    meters < 0.3
      ? 'Calm to smooth'
      : meters <= 0.7
      ? 'Smooth to slight'
      : meters <= 1.25
      ? 'Slight to moderate'
      : 'Moderate — check Coast Guard';
  return {
    waveHeightM: `~${meters.toFixed(2)} m (${ft.toFixed(1)} ft)`,
    seaState,
  };
}

function loadCachedWeather(tripDates: TripDates): WeatherState | null {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { key: string; state: WeatherState };
    const key = `${tripDates[1]}|${tripDates[2]}|${tripDates[3]}`;
    if (parsed?.key === key && parsed?.state?.days?.length === 3) {
      return {
        ...parsed.state,
        updatedAt: `${parsed.state.updatedAt} (Offline Cache)`,
      };
    }
  } catch {}
  return null;
}

function saveCachedWeather(tripDates: TripDates, state: WeatherState): void {
  try {
    const key = `${tripDates[1]}|${tripDates[2]}|${tripDates[3]}`;
    localStorage.setItem(
      WEATHER_CACHE_STORAGE_KEY,
      JSON.stringify({ key, state })
    );
  } catch {}
}

/**
 * Fetches live forecast & marine wave data from Open-Meteo (free, no API key)
 * for Santa Fe (11.1536, 123.8090) matching the user's selected trip dates.
 * Automatically falls back to cached live weather when offline, or curated outlook if outside Open-Meteo's 16-day window.
 */
export async function fetchSantaFeWeather(
  tripDates: TripDates = DEFAULT_TRIP_DATES
): Promise<WeatherState> {
  const fallback = buildFallbackWeather(tripDates);
  const targetDates = [tripDates[1], tripDates[2], tripDates[3]];

  try {
    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${SANTA_FE_COORDS.lat}&longitude=${SANTA_FE_COORDS.lon}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant` +
      `&timezone=Asia%2FManila&forecast_days=16`;

    const marineUrl =
      `https://marine-api.open-meteo.com/v1/marine?latitude=${SANTA_FE_COORDS.lat}&longitude=${SANTA_FE_COORDS.lon}` +
      `&daily=wave_height_max&timezone=Asia%2FManila&forecast_days=16`;

    const [wRes, mRes] = await Promise.all([
      fetch(weatherUrl, { signal: AbortSignal.timeout(6500) }),
      fetch(marineUrl, { signal: AbortSignal.timeout(6500) }).catch(() => null),
    ]);

    if (!wRes.ok) return loadCachedWeather(tripDates) ?? fallback;
    const wData = await wRes.json();
    const mData = mRes && mRes.ok ? await mRes.json() : null;

    const times: string[] = wData?.daily?.time ?? [];
    const marineTimes: string[] = mData?.daily?.time ?? [];
    const marineWaves: number[] = mData?.daily?.wave_height_max ?? [];

    const matchedIndices = targetDates.map((d) => times.indexOf(d));
    if (matchedIndices.some((idx) => idx === -1)) {
      return fallback;
    }

    const days: DailyWeather[] = targetDates.map((dateStr, i) => {
      const idx = matchedIndices[i];
      const windKmh = Math.round(wData.daily.wind_speed_10m_max?.[idx] ?? 18);
      const code = wData.daily.weather_code?.[idx] ?? 2;
      const mapped = mapWmoCode(code, windKmh);
      const windDeg = wData.daily.wind_direction_10m_dominant?.[idx] ?? 45;
      const mIdx = marineTimes.indexOf(dateStr);
      const waveInfo = formatWaveHeight(mIdx !== -1 ? marineWaves[mIdx] : null);

      return {
        date: dateStr,
        dayLabel: formatDayShort(dateStr),
        condition: mapped.condition,
        icon: mapped.icon,
        tempMin: Math.round(wData.daily.temperature_2m_min?.[idx] ?? 26),
        tempMax: Math.round(wData.daily.temperature_2m_max?.[idx] ?? 30),
        rainChance: Math.round(
          wData.daily.precipitation_probability_max?.[idx] ?? 20
        ),
        windKmh,
        windDir: degToCompass(windDeg),
        waveHeightM: waveInfo.waveHeightM,
        seaState: waveInfo.seaState,
      };
    });

    const nowStr = new Date().toLocaleTimeString('en-PH', {
      hour: 'numeric',
      minute: '2-digit',
    });

    const liveState: WeatherState = {
      source: 'open-meteo-live',
      updatedAt: `Live Open-Meteo • ${nowStr}`,
      note: 'Live weather & marine forecast for Santa Fe (11.1536°N, 123.8090°E) via Open-Meteo. Always cross-check PAGASA Gale Warnings before boarding ferries or boats.',
      days,
    };
    saveCachedWeather(tripDates, liveState);
    return liveState;
  } catch {
    return loadCachedWeather(tripDates) ?? fallback;
  }
}
