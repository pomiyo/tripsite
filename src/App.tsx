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
  countCustomStops,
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
  { id: 'places', label: 'Explore', shortLabel: 'Explore', icon: MapPin },
  {
    id: 'itinerary',
    label: 'Itinerary',
    shortLabel: 'Plan',
    icon: CalendarDays,
  },
  { id: 'budget', label: 'Budget', shortLabel: 'Budget', icon: Calculator },
  { id: 'scooters', label: 'Scooters', shortLabel: 'Scooters', icon: Bike },
  { id: 'guide', label: 'Guide', shortLabel: 'Guide', icon: Compass },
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
  const customStopCount = countCustomStops(activeCustomPlan);
  const isMapCanvasTab = activeTab === 'places' || activeTab === 'itinerary';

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
    } catch {}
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
    if (tab !== 'places' && tab !== 'itinerary') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `Bantayan Island Trip • Jan 1–3, 2027 (${travelers} ${
        travelers === 1 ? 'Traveler' : 'Travelers'
      })`,
      text: 'Interactive spatial map, 3-day itinerary, custom planner, budget calculator & local tips for Bantayan Island (Santa Fe & Bantayan Center).',
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareState('shared');
        setTimeout(() => setShareState('idle'), 2200);
        return;
      }
    } catch {}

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
    <div
      className={
        isMapCanvasTab
          ? 'relative h-dvh w-screen overflow-hidden'
          : 'relative min-h-dvh w-full'
      }
    >
      {/* FLOATING TOP SPATIAL HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-3 z-40 px-3 sm:px-5">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2">
          {/* Left Floating Brand Pill */}
          <div className="glass-dark pointer-events-auto flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-3.5 text-white">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-sky-500 text-slate-950 shadow-sm shadow-cyan-400/30">
              <Waves className="h-4 w-4 stroke-[2.4]" />
            </div>
            <div className="leading-none">
              <p className="font-display text-xs font-bold tracking-tight text-white sm:text-sm">
                Bantayan{' '}
                <span className="bg-gradient-to-r from-cyan-300 to-sky-300 bg-clip-text text-transparent">
                  ’27
                </span>
              </p>
              <p className="mt-0.5 hidden text-[10px] font-medium text-slate-300 sm:block">
                Jan 1–3 • Santa Fe & Bantayan
              </p>
            </div>

            {day1Weather && (
              <button
                type="button"
                onClick={() => selectTab('guide')}
                className="ml-1 hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 transition hover:bg-white/20 md:inline-flex"
                title="View Jan 1–3 Weather & Sea Outlook"
              >
                <Sun className="h-3 w-3 text-cyan-300" />
                {day1Weather.tempMin}–{day1Weather.tempMax}°C
              </button>
            )}
          </div>

          {/* Right Floating Utility Cluster: Travelers Stepper + Share */}
          <div className="pointer-events-auto flex items-center gap-2">
            {/* Custom Travelers Pill */}
            <div
              className="glass-dark inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-white"
              title="Custom number of travelers (syncs across Budget, Custom Itinerary & Expense Splitter)"
            >
              <Users className="ml-1 h-3.5 w-3.5 text-cyan-300" />
              <button
                type="button"
                onClick={() => setTravelers(travelers - 1)}
                disabled={travelers <= 1}
                aria-label="Decrease total travelers"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-35"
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
                className="w-7 bg-transparent text-center text-xs font-bold tabular-nums text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <button
                type="button"
                onClick={() => setTravelers(travelers + 1)}
                disabled={travelers >= 30}
                aria-label="Increase total travelers"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-35"
              >
                <Plus className="h-3 w-3" />
              </button>
              <span className="hidden pr-1.5 text-[11px] font-medium text-slate-300 sm:inline">
                pax
              </span>
            </div>

            {/* Glowing Share Button */}
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:from-cyan-300 hover:to-sky-300 active:scale-95"
            >
              {shareState !== 'idle' ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {shareState === 'shared' ? 'Shared!' : 'Copied!'}
                  </span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      {isMapCanvasTab ? (
        <main className="h-full w-full">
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
        </main>
      ) : (
        <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-20 sm:px-6 sm:pt-22 animate-panel">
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
              onChangeTravelers={setTravelers}
            />
          )}

          {/* Minimal Bento Footer */}
          <footer className="mt-10 pb-2 text-center text-[11px] text-slate-400">
            Bantayan Island Spatial Guide • Fri, Jan 1 – Sun, Jan 3, 2027 •{' '}
            {travelers} {travelers === 1 ? 'Traveler' : 'Travelers'} •
            OpenStreetMap + Open-Meteo
          </footer>
        </main>
      )}

      {/* FLOATING OS-STYLE BOTTOM NAVIGATION DOCK */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-3.5 left-1/2 z-40 max-w-[95vw] -translate-x-1/2"
      >
        <div className="glass-dark flex items-center gap-1 rounded-full p-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectTab(tab.id)}
                className={`relative flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all duration-200 sm:px-4 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-md shadow-cyan-400/25'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span
                  className={
                    isActive
                      ? 'inline text-[11px] font-bold sm:text-xs'
                      : 'hidden text-xs sm:inline'
                  }
                >
                  {tab.label}
                </span>
                {tab.id === 'itinerary' && customStopCount > 0 && !isActive && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-cyan-400" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default App;
