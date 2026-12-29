import React, { useCallback, useEffect, useState } from 'react';
import {
  Bike,
  Calculator,
  CalendarDays,
  Check,
  Compass,
  MapPin,
  Minus,
  Plus,
  Share2,
  Sun,
  Users,
  Waves,
} from 'lucide-react';
import { BudgetCalculator } from './components/BudgetCalculator';
import { ItineraryMode, ItineraryView } from './components/ItineraryView';
import { LocalGuideTools } from './components/LocalGuideTools';
import { MotorcycleGuide } from './components/MotorcycleGuide';
import { PlacesExplorer } from './components/PlacesExplorer';
import {
  FALLBACK_JAN_2027_WEATHER,
  fetchSantaFeWeather,
} from './services/weather';
import { CustomPlan, TripDay, WeatherState } from './types';
import {
  createEmptyCustomPlan,
  CUSTOM_PLAN_STORAGE_KEY,
  decodeCustomPlanFromHash,
  makeStopUid,
} from './utils/customPlan';

type TabId = 'places' | 'itinerary' | 'budget' | 'scooters' | 'guide';

const TRAVELERS_COUNT_KEY = 'bantayan2027_travelers_count';

const TABS: {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'places', label: 'Places & Map', shortLabel: 'Places', icon: MapPin },
  {
    id: 'itinerary',
    label: '3-Day Itinerary',
    shortLabel: 'Itinerary',
    icon: CalendarDays,
  },
  {
    id: 'budget',
    label: 'Budget & Fees',
    shortLabel: 'Budget',
    icon: Calculator,
  },
  {
    id: 'scooters',
    label: 'Motorcycle & Road Rules',
    shortLabel: 'Scooters',
    icon: Bike,
  },
  {
    id: 'guide',
    label: 'Local Guide & Tools',
    shortLabel: 'Guide',
    icon: Compass,
  },
];

function getInitialTab(): TabId {
  if (decodeCustomPlanFromHash(window.location.hash)) {
    return 'itinerary';
  }
  const hash = window.location.hash.replace('#', '') as TabId;
  if (['places', 'itinerary', 'budget', 'scooters', 'guide'].includes(hash)) {
    return hash;
  }
  return 'places';
}

function loadSavedCustomPlan(): CustomPlan {
  try {
    const raw = localStorage.getItem(CUSTOM_PLAN_STORAGE_KEY);
    if (!raw) return createEmptyCustomPlan();
    const parsed = JSON.parse(raw);
    return {
      1: Array.isArray(parsed?.[1]) ? parsed[1] : [],
      2: Array.isArray(parsed?.[2]) ? parsed[2] : [],
      3: Array.isArray(parsed?.[3]) ? parsed[3] : [],
    };
  } catch {
    return createEmptyCustomPlan();
  }
}

function loadSavedTravelersCount(): number {
  try {
    const raw = localStorage.getItem(TRAVELERS_COUNT_KEY);
    const parsed = raw ? parseInt(raw, 10) : 6;
    if (Number.isNaN(parsed)) return 6;
    return Math.max(1, Math.min(30, parsed));
  } catch {
    return 6;
  }
}

export const App: React.FC = () => {
  const [initialShared] = useState<CustomPlan | null>(() =>
    decodeCustomPlanFromHash(window.location.hash)
  );
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const [itineraryMode, setItineraryMode] = useState<ItineraryMode>(
    initialShared ? 'custom' : 'recommended'
  );
  const [travelers, setTravelersState] = useState<number>(
    loadSavedTravelersCount
  );
  const [savedCustomPlan, setSavedCustomPlan] =
    useState<CustomPlan>(loadSavedCustomPlan);
  const [sharedPlan, setSharedPlan] = useState<CustomPlan | null>(
    initialShared
  );
  const [weather, setWeather] = useState<WeatherState>(
    FALLBACK_JAN_2027_WEATHER
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'shared'>(
    'idle'
  );

  const isViewingShared = sharedPlan !== null;
  const activeCustomPlan = sharedPlan ?? savedCustomPlan;

  const setTravelers = useCallback((next: number) => {
    const clamped = Math.max(1, Math.min(30, Math.round(next)));
    setTravelersState(clamped);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(TRAVELERS_COUNT_KEY, String(travelers));
    } catch {}
  }, [travelers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CUSTOM_PLAN_STORAGE_KEY,
        JSON.stringify(savedCustomPlan)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedCustomPlan]);

  const handleChangeCustomPlan = useCallback(
    (next: CustomPlan) => {
      if (sharedPlan !== null) {
        setSharedPlan(next);
      } else {
        setSavedCustomPlan(next);
      }
    },
    [sharedPlan]
  );

  const handleSaveSharedToDevice = useCallback(() => {
    if (!sharedPlan) return;
    setSavedCustomPlan(sharedPlan);
    setSharedPlan(null);
    window.history.replaceState(null, '', '#itinerary');
  }, [sharedPlan]);

  const handleDismissShared = useCallback(() => {
    setSharedPlan(null);
    window.history.replaceState(null, '', '#itinerary');
  }, []);

  const handleTogglePlaceInDay = useCallback(
    (placeId: string, day: TripDay) => {
      const updatePlan = (prev: CustomPlan): CustomPlan => {
        const exists = prev[day].some((s) => s.placeId === placeId);
        return {
          ...prev,
          [day]: exists
            ? prev[day].filter((s) => s.placeId !== placeId)
            : [...prev[day], { uid: makeStopUid(), placeId }],
        };
      };
      if (sharedPlan !== null) {
        setSharedPlan((prev) => (prev ? updatePlan(prev) : prev));
      } else {
        setSavedCustomPlan(updatePlan);
      }
    },
    [sharedPlan]
  );

  const loadWeather = useCallback(async () => {
    setWeatherLoading(true);
    const result = await fetchSantaFeWeather();
    setWeather(result);
    setWeatherLoading(false);
  }, []);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  useEffect(() => {
    const onHashChange = () => {
      const decoded = decodeCustomPlanFromHash(window.location.hash);
      if (decoded) {
        setSharedPlan(decoded);
        setActiveTab('itinerary');
        setItineraryMode('custom');
        return;
      }
      setActiveTab(getInitialTab());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (window.location.hash !== `#${tab}`) {
      window.history.replaceState(null, '', `#${tab}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `Bantayan Island Trip • Jan 1–3, 2027 (${travelers} ${
        travelers === 1 ? 'Traveler' : 'Travelers'
      })`,
      text: 'Interactive map, 3-day itinerary, custom planner, budget calculator & local tips for our Bantayan Island trip (Santa Fe & Bantayan Center).',
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareState('shared');
        setTimeout(() => setShareState('idle'), 2200);
        return;
      }
    } catch {
      // Fall back to clipboard copy if share sheet dismissed or unavailable
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareState('copied');
      setTimeout(() => setShareState('idle'), 2200);
    } catch {
      window.prompt('Copy this trip link:', shareUrl);
    }
  };

  const day1Weather = weather.days[0];

  return (
    <div className="flex min-h-screen flex-col text-slate-900">
      {/* Modern Cool Deep-Ocean Header */}
      <header className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-br from-[#071324] via-[#0b2545] to-[#0f3d5e] text-white">
        {/* Ambient modern glow orbs */}
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute left-1/3 -bottom-24 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-16 top-0 h-44 w-44 rounded-full bg-sky-400/15 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-col gap-3.5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-200">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-cyan-200 backdrop-blur-sm">
                  <Waves className="h-3 w-3 text-cyan-300" />
                  Cebu City → Bantayan Island
                </span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-300">Santa Fe & Bantayan Center</span>
              </div>

              <h1 className="mt-1.5 font-display text-xl font-bold tracking-tight text-white sm:text-2xl md:text-[27px]">
                Bantayan Island Trip{' '}
                <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-200 bg-clip-text font-semibold text-transparent">
                  • Jan 1–3, 2027
                </span>
              </h1>
            </div>

            {/* Right Controls: Custom Traveler Stepper + Weather + Share */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Interactive Custom Travelers Counter */}
              <div
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 backdrop-blur-md"
                title="Adjust number of travelers (updates Budget, Custom Itinerary & Expense Splitter)"
              >
                <Users className="h-3.5 w-3.5 text-cyan-300" />
                <button
                  type="button"
                  onClick={() => setTravelers(travelers - 1)}
                  disabled={travelers <= 1}
                  aria-label="Decrease total travelers"
                  className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-35"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={travelers}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!Number.isNaN(val)) setTravelers(val);
                  }}
                  aria-label="Number of travelers"
                  className="w-8 bg-transparent text-center text-xs font-bold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => setTravelers(travelers + 1)}
                  disabled={travelers >= 30}
                  aria-label="Increase total travelers"
                  className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-35"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <span className="pr-0.5 text-[11px] font-medium text-sky-100">
                  {travelers === 1 ? 'Pax' : 'Travelers'}
                </span>
              </div>

              {/* Mini Weather Chip -> links to Guide tab */}
              {day1Weather && (
                <button
                  type="button"
                  onClick={() => selectTab('guide')}
                  className="hidden items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-sky-100 backdrop-blur-md transition hover:bg-white/20 lg:inline-flex"
                  title="View Jan 1–3 Weather & Sea Outlook"
                >
                  <Sun className="h-3.5 w-3.5 text-cyan-300" />
                  <span>
                    Jan 1–3: {day1Weather.tempMin}–{day1Weather.tempMax}°C
                  </span>
                </button>
              )}

              {/* Share Link Button */}
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm shadow-cyan-500/25 transition hover:from-cyan-300 hover:to-sky-300 active:scale-[0.98]"
              >
                {shareState !== 'idle' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-slate-950" />
                    {shareState === 'shared' ? 'Shared!' : 'Link Copied!'}
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    Share Link
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Glassmorphic Sticky 5-Tab Navigation Bar */}
      <nav
        aria-label="Trip sections"
        className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl"
      >
        <div className="mx-auto max-w-7xl px-2 sm:px-6">
          <div className="grid grid-cols-5 gap-1 py-2 sm:flex sm:items-center sm:gap-2 sm:overflow-x-auto coastal-scroll">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className={`flex shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[10px] font-semibold transition sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs ${
                    isActive
                      ? 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-sm shadow-sky-600/25'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {activeTab === 'places' && (
          <PlacesExplorer
            customPlan={activeCustomPlan}
            onTogglePlaceInDay={handleTogglePlaceInDay}
          />
        )}
        {activeTab === 'itinerary' && (
          <ItineraryView
            mode={itineraryMode}
            onChangeMode={setItineraryMode}
            customPlan={activeCustomPlan}
            onChangeCustomPlan={handleChangeCustomPlan}
            isViewingShared={isViewingShared}
            onSaveSharedToDevice={handleSaveSharedToDevice}
            onDismissShared={handleDismissShared}
            travelers={travelers}
          />
        )}
        {activeTab === 'budget' && (
          <BudgetCalculator
            travelers={travelers}
            onChangeTravelers={setTravelers}
          />
        )}
        {activeTab === 'scooters' && <MotorcycleGuide />}
        {activeTab === 'guide' && (
          <LocalGuideTools
            weather={weather}
            weatherLoading={weatherLoading}
            onRefreshWeather={loadWeather}
            travelersCount={travelers}
          />
        )}
      </main>

      {/* Modern Subtle Footer */}
      <footer className="mt-8 border-t border-slate-200/80 bg-white/75 py-5 text-center text-xs text-slate-500 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="font-semibold text-slate-700">
            Bantayan Island Group Guide • Fri, Jan 1 – Sun, Jan 3, 2027 •{' '}
            {travelers} {travelers === 1 ? 'Traveler' : 'Travelers'} (Santa Fe &
            Bantayan Center)
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Maps by OpenStreetMap & Leaflet • Weather by Open-Meteo • Custom
            Plan, Checklist & Expense Splitter saved locally in your browser.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
