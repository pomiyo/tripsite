import React, { useCallback, useEffect, useState } from 'react';
import {
  Bike,
  Calculator,
  Calendar,
  CalendarDays,
  Check,
  Compass,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Siren,
  Sun,
  Users,
  Waves,
  WifiOff,
  X,
} from 'lucide-react';
import { BudgetCalculator } from './components/BudgetCalculator';
import { EmergencyContacts } from './components/EmergencyContacts';
import { InstallOnboardingModal } from './components/InstallOnboardingModal';
import { ItineraryMode, ItineraryView } from './components/ItineraryView';
import { LocalGuideTools } from './components/LocalGuideTools';
import { MotorcycleGuide } from './components/MotorcycleGuide';
import { PlacesExplorer } from './components/PlacesExplorer';
import {
  buildFallbackWeather,
  fetchSantaFeWeather,
} from './services/weather';
import { CustomPlan, TripDay, WeatherState } from './types';
import {
  buildShareableCustomPlanUrl,
  countCustomStops,
  createEmptyCustomPlan,
  CUSTOM_PLAN_STORAGE_KEY,
  decodeCustomPlanFromHash,
  decodeSharedHash,
  makeStopUid,
} from './utils/customPlan';
import {
  buildConsecutiveDates,
  DEFAULT_TRIP_DATES,
  formatDayShort,
  formatTripRange,
  formatTripRangeShort,
  isValidIsoDate,
  loadSavedTripDates,
  TRIP_DATES_STORAGE_KEY,
  TripDates,
} from './utils/dates';
import { isStandalonePwa } from './utils/offline';

type TabId = 'places' | 'itinerary' | 'budget' | 'scooters' | 'guide';

const TRAVELERS_COUNT_KEY = 'bantayan2027_travelers_count';
const INSTALL_ONBOARDING_KEY = 'bantayan2027_install_onboarding_v1';
const INSTALL_SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;

function shouldAutoShowInstallGuide(): boolean {
  if (typeof window === 'undefined') return false;
  if (isStandalonePwa()) return false;
  try {
    const raw = localStorage.getItem(INSTALL_ONBOARDING_KEY);
    if (!raw) return true;
    if (raw === 'dismissed') return false;
    const snoozedUntil = parseInt(raw, 10);
    if (!Number.isNaN(snoozedUntil) && Date.now() < snoozedUntil) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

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
  { id: 'scooters', label: 'Rides', shortLabel: 'Rides', icon: Bike },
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
  const [initialShared] = useState(() => decodeSharedHash(window.location.hash));
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const [itineraryMode, setItineraryMode] = useState<ItineraryMode>(
    initialShared ? 'custom' : 'recommended'
  );
  const [travelers, setTravelersState] = useState<number>(
    loadSavedTravelersCount
  );
  const [savedTripDates, setSavedTripDates] =
    useState<TripDates>(loadSavedTripDates);
  const [sharedDates, setSharedDates] = useState<TripDates | null>(
    initialShared?.dates ?? null
  );
  const [dateModalOpen, setDateModalOpen] = useState<boolean>(false);
  const [sosModalOpen, setSosModalOpen] = useState<boolean>(false);
  const [installGuideOpen, setInstallGuideOpen] = useState<boolean>(false);
  const [exploreMobileView, setExploreMobileView] = useState<'map' | 'list'>(
    'map'
  );
  const [itineraryMobileView, setItineraryMobileView] = useState<
    'list' | 'map'
  >('list');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [savedCustomPlan, setSavedCustomPlan] =
    useState<CustomPlan>(loadSavedCustomPlan);
  const [sharedPlan, setSharedPlan] = useState<CustomPlan | null>(
    initialShared?.plan ?? null
  );
  const activeTripDates = sharedDates ?? savedTripDates;
  const [weather, setWeather] = useState<WeatherState>(() =>
    buildFallbackWeather(activeTripDates)
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'shared'>(
    'idle'
  );

  const isViewingShared = sharedPlan !== null;
  const activeCustomPlan = sharedPlan ?? savedCustomPlan;
  const customStopCount = countCustomStops(activeCustomPlan);
  const isMapCanvasTab = activeTab === 'places' || activeTab === 'itinerary';
  const isMobileListActive =
    (activeTab === 'places' && exploreMobileView === 'list') ||
    (activeTab === 'itinerary' && itineraryMobileView === 'list');

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Gently show the Add-to-Home-Screen onboarding guide if not installed as a standalone PWA
  useEffect(() => {
    if (!shouldAutoShowInstallGuide()) return;
    const timer = window.setTimeout(() => {
      if (!isStandalonePwa()) {
        setInstallGuideOpen(true);
      }
    }, 1100);
    return () => window.clearTimeout(timer);
  }, []);

  const handleCloseInstallLater = useCallback(() => {
    setInstallGuideOpen(false);
    try {
      localStorage.setItem(
        INSTALL_ONBOARDING_KEY,
        String(Date.now() + INSTALL_SNOOZE_MS)
      );
    } catch {}
  }, []);

  const handleDismissInstallForever = useCallback(() => {
    setInstallGuideOpen(false);
    try {
      localStorage.setItem(INSTALL_ONBOARDING_KEY, 'dismissed');
    } catch {}
  }, []);

  const setTravelers = useCallback((next: number) => {
    const clamped = Math.max(1, Math.min(30, Math.round(next)));
    setTravelersState(clamped);
  }, []);

  const handleSetStartDate = useCallback(
    (startIso: string) => {
      if (!isValidIsoDate(startIso)) return;
      const next = buildConsecutiveDates(startIso);
      if (sharedPlan !== null) {
        setSharedDates(next);
      } else {
        setSavedTripDates(next);
      }
    },
    [sharedPlan]
  );

  const handleChangeDayDate = useCallback(
    (day: TripDay, iso: string) => {
      if (!isValidIsoDate(iso)) return;
      if (sharedPlan !== null) {
        setSharedDates((prev) => ({ ...(prev ?? savedTripDates), [day]: iso }));
      } else {
        setSavedTripDates((prev) => ({ ...prev, [day]: iso }));
      }
    },
    [sharedPlan, savedTripDates]
  );

  const handleResetDates = useCallback(() => {
    if (sharedPlan !== null) {
      setSharedDates({ ...DEFAULT_TRIP_DATES });
    } else {
      setSavedTripDates({ ...DEFAULT_TRIP_DATES });
    }
  }, [sharedPlan]);

  useEffect(() => {
    try {
      localStorage.setItem(TRAVELERS_COUNT_KEY, String(travelers));
    } catch {}
  }, [travelers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        TRIP_DATES_STORAGE_KEY,
        JSON.stringify(savedTripDates)
      );
    } catch {}
  }, [savedTripDates]);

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
    if (sharedDates) {
      setSavedTripDates(sharedDates);
      setSharedDates(null);
    }
    setSharedPlan(null);
    window.history.replaceState(null, '', '#itinerary');
  }, [sharedPlan, sharedDates]);

  const handleDismissShared = useCallback(() => {
    setSharedPlan(null);
    setSharedDates(null);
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
    const result = await fetchSantaFeWeather(activeTripDates);
    setWeather(result);
    setWeatherLoading(false);
  }, [activeTripDates]);

  useEffect(() => {
    let cancelled = false;
    setWeatherLoading(true);
    fetchSantaFeWeather(activeTripDates).then((result) => {
      if (!cancelled) {
        setWeather(result);
        setWeatherLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTripDates]);

  useEffect(() => {
    const onHashChange = () => {
      const decoded = decodeSharedHash(window.location.hash);
      if (decoded) {
        setSharedPlan(decoded.plan);
        setSharedDates(decoded.dates);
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
    // Preserve shared #custom-plan= hash until user saves or dismisses it
    if (!isViewingShared && window.location.hash !== `#${tab}`) {
      window.history.replaceState(null, '', `#${tab}`);
    }
    if (tab !== 'places' && tab !== 'itinerary') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Close open modals with Escape key
  useEffect(() => {
    if (!dateModalOpen && !sosModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDateModalOpen(false);
        setSosModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dateModalOpen, sosModalOpen]);

  const handleShare = async () => {
    const shareUrl =
      activeTab === 'itinerary' &&
      itineraryMode === 'custom' &&
      customStopCount > 0
        ? buildShareableCustomPlanUrl(activeCustomPlan, activeTripDates)
        : window.location.href;
    const shareData = {
      title: `Bantayan Island Trip • ${formatTripRange(activeTripDates)} (${travelers} ${
        travelers === 1 ? 'Traveler' : 'Travelers'
      })`,
      text: 'Interactive spatial map, 3-day itinerary, custom planner, budget calculator, tricycle & van fares, and local tips for all of Bantayan Island (Santa Fe, Bantayan & Madridejos).',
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
          ? isMobileListActive
            ? 'studio-canvas relative min-h-dvh w-full overflow-x-clip lg:h-dvh lg:w-screen lg:overflow-hidden'
            : 'relative h-dvh w-screen overflow-hidden'
          : 'studio-canvas relative min-h-dvh w-full overflow-x-clip'
      }
    >
      {/* Ambient Soft-Blurred Pharrell Coral & Yellow Atmosphere Behind Frosted Cards */}
      {(!isMapCanvasTab || isMobileListActive) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden ${
            isMapCanvasTab ? 'lg:hidden' : ''
          }`}
        >
          <div className="blur-orb-yellow absolute -left-24 -top-20 h-[440px] w-[440px] rounded-full" />
          <div className="blur-orb-coral absolute -right-20 top-[14%] h-[420px] w-[420px] rounded-full" />
          <div className="blur-orb-yellow absolute bottom-[-120px] left-[28%] h-[380px] w-[380px] rounded-full opacity-75" />
          <div className="blur-orb-coral absolute -bottom-24 -right-16 h-[340px] w-[340px] rounded-full opacity-70" />
        </div>
      )}
      {/* FLOATING TOP SPATIAL HUD (iPhone Dynamic Island & safe-area aware) */}
      <header className="safe-hud-top pointer-events-none fixed inset-x-0 z-40 px-3 sm:px-5">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2">
          {/* Left Floating Brand Pill + Clickable Custom Dates Chip */}
          <div className="glass-dark pointer-events-auto flex items-center gap-1.5 rounded-full py-1.5 pl-1.5 pr-2 text-white sm:gap-2.5 sm:pl-2 sm:pr-3.5">
            <div className="pharrell-yellow-pill flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
              <Waves className="h-4 w-4 stroke-[2.4]" />
            </div>
            <div className="hidden leading-none sm:block">
              <p className="font-display text-sm font-bold tracking-tight text-white">
                Bantayan
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-white/65">
                Santa Fe · Bantayan · Madridejos
              </p>
            </div>

            {/* Interactive Trip Dates Button — Pharrell Sunlit Yellow (#ECD06F) */}
            <button
              type="button"
              onClick={() => setDateModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-full bg-[#ECD06F] px-2.5 py-1 text-[10px] font-bold text-[#000000] transition hover:bg-[#f3dc89] sm:text-[11px]"
              title="Customize trip dates (Day 1, Day 2, Day 3)"
            >
              <Calendar className="h-3 w-3 text-[#000000]" />
              <span>{formatTripRangeShort(activeTripDates)}</span>
            </button>

            {day1Weather && (
              <button
                type="button"
                onClick={() => selectTab('guide')}
                className="hidden items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/90 backdrop-blur-md transition hover:bg-white/20 md:inline-flex"
                title="View Weather & Sea Outlook"
              >
                <Sun className="h-3 w-3 text-[#ECD06F]" />
                {day1Weather.tempMin}–{day1Weather.tempMax}°C
              </button>
            )}

            {!isOnline && (
              <span
                title="You are offline — running from cached device storage"
                className="inline-flex items-center gap-1 rounded-full bg-[#FF9398]/25 px-2 py-1 text-[10px] font-semibold text-[#FF9398]"
              >
                <WifiOff className="h-3 w-3" />
                <span className="hidden md:inline">Offline</span>
              </span>
            )}
          </div>

          {/* Right Floating Utility Cluster: SOS + Travelers Stepper + Share */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            {/* Quick-Access SOS / Emergency Hotlines Button — Pharrell Coral (#FF9398) */}
            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              title="Bantayan & Cebu LGU Emergency Contacts"
              className="inline-flex items-center gap-1 rounded-full border border-[#FF9398]/60 bg-[#000000]/80 px-2.5 py-2 text-[11px] font-extrabold text-[#FF9398] shadow-lg shadow-black/35 backdrop-blur-xl transition hover:bg-[#FF9398] hover:text-[#000000] active:scale-95 sm:px-3"
            >
              <Siren className="h-3.5 w-3.5" />
              <span>SOS</span>
            </button>

            {/* Custom Travelers Pill */}
            <div
              className="glass-dark inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-white"
              title="Custom number of travelers (syncs across Budget, Custom Itinerary & Expense Splitter)"
            >
              <Users className="ml-1 h-3.5 w-3.5 text-[#ECD06F]" />
              <button
                type="button"
                onClick={() => setTravelers(travelers - 1)}
                disabled={travelers <= 1}
                aria-label="Decrease total travelers"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25 disabled:opacity-35"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="number"
                min={1}
                max={30}
                value={travelers}
                onFocus={(e) => e.currentTarget.select()}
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
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25 disabled:opacity-35"
              >
                <Plus className="h-3 w-3" />
              </button>
              <span className="hidden pr-1.5 text-[11px] font-medium text-white/65 sm:inline">
                pax
              </span>
            </div>

            {/* Pharrell Coral Share Pill */}
            <button
              type="button"
              onClick={handleShare}
              className="pharrell-coral-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition active:scale-95"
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
        <main
          className={
            isMobileListActive
              ? 'min-h-dvh w-full lg:h-full'
              : 'h-full w-full'
          }
        >
          {activeTab === 'places' && (
            <PlacesExplorer
              customPlan={activeCustomPlan}
              onTogglePlaceInDay={handleTogglePlaceInDay}
              mobileView={exploreMobileView}
              onChangeMobileView={(v) => {
                setExploreMobileView(v);
                if (v === 'list') window.scrollTo({ top: 0 });
              }}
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
              tripDates={activeTripDates}
              onChangeDayDate={handleChangeDayDate}
              mobileView={itineraryMobileView}
              onChangeMobileView={(v) => {
                setItineraryMobileView(v);
                if (v === 'list') window.scrollTo({ top: 0 });
              }}
            />
          )}
        </main>
      ) : (
        <main className="safe-main-pad mx-auto w-full max-w-[1160px] px-4 sm:px-8 animate-panel">
          {activeTab === 'budget' && (
            <BudgetCalculator
              travelers={travelers}
              onChangeTravelers={setTravelers}
              customPlan={activeCustomPlan}
            />
          )}
          {activeTab === 'scooters' && <MotorcycleGuide travelers={travelers} />}
          {activeTab === 'guide' && (
            <LocalGuideTools
              weather={weather}
              weatherLoading={weatherLoading}
              onRefreshWeather={loadWeather}
              travelersCount={travelers}
              onChangeTravelers={setTravelers}
              tripDates={activeTripDates}
              isOnline={isOnline}
              onOpenEmergency={() => setSosModalOpen(true)}
              onOpenInstallGuide={() => setInstallGuideOpen(true)}
            />
          )}

          {/* Editorial Colophon Footer */}
          <footer className="mt-16 border-t border-black/8 pt-6 pb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-[11px] text-[#8A8F98]">
            <span>
              Bantayan Island Field Guide · {formatTripRange(activeTripDates)} ·{' '}
              {travelers} {travelers === 1 ? 'traveler' : 'travelers'}
            </span>
            <span>OpenStreetMap · Open-Meteo · Offline PWA</span>
          </footer>
        </main>
      )}

      {/* ADD TO HOME SCREEN ONBOARDING GUIDE (iPhone & Android) */}
      <InstallOnboardingModal
        open={installGuideOpen}
        onCloseLater={handleCloseInstallLater}
        onDismissForever={handleDismissInstallForever}
        onGoToOfflineMap={() => {
          handleCloseInstallLater();
          selectTab('guide');
          window.setTimeout(() => {
            document
              .getElementById('guide-weather')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 120);
        }}
      />

      {/* QUICK-ACCESS SOS EMERGENCY CONTACTS MODAL */}
      {sosModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setSosModalOpen(false)}
        >
          <div
            className="animate-panel flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-black/15 bg-[#FAF8F3]/92 shadow-2xl backdrop-blur-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black/8 bg-white px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Siren className="h-4 w-4 text-[#B42318]" />
                <span className="text-sm font-semibold text-[#111315]">
                  Emergency Directory — Bantayan & Cebu LGU
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSosModalOpen(false)}
                aria-label="Close emergency contacts"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5C616A] transition hover:bg-black/5 hover:text-[#111315]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 coastal-scroll">
              <EmergencyContacts compact />
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM TRIP DATES MODAL */}
      {dateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setDateModalOpen(false)}
        >
          <div
            className="animate-panel w-full max-w-md overflow-hidden rounded-t-2xl border border-black/15 bg-white/88 shadow-2xl backdrop-blur-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-black/8 px-6 py-5">
              <div>
                <p className="text-[11px] font-medium text-[#5C616A]">
                  Synced across itinerary, weather & share links
                </p>
                <h3 className="font-editorial mt-0.5 text-2xl text-[#111315]">
                  Trip Dates
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDateModalOpen(false)}
                aria-label="Close trip dates picker"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5C616A] hover:bg-black/5 hover:text-[#111315]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              {/* Quick 3-Day Start Date Picker */}
              <div>
                <label className="block text-xs font-medium text-[#111315]">
                  Start Date (auto-fills Days 1–3)
                </label>
                <input
                  type="date"
                  value={activeTripDates[1]}
                  onChange={(e) => handleSetStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-black/12 bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#111315] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Individual Day Overrides */}
              <div className="border-t border-black/8 pt-4">
                <p className="mb-2.5 text-xs font-medium text-[#5C616A]">
                  Individual Day Overrides
                </p>
                <div className="divide-y divide-black/6 border-y border-black/8">
                  {([1, 2, 3] as TripDay[]).map((d) => (
                    <div
                      key={d}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#111315]">
                          Day {d}
                        </p>
                        <p className="text-[11px] text-[#5C616A]">
                          {formatDayShort(activeTripDates[d])}
                        </p>
                      </div>
                      <input
                        type="date"
                        value={activeTripDates[d]}
                        onChange={(e) => handleChangeDayDate(d, e.target.value)}
                        aria-label={`Day ${d} custom date`}
                        className="rounded-lg border border-black/12 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#111315] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetDates}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#5C616A] transition hover:bg-black/5 hover:text-[#111315]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Jan 1–3, 2027
                </button>
                <button
                  type="button"
                  onClick={() => setDateModalOpen(false)}
                  className="rounded-lg bg-[#111315] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#24282E]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING OS-STYLE BOTTOM NAVIGATION DOCK (safe-area aware) */}
      <nav
        aria-label="Primary navigation"
        className="safe-hud-bottom fixed left-1/2 z-40 max-w-[95vw] -translate-x-1/2"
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
                    ? 'pharrell-yellow-pill'
                    : 'text-white/75 hover:bg-white/12 hover:text-white'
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
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#FF9398]" />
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
