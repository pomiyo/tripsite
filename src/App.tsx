import React, { useCallback, useEffect, useState } from 'react';
import {
  Bike,
  Calculator,
  CalendarDays,
  Check,
  Compass,
  MapPin,
  Share2,
  Sun,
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

export const App: React.FC = () => {
  const [initialShared] = useState<CustomPlan | null>(() =>
    decodeCustomPlanFromHash(window.location.hash)
  );
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const [itineraryMode, setItineraryMode] = useState<ItineraryMode>(
    initialShared ? 'custom' : 'recommended'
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
      title: 'Bantayan Island Trip • Jan 1–3, 2027 (6 Travelers)',
      text: 'Interactive map, 3-day itinerary, budget calculator & local tips for our Bantayan Island trip (Santa Fe & Bantayan Center).',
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
      // Fallback prompt
      window.prompt('Copy this trip link:', shareUrl);
    }
  };

  const day1Weather = weather.days[0];

  return (
    <div className="min-h-screen bg-[#faf7f2] text-slate-800 flex flex-col">
      {/* Coastal Editorial Header */}
      <header className="relative overflow-hidden border-b border-stone-200/80 bg-gradient-to-r from-[#094e57] via-[#0d6e7a] to-[#117e8a] text-white">
        {/* Subtle decorative coastal glow */}
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-amber-300/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-16 bottom-0 h-40 w-40 rounded-full bg-cyan-300/15 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-teal-100/95">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 backdrop-blur-xs">
                  <Waves className="h-3 w-3 text-amber-300" />
                  Cebu City → Bantayan Island
                </span>
                <span className="text-teal-200">•</span>
                <span>Santa Fe & Bantayan Center</span>
              </div>

              <h1 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-white sm:text-2xl md:text-[26px]">
                Bantayan Island Trip{' '}
                <span className="font-normal text-amber-200">
                  • Jan 1–3, 2027 • 6 Travelers
                </span>
              </h1>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {/* Mini Weather Chip -> links to Guide tab */}
              {day1Weather && (
                <button
                  type="button"
                  onClick={() => selectTab('guide')}
                  className="hidden items-center gap-1.5 rounded-xl bg-white/12 px-3 py-2 text-xs font-medium text-teal-50 ring-1 ring-white/20 backdrop-blur-xs transition hover:bg-white/20 md:inline-flex"
                  title="View Jan 1–3 Weather & Sea Outlook"
                >
                  <Sun className="h-3.5 w-3.5 text-amber-300" />
                  <span>
                    Jan 1–3: {day1Weather.tempMin}–{day1Weather.tempMax}°C
                  </span>
                </button>
              )}

              {/* Share Link Button */}
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 rounded-xl bg-[#f4e7d3] px-3.5 py-2 text-xs font-bold text-[#094e57] shadow-sm transition hover:bg-white active:scale-[0.98]"
              >
                {shareState !== 'idle' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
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

      {/* Sticky 5-Tab Navigation Bar */}
      <nav
        aria-label="Trip sections"
        className="sticky top-0 z-30 border-b border-stone-200/90 bg-[#faf7f2]/95 backdrop-blur-md"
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
                      ? 'bg-[#0d6e7a] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-stone-200/70 hover:text-slate-900'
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
          />
        )}
        {activeTab === 'budget' && <BudgetCalculator />}
        {activeTab === 'scooters' && <MotorcycleGuide />}
        {activeTab === 'guide' && (
          <LocalGuideTools
            weather={weather}
            weatherLoading={weatherLoading}
            onRefreshWeather={loadWeather}
          />
        )}
      </main>

      {/* Subtle Footer */}
      <footer className="mt-8 border-t border-stone-200/80 bg-white/70 py-5 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="font-medium text-slate-600">
            Bantayan Island Group Guide • Fri, Jan 1 – Sun, Jan 3, 2027 (Santa Fe & Bantayan Center)
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Maps by OpenStreetMap & Leaflet • Weather by Open-Meteo • Checklist, Visited Stops & Expense Splitter saved locally in your browser.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
