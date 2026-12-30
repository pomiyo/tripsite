import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CloudRain,
  CloudSun,
  Copy,
  Download,
  ExternalLink,
  HardDrive,
  Minus,
  Plus,
  RefreshCw,
  Share2,
  Ship,
  Siren,
  Smartphone,
  Sun,
  Trash2,
  Users,
  Wifi,
  WifiOff,
  Wind,
} from 'lucide-react';
import {
  ChecklistItem,
  DEFAULT_CHECKLIST,
  DEFAULT_TRAVELERS,
} from '../data/guide';
import { PLACES } from '../data/places';
import { DailyWeather, SharedExpense, WeatherState } from '../types';
import { formatTripRange, TripDates } from '../utils/dates';
import {
  canTriggerPwaInstall,
  inspectOfflineCaches,
  isIosSafari,
  isStandalonePwa,
  OfflineStatus,
  prefetchBantayanMapTiles,
  subscribePwaInstall,
  triggerPwaInstall,
} from '../utils/offline';

interface LocalGuideToolsProps {
  weather: WeatherState;
  weatherLoading: boolean;
  onRefreshWeather: () => void;
  travelersCount: number;
  onChangeTravelers: (count: number) => void;
  tripDates: TripDates;
  isOnline: boolean;
  onOpenEmergency: () => void;
  onOpenInstallGuide: () => void;
}

const CHECKLIST_STORAGE_KEY = 'bantayan2027_checklist_checked';
const CUSTOM_CHECKLIST_KEY = 'bantayan2027_checklist_custom';
const TRAVELERS_STORAGE_KEY = 'bantayan2027_traveler_names';
const EXPENSES_STORAGE_KEY = 'bantayan2027_shared_expenses';

function WeatherIcon({
  icon,
  className = 'h-5 w-5',
}: {
  icon: DailyWeather['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'sun':
      return <Sun className={`${className} text-[#B45309]`} />;
    case 'wind':
      return <Wind className={`${className} text-[#0D6E82]`} />;
    case 'cloud-rain':
      return <CloudRain className={`${className} text-[#0D6E82]`} />;
    default:
      return <CloudSun className={`${className} text-[#5C616A]`} />;
  }
}

interface Settlement {
  from: string;
  to: string;
  amount: number;
}

function computeSettlements(
  travelers: string[],
  expenses: SharedExpense[]
): {
  totalSpent: number;
  balances: Record<string, number>;
  settlements: Settlement[];
} {
  const balances: Record<string, number> = {};
  travelers.forEach((t) => {
    balances[t] = 0;
  });

  let totalSpent = 0;
  expenses.forEach((exp) => {
    const validSplit = exp.splitAmong.filter((name) => name in balances);
    if (
      validSplit.length === 0 ||
      exp.amount <= 0 ||
      !(exp.paidBy in balances)
    ) {
      return;
    }
    totalSpent += exp.amount;
    balances[exp.paidBy] += exp.amount;
    const share = exp.amount / validSplit.length;
    validSplit.forEach((person) => {
      balances[person] -= share;
    });
  });

  const debtors = Object.entries(balances)
    .filter(([, bal]) => bal < -0.5)
    .map(([name, bal]) => ({ name, amount: -bal }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = Object.entries(balances)
    .filter(([, bal]) => bal > 0.5)
    .map(([name, bal]) => ({ name, amount: bal }))
    .sort((a, b) => b.amount - a.amount);

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    if (pay >= 1) {
      settlements.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Math.round(pay),
      });
    }
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount < 0.5) i++;
    if (creditors[j].amount < 0.5) j++;
  }

  return { totalSpent, balances, settlements };
}

export const LocalGuideTools: React.FC<LocalGuideToolsProps> = ({
  weather,
  weatherLoading,
  onRefreshWeather,
  travelersCount,
  onChangeTravelers,
  tripDates,
  isOnline,
  onOpenEmergency,
  onOpenInstallGuide,
}) => {
  // Offline cache status & map tile prefetcher
  const [offlineStatus, setOfflineStatus] = useState<OfflineStatus>({
    supported: true,
    swReady: false,
    cachedAssets: 0,
    cachedTiles: 0,
  });
  const [tileDownload, setTileDownload] = useState<{
    active: boolean;
    done: number;
    total: number;
  }>({ active: false, done: 0, total: 0 });
  const [canInstallPwa, setCanInstallPwa] = useState<boolean>(() =>
    canTriggerPwaInstall()
  );
  const [installedStandalone, setInstalledStandalone] = useState<boolean>(() =>
    isStandalonePwa()
  );
  const showIosHint = useMemo(
    () => !installedStandalone && !canInstallPwa && isIosSafari(),
    [installedStandalone, canInstallPwa]
  );

  useEffect(() => {
    const unsub = subscribePwaInstall(() => {
      setCanInstallPwa(canTriggerPwaInstall());
      setInstalledStandalone(isStandalonePwa());
    });
    return unsub;
  }, []);

  const handleInstallPwa = async () => {
    const res = await triggerPwaInstall();
    if (res === 'accepted') {
      setCanInstallPwa(false);
      setInstalledStandalone(true);
    }
  };

  const refreshOfflineStatus = useCallback(async () => {
    const status = await inspectOfflineCaches();
    setOfflineStatus(status);
  }, []);

  useEffect(() => {
    refreshOfflineStatus();
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    const onController = () => {
      refreshOfflineStatus();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onController);
    navigator.serviceWorker.ready.then(onController).catch(() => {});
    return () => {
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        onController
      );
    };
  }, [refreshOfflineStatus]);

  const handleDownloadOfflineMap = async () => {
    if (tileDownload.active || !isOnline) return;
    setTileDownload({ active: true, done: 0, total: 1 });
    await prefetchBantayanMapTiles((done, total) => {
      setTileDownload({ active: true, done, total });
    });
    setTileDownload((prev) => ({ ...prev, active: false }));
    await refreshOfflineStatus();
  };

  // Packing checklist state
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(CHECKLIST_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const [customItems, setCustomItems] = useState<ChecklistItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CUSTOM_CHECKLIST_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [newItemLabel, setNewItemLabel] = useState('');
  const [packingFilter, setPackingFilter] = useState<'all' | 'todo'>('all');

  // Expense splitter state
  const [storedNames, setStoredNames] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(TRAVELERS_STORAGE_KEY) || 'null'
      );
      return Array.isArray(saved) && saved.length > 0
        ? saved
        : DEFAULT_TRAVELERS;
    } catch {
      return DEFAULT_TRAVELERS;
    }
  });

  const travelers = useMemo(() => {
    const list: string[] = [];
    const used = new Set<string>();
    for (let i = 0; i < travelersCount; i++) {
      const raw = (storedNames[i] ?? '').trim();
      let candidate = raw || `Traveler ${i + 1}`;
      if (used.has(candidate)) {
        candidate = `${candidate} (${i + 1})`;
      }
      used.add(candidate);
      list.push(candidate);
    }
    return list;
  }, [storedNames, travelersCount]);

  const [editingNames, setEditingNames] = useState(false);

  const [expenses, setExpenses] = useState<SharedExpense[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(EXPENSES_STORAGE_KEY) || 'null'
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidBy, setExpPaidBy] = useState<string>(
    travelers[0] || 'Traveler 1'
  );
  const [expCategory, setExpCategory] =
    useState<SharedExpense['category']>('Food & Drinks');
  const [expSplitAmong, setExpSplitAmong] = useState<string[]>(travelers);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [sharedSummary, setSharedSummary] = useState(false);

  useEffect(() => {
    setExpSplitAmong(travelers);
    setExpPaidBy((curr) =>
      travelers.includes(curr) ? curr : travelers[0] || 'Traveler 1'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelersCount]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {}
  }, [checkedMap]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_CHECKLIST_KEY, JSON.stringify(customItems));
    } catch {}
  }, [customItems]);

  useEffect(() => {
    try {
      localStorage.setItem(TRAVELERS_STORAGE_KEY, JSON.stringify(storedNames));
    } catch {}
  }, [storedNames]);

  useEffect(() => {
    try {
      localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
    } catch {}
  }, [expenses]);

  const allChecklist = useMemo(
    () => [...DEFAULT_CHECKLIST, ...customItems],
    [customItems]
  );
  const checklistDone = allChecklist.filter((it) => checkedMap[it.id]).length;
  const visibleChecklist = useMemo(
    () =>
      packingFilter === 'todo'
        ? allChecklist.filter((it) => !checkedMap[it.id])
        : allChecklist,
    [allChecklist, checkedMap, packingFilter]
  );

  const addCustomChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemLabel.trim();
    if (!trimmed) return;
    const item: ChecklistItem = {
      id: `custom-${Date.now()}`,
      label: trimmed,
      category: 'Essentials',
    };
    setCustomItems((prev) => [...prev, item]);
    setNewItemLabel('');
  };

  const handleRenameTraveler = (idx: number, nextName: string) => {
    const oldName = travelers[idx];
    const trimmed = nextName.trim();
    const otherNames = travelers.filter((_, i) => i !== idx);
    const effective =
      trimmed.length === 0
        ? `Traveler ${idx + 1}`
        : otherNames.includes(trimmed)
        ? `${trimmed} (${idx + 1})`
        : trimmed;

    setStoredNames((prev) => {
      const copy = [...prev];
      while (copy.length < travelersCount) {
        copy.push(`Traveler ${copy.length + 1}`);
      }
      copy[idx] = nextName;
      return copy;
    });

    if (oldName !== effective) {
      setExpenses((prev) =>
        prev.map((exp) => ({
          ...exp,
          paidBy: exp.paidBy === oldName ? effective : exp.paidBy,
          splitAmong: exp.splitAmong.map((s) =>
            s === oldName ? effective : s
          ),
        }))
      );
      if (expPaidBy === oldName) setExpPaidBy(effective);
      setExpSplitAmong((prev) =>
        prev.map((s) => (s === oldName ? effective : s))
      );
    }
  };

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(expAmount);
    if (!expDesc.trim() || Number.isNaN(numeric) || numeric <= 0) return;
    if (expSplitAmong.length === 0) return;

    const newExp: SharedExpense = {
      id: `exp-${Date.now()}`,
      description: expDesc.trim(),
      amount: numeric,
      paidBy: travelers.includes(expPaidBy) ? expPaidBy : travelers[0],
      splitAmong: expSplitAmong.filter((n) => travelers.includes(n)),
      category: expCategory,
      createdAt: Date.now(),
    };
    setExpenses((prev) => [newExp, ...prev]);
    setExpDesc('');
    setExpAmount('');
  };

  const loadSampleExpense = (
    description: string,
    amount: number,
    category: SharedExpense['category']
  ) => {
    setExpDesc(description);
    setExpAmount(String(amount));
    setExpCategory(category);
  };

  const { totalSpent, balances, settlements } = useMemo(
    () => computeSettlements(travelers, expenses),
    [travelers, expenses]
  );

  const previewAmount = parseFloat(expAmount);
  const previewPerPax =
    !Number.isNaN(previewAmount) &&
    previewAmount > 0 &&
    expSplitAmong.length > 0
      ? Math.round(previewAmount / expSplitAmong.length)
      : null;

  const buildSettlementText = () => {
    const lines = [
      `Bantayan Island Trip (${formatTripRange(tripDates)}) — Group Expense Summary`,
      `Total Shared Spend: ₱${Math.round(totalSpent).toLocaleString('en-PH')}`,
      '',
      'Settlements:',
      ...(settlements.length > 0
        ? settlements.map(
            (s) =>
              `• ${s.from} pays ${s.to}: ₱${s.amount.toLocaleString('en-PH')}`
          )
        : ['• Everyone is settled up!']),
    ];
    return lines.join('\n');
  };

  const copySettlements = async () => {
    try {
      await navigator.clipboard.writeText(buildSettlementText());
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {}
  };

  const shareSettlements = async () => {
    const text = buildSettlementText();
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Bantayan Group Expenses (${formatTripRange(tripDates)})`,
          text,
        });
        setSharedSummary(true);
        setTimeout(() => setSharedSummary(false), 2000);
        return;
      }
    } catch {}
    await copySettlements();
  };

  const includesJan1 = Object.values(tripDates).some((d) =>
    d.endsWith('-01-01')
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Masthead + Quick Section Jump Links */}
      <header className="flex flex-col gap-4 border-b border-black/12 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#000000]">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-[#000000]" />
              <span className="h-2 w-2 rounded-full bg-[#ECD06F]" />
              <span className="h-2 w-2 rounded-full bg-[#FF9398]" />
            </span>
            Santa Fe (11.1536°N, 123.8090°E) · {formatTripRange(tripDates)}
          </p>
          <h1 className="font-editorial mt-1 text-4xl leading-none text-[#000000] sm:text-5xl">
            Group Tools &amp; Local Guide
          </h1>
        </div>

        {/* Clean Anchor Nav for Instant Jumping */}
        <nav
          aria-label="Guide sections"
          className="flex flex-wrap items-center gap-1.5 text-xs"
        >
          {[
            { id: 'guide-tools', label: 'Tools' },
            { id: 'guide-weather', label: 'Weather & Offline' },
            { id: 'guide-advisories', label: 'Advisories' },
          ].map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                idx === 0
                  ? 'bg-[#000000] text-[#ECD06F]'
                  : 'text-[#4A4A4A] hover:bg-[#ECD06F]/35 hover:text-[#000000]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenEmergency}
            className="inline-flex items-center gap-1 rounded-md bg-[#FF9398]/30 px-2.5 py-1.5 font-semibold text-[#000000] transition hover:bg-[#FF9398]/55"
          >
            <Siren className="h-3 w-3" />
            SOS Hotlines
          </button>
        </nav>
      </header>

      {/* SECTION 1 (TOP PRIORITY): Interactive Group Workbench — Packing List + Group Expense Splitter */}
      <section
        id="guide-tools"
        className="grid grid-cols-1 items-stretch gap-6 scroll-mt-24 lg:grid-cols-12"
      >
        {/* Packing List (5 cols, full-height aligned) */}
        <div className="editorial-sheet frosted-rim-top flex flex-col rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4A4A4A]">
                Pre-Trip Checklist
              </p>
              <h2 className="font-editorial mt-0.5 text-[32px] leading-none text-[#000000]">
                Packing List
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-md bg-black/6 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPackingFilter('all')}
                  className={`rounded px-2 py-0.5 font-medium transition ${
                    packingFilter === 'all'
                      ? 'bg-[#000000] text-[#ECD06F]'
                      : 'text-[#4A4A4A]'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setPackingFilter('todo')}
                  className={`rounded px-2 py-0.5 font-medium transition ${
                    packingFilter === 'todo'
                      ? 'bg-[#000000] text-[#ECD06F]'
                      : 'text-[#4A4A4A]'
                  }`}
                >
                  Left
                </button>
              </div>
              <span className="font-mono-num rounded bg-[#ECD06F]/55 px-1.5 py-0.5 text-xs font-semibold text-[#000000]">
                {checklistDone}/{allChecklist.length}
              </span>
            </div>
          </div>

          <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-black/8">
            <div
              className="pharrell-shimmer-bar h-full rounded-full transition-all duration-300"
              style={{
                width: `${
                  allChecklist.length
                    ? (checklistDone / allChecklist.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="mt-3 flex-1 max-h-[460px] divide-y divide-black/7 overflow-y-auto pr-1 coastal-scroll">
            {visibleChecklist.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#8A8F98]">
                Everything packed and ready for Bantayan.
              </p>
            ) : (
              visibleChecklist.map((item) => {
                const isChecked = Boolean(checkedMap[item.id]);
                const isCustom = item.id.startsWith('custom-');
                return (
                  <div
                    key={item.id}
                    onClick={() =>
                      setCheckedMap((prev) => ({
                        ...prev,
                        [item.id]: !prev[item.id],
                      }))
                    }
                    role="checkbox"
                    aria-checked={isChecked}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setCheckedMap((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }));
                      }
                    }}
                    className="flex cursor-pointer items-start gap-3 py-2.5 transition-colors hover:bg-[#FAF9F6]/80"
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                        isChecked
                          ? 'border-[#157F53] bg-[#157F53] text-white'
                          : 'border-black/25 bg-white'
                      }`}
                    >
                      {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-medium leading-snug ${
                          isChecked
                            ? 'text-[#8A8F98] line-through'
                            : 'text-[#111315]'
                        }`}
                      >
                        {item.label}
                      </p>
                      {item.note && (
                        <p className="mt-0.5 text-[11px] leading-snug text-[#8A8F98]">
                          {item.note}
                        </p>
                      )}
                    </div>
                    {isCustom && (
                      <button
                        type="button"
                        aria-label="Remove custom item"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCustomItems((prev) =>
                            prev.filter((c) => c.id !== item.id)
                          );
                        }}
                        className="text-[#8A8F98] hover:text-[#B42318]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={addCustomChecklistItem}
            className="mt-4 flex gap-2 border-t border-black/8 pt-4"
          >
            <input
              type="text"
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder="Add item (snorkel mask, cards…)"
              className="flex-1 rounded-lg border border-black/12 bg-[#FAF9F6] px-3 py-2 text-xs text-[#111315] placeholder:text-[#8A8F98] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#111315] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#252A30]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </div>

        {/* Group Expense Splitter (7 cols, refined alignment & form ergonomics) */}
        <div className="editorial-sheet frosted-rim-top flex flex-col rounded-2xl p-6 lg:col-span-7">
          {/* Single-Row Balanced Header */}
          <div className="flex flex-col gap-3 border-b border-black/8 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4A4A4A]">
                {travelersCount}-Traveler Auto-Settler · Saved Locally
              </p>
              <h2 className="font-editorial mt-0.5 text-[32px] leading-none text-[#000000]">
                Group Expense Splitter
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-lg border border-black/12 bg-[#FAF9F6] px-1.5 py-1">
                <button
                  type="button"
                  onClick={() =>
                    onChangeTravelers(Math.max(1, travelersCount - 1))
                  }
                  disabled={travelersCount <= 1}
                  aria-label="Decrease travelers in expense splitter"
                  className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/5 disabled:opacity-30"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="font-mono-num min-w-[44px] text-center text-xs font-semibold text-[#111315]">
                  {travelersCount} pax
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeTravelers(Math.min(30, travelersCount + 1))
                  }
                  disabled={travelersCount >= 30}
                  aria-label="Increase travelers in expense splitter"
                  className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/5 disabled:opacity-30"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setEditingNames((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/12 bg-white px-3 py-1.5 text-xs font-medium text-[#111315] transition hover:bg-[#F7F6F2]"
              >
                <Users className="h-3.5 w-3.5 text-[#0D6E82]" />
                {editingNames ? 'Done' : 'Edit Names'}
              </button>
            </div>
          </div>

          {/* 3-Metric Tabular Strip */}
          <dl className="grid grid-cols-3 divide-x divide-black/8 border-b border-black/8 py-3.5">
            <div className="pr-3">
              <dt className="text-[11px] text-[#8A8F98]">Total Tracked</dt>
              <dd className="font-mono-num mt-0.5 text-xl font-semibold text-[#111315]">
                ₱{Math.round(totalSpent).toLocaleString('en-PH')}
              </dd>
            </div>
            <div className="px-4">
              <dt className="text-[11px] text-[#76736C]">Avg / Person</dt>
              <dd className="font-mono-num mt-0.5 inline-block rounded bg-[#ECD06F]/55 px-1.5 text-xl font-semibold text-[#000000]">
                ₱
                {Math.round(
                  totalSpent / Math.max(1, travelersCount)
                ).toLocaleString('en-PH')}
              </dd>
            </div>
            <div className="pl-4">
              <dt className="text-[11px] text-[#8A8F98]">Transfers</dt>
              <dd className="font-mono-num mt-0.5 text-xl font-semibold text-[#111315]">
                {settlements.length}
              </dd>
            </div>
          </dl>

          {/* Editable Traveler Names */}
          {editingNames && (
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-black/8 bg-[#FAF9F6] p-3 sm:grid-cols-3">
              {travelers.map((name, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={storedNames[idx] ?? name}
                  placeholder={`Traveler ${idx + 1}`}
                  onChange={(e) => handleRenameTraveler(idx, e.target.value)}
                  onBlur={(e) => {
                    if (!e.target.value.trim()) {
                      handleRenameTraveler(idx, `Traveler ${idx + 1}`);
                    }
                  }}
                  className="rounded-lg border border-black/12 bg-white px-2.5 py-1.5 text-xs font-medium text-[#111315] focus:border-[#0D6E82] focus:outline-none"
                  aria-label={`Traveler ${idx + 1} name`}
                />
              ))}
            </div>
          )}

          {/* Quick-Fill Shortcuts (Single Clean Row) */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-[#8A8F98]">Presets:</span>
            {[
              {
                label: 'Virgin Island Boat · ₱1,800',
                desc: 'Virgin Island Boat',
                amount: 1800,
                cat: 'Boat & Tours' as const,
              },
              {
                label: 'Day 2 Trikes · ₱1,400',
                desc: 'Day 2 Land Trikes',
                amount: 1400,
                cat: 'Transport' as const,
              },
              {
                label: 'MJ Square Dinner · ₱2,400',
                desc: 'MJ Square Seafood Dinner',
                amount: 2400,
                cat: 'Food & Drinks' as const,
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  loadSampleExpense(preset.desc, preset.amount, preset.cat)
                }
                className="rounded-md border border-black/10 bg-[#ECD06F]/30 px-2.5 py-1 font-medium text-[#000000] transition hover:bg-[#FF9398]/35"
              >
                + {preset.label}
              </button>
            ))}
          </div>

          {/* Add Expense Form — Spacious 2-Row Layout (No Truncated Inputs or Orphan Buttons) */}
          <form
            onSubmit={addExpense}
            className="mt-3 space-y-3 rounded-xl border border-black/8 bg-[#FAF9F6] p-4"
          >
            {/* Row 1: Wide Description + Crisp Peso Amount */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <input
                  type="text"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Expense (e.g., Virgin Island boat, seafood dinner)"
                  className="w-full rounded-lg border border-black/12 bg-white px-3 py-2 text-xs text-[#111315] placeholder:text-[#8A8F98] focus:border-[#0D6E82] focus:outline-none"
                  required
                />
              </div>
              <div className="relative sm:col-span-5">
                <span className="font-mono-num pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8A8F98]">
                  ₱
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="0.00"
                  aria-label="Expense amount in Philippine pesos"
                  className="font-mono-num w-full rounded-lg border border-black/12 bg-white py-2 pl-7 pr-3 text-xs font-semibold text-[#111315] placeholder:text-[#8A8F98] focus:border-[#0D6E82] focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Row 2: Split Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#5C616A]">
                  Split among ({expSplitAmong.length} of {travelersCount})
                </span>
                <button
                  type="button"
                  onClick={() => setExpSplitAmong(travelers)}
                  className="font-medium text-[#0D6E82] hover:underline"
                >
                  Select all
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {travelers.map((person) => {
                  const included = expSplitAmong.includes(person);
                  return (
                    <button
                      key={person}
                      type="button"
                      onClick={() =>
                        setExpSplitAmong((prev) =>
                          prev.includes(person)
                            ? prev.filter((p) => p !== person)
                            : [...prev, person]
                        )
                      }
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                        included
                          ? 'bg-[#000000] text-[#ECD06F]'
                          : 'bg-white text-[#7A7770] ring-1 ring-black/10 hover:text-[#000000]'
                      }`}
                    >
                      {person}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 3: Paid By + Category + Live Per-Pax Preview + Submit */}
            <div className="flex flex-col gap-2.5 border-t border-black/7 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-[#5C616A]">
                  <span className="shrink-0">Paid by</span>
                  <select
                    value={expPaidBy}
                    onChange={(e) => setExpPaidBy(e.target.value)}
                    aria-label="Paid by"
                    className="rounded-lg border border-black/12 bg-white px-2.5 py-1.5 text-xs font-medium text-[#111315] focus:border-[#000000] focus:outline-none"
                  >
                    {travelers.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <select
                  value={expCategory}
                  onChange={(e) =>
                    setExpCategory(
                      e.target.value as SharedExpense['category']
                    )
                  }
                  aria-label="Expense category"
                  className="rounded-lg border border-black/12 bg-white px-2 py-1.5 text-xs font-medium text-[#4A4A4A] focus:border-[#000000] focus:outline-none"
                >
                  <option value="Food & Drinks">Food &amp; Drinks</option>
                  <option value="Boat & Tours">Boat &amp; Tours</option>
                  <option value="Transport">Transport</option>
                  <option value="Stay & Fees">Stay &amp; Fees</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                {expSplitAmong.length === 0 ? (
                  <span className="text-[11px] font-medium text-[#B42318]">
                    Select at least 1 traveler
                  </span>
                ) : (
                  previewPerPax !== null && (
                    <span className="font-mono-num rounded bg-[#ECD06F]/55 px-1.5 py-0.5 text-[11px] font-semibold text-[#000000]">
                      ₱{previewPerPax.toLocaleString('en-PH')}/pax
                    </span>
                  )
                )}
                <button
                  type="submit"
                  disabled={expSplitAmong.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#000000] px-4 py-2 text-xs font-semibold text-[#ECD06F] transition hover:bg-[#1f1f1f] disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Expense
                </button>
              </div>
            </div>
          </form>

          {/* Settlements & Net Balances (Razor-Aligned Grid Borders) */}
          <div className="mt-5 grid grid-cols-1 gap-6 border-t border-black/8 pt-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
                  Who Owes Whom
                </p>
                {expenses.length > 0 && (
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={copySettlements}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#000000] hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedSummary ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={shareSettlements}
                      className="inline-flex items-center gap-1 rounded bg-[#ECD06F]/55 px-1.5 py-0.5 text-[11px] font-semibold text-[#000000] hover:bg-[#ECD06F]"
                    >
                      <Share2 className="h-3 w-3" />
                      {sharedSummary ? 'Shared' : 'Share'}
                    </button>
                  </div>
                )}
              </div>

              {settlements.length === 0 ? (
                <p className="mt-2.5 text-xs leading-relaxed text-[#8A8F98]">
                  {expenses.length === 0
                    ? 'Add shared trip expenses above to auto-calculate settlements.'
                    : `All ${travelersCount} ${
                        travelersCount === 1 ? 'traveler is' : 'travelers are'
                      } settled up.`}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-black/7">
                  {settlements.map((s, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between py-2 text-xs"
                    >
                      <span className="flex items-center gap-1.5 text-[#3E434B]">
                        <strong className="font-semibold text-[#111315]">
                          {s.from}
                        </strong>
                        <ArrowRight className="h-3 w-3 text-[#8A8F98]" />
                        <strong className="font-semibold text-[#0D6E82]">
                          {s.to}
                        </strong>
                      </span>
                      <span className="font-mono-num font-semibold text-[#111315]">
                        ₱{s.amount.toLocaleString('en-PH')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
                  Net Balances ({travelersCount})
                </p>
                <span className="text-[10px] text-[#8A8F98]">
                  + gets / − owes
                </span>
              </div>
              <div className="mt-2 grid max-h-40 grid-cols-2 gap-x-5 overflow-y-auto pr-0.5 coastal-scroll">
                {travelers.map((t) => {
                  const bal = Math.round(balances[t] || 0);
                  return (
                    <div
                      key={t}
                      className="flex items-center justify-between border-b border-black/7 py-1.5 text-xs"
                    >
                      <span className="truncate text-[#3E434B]">{t}</span>
                      <span
                        className={`font-mono-num font-semibold ${
                          bal > 0
                            ? 'text-[#157F53]'
                            : bal < 0
                            ? 'text-[#B42318]'
                            : 'text-[#8A8F98]'
                        }`}
                      >
                        {bal > 0
                          ? `+₱${bal}`
                          : bal < 0
                          ? `-₱${Math.abs(bal)}`
                          : '₱0'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recorded Expenses Ledger */}
          {expenses.length > 0 && (
            <div className="mt-5 border-t border-black/8 pt-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
                  Recorded Expenses ({expenses.length})
                </span>
                <button
                  type="button"
                  onClick={() => setExpenses([])}
                  className="text-[11px] font-medium text-[#B42318] hover:underline"
                >
                  Clear all
                </button>
              </div>
              <div className="max-h-52 divide-y divide-black/7 overflow-y-auto pr-1 coastal-scroll">
                {expenses.map((exp) => {
                  const activeSplitCount = exp.splitAmong.filter((n) =>
                    travelers.includes(n)
                  ).length;
                  const isExcluded =
                    !travelers.includes(exp.paidBy) || activeSplitCount === 0;
                  return (
                    <div
                      key={exp.id}
                      className={`flex items-center justify-between gap-2 py-2.5 text-xs ${
                        isExcluded ? 'opacity-55' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate font-medium text-[#000000]">
                            {exp.description}
                          </p>
                          <span className="shrink-0 rounded bg-black/6 px-1.5 py-0.5 text-[9.5px] font-medium text-[#4A4A4A]">
                            {exp.category}
                          </span>
                          {isExcluded && (
                            <span className="shrink-0 rounded bg-[#FF9398]/35 px-1.5 py-0.5 text-[9.5px] font-semibold text-[#000000]">
                              Excluded ({travelersCount} pax)
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#76736C]">
                          Paid by{' '}
                          <span className="text-[#3E434B]">{exp.paidBy}</span> ·
                          split {activeSplitCount || exp.splitAmong.length} ways
                          (₱
                          {Math.round(
                            exp.amount /
                              Math.max(1, activeSplitCount || exp.splitAmong.length)
                          ).toLocaleString('en-PH')}
                          /pax)
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-mono-num font-semibold text-[#111315]">
                          ₱{Math.round(exp.amount).toLocaleString('en-PH')}
                        </span>
                        <button
                          type="button"
                          aria-label="Delete expense"
                          onClick={() =>
                            setExpenses((prev) =>
                              prev.filter((item) => item.id !== exp.id)
                            )
                          }
                          className="text-[#8A8F98] hover:text-[#B42318]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: Weather & Sea Outlook + Offline Island Map Saver */}
      <div id="guide-weather" className="space-y-4 scroll-mt-24">
        <section className="editorial-sheet overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 px-6 py-4">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
                Weather &amp; Sea Outlook
              </span>
              <span className="text-black/20">·</span>
              <span className="rounded bg-[#ECD06F]/55 px-1.5 py-0.5 font-semibold text-[#000000]">
                {weather.source === 'open-meteo-live'
                  ? 'Live Open-Meteo'
                  : 'Seasonal Forecast'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-[11px] text-[#8A8F98] sm:inline">
                {weather.updatedAt}
              </span>
              <button
                type="button"
                onClick={onRefreshWeather}
                disabled={weatherLoading || !isOnline}
                className="inline-flex items-center gap-1.5 rounded-md border border-black/12 bg-white px-2.5 py-1 text-[11px] font-medium text-[#111315] transition hover:bg-[#F7F6F2] disabled:opacity-45"
              >
                <RefreshCw
                  className={`h-3 w-3 text-[#0D6E82] ${
                    weatherLoading ? 'animate-spin' : ''
                  }`}
                />
                {weatherLoading ? 'Updating…' : 'Refresh'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 divide-y divide-black/8 md:grid-cols-3 md:divide-x md:divide-y-0">
            {weather.days.map((d) => (
              <div key={d.date} className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#000000]">
                      {d.dayLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#111315]">
                      {d.condition}
                    </p>
                  </div>
                  <WeatherIcon icon={d.icon} className="h-5 w-5" />
                </div>

                <div className="mt-4 flex items-baseline gap-2.5">
                  <span className="font-mono-num text-3xl font-semibold tracking-tight text-[#111315]">
                    {d.tempMin}–{d.tempMax}°C
                  </span>
                  <span className="font-mono-num text-xs text-[#5C616A]">
                    {d.rainChance}% rain
                  </span>
                </div>

                <dl className="mt-4 space-y-1.5 border-t border-black/7 pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8A8F98]">Waves</dt>
                    <dd className="font-mono-num font-medium text-[#111315]">
                      {d.waveHeightM}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8A8F98]">Wind</dt>
                    <dd className="font-mono-num font-medium text-[#111315]">
                      {d.windKmh} km/h {d.windDir}
                    </dd>
                  </div>
                  <p className="pt-1 text-[11px] font-medium text-[#0D6E82]">
                    {d.seaState}
                  </p>
                </dl>
              </div>
            ))}
          </div>

          <div className="border-t border-black/8 bg-[#FAF9F6] px-6 py-3 text-xs leading-relaxed text-[#5C616A]">
            {weather.note}
          </div>
        </section>

        {/* Compact Offline Access & Map Saver Bar */}
        <section className="editorial-sheet flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            {isOnline ? (
              <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-[#157F53]" />
            ) : (
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs">
                <span className="font-semibold text-[#111315]">
                  Offline Trip Access
                </span>
                <span
                  className={`font-medium ${
                    isOnline ? 'text-[#157F53]' : 'text-[#B45309]'
                  }`}
                >
                  · {isOnline ? 'Online' : 'Running Offline'}
                </span>
                {offlineStatus.swReady && (
                  <span className="font-mono-num text-[11px] text-[#5C616A]">
                    · {offlineStatus.cachedAssets} app files cached
                  </span>
                )}
                {offlineStatus.cachedTiles > 0 && (
                  <span className="font-mono-num text-[11px] text-[#0D6E82]">
                    · {offlineStatus.cachedTiles} map tiles saved
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#5C616A]">
                All {PLACES.length} spots, itineraries, budget, scooter rules,
                emergency hotlines, and photos work without signal. Pre-save
                Bantayan map tiles before boarding the ferry.
              </p>
              {showIosHint && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#000000]">
                  <Smartphone className="h-3 w-3 shrink-0" />
                  iPhone / iPad: tap Safari Share →{' '}
                  <strong>Add to Home Screen</strong> to install offline.
                </p>
              )}
              {installedStandalone && (
                <p className="mt-1 text-[11px] font-semibold text-[#157F53]">
                  Installed as offline app on this device.
                </p>
              )}
              {tileDownload.active && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/8">
                    <div
                      className="pharrell-shimmer-bar h-full rounded-full transition-all"
                      style={{
                        width: `${Math.round(
                          (tileDownload.done /
                            Math.max(1, tileDownload.total)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="font-mono-num text-[10.5px] text-[#5C616A]">
                    {tileDownload.done}/{tileDownload.total} tiles
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {canInstallPwa && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="pharrell-yellow-pill inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition"
              >
                <Smartphone className="h-3.5 w-3.5" />
                Install App
              </button>
            )}
            {!installedStandalone && (
              <button
                type="button"
                onClick={onOpenInstallGuide}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-2 text-xs font-semibold text-[#000000] transition hover:bg-[#ECD06F]/35"
              >
                <Smartphone className="h-3.5 w-3.5" />
                Home Screen Guide
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadOfflineMap}
              disabled={
                tileDownload.active || !isOnline || !offlineStatus.supported
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#000000] px-4 py-2 text-xs font-semibold text-[#ECD06F] transition hover:bg-[#1f1f1f] disabled:opacity-40"
            >
              {offlineStatus.cachedTiles >= 60 && !tileDownload.active ? (
                <>
                  <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
                  Refresh Offline Map
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  {tileDownload.active
                    ? 'Saving Island Map…'
                    : 'Save Bantayan Map Offline'}
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* SECTION 3: Transit Logistics & Safety Briefings */}
      <div
        id="guide-advisories"
        className="grid grid-cols-1 gap-6 scroll-mt-24 lg:grid-cols-2"
      >
        <section className="editorial-sheet rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-block rounded bg-[#ECD06F]/55 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#000000]">
              {includesJan1 ? 'Jan 1–3 Holiday Logistics' : 'Transit & Port Guide'}
            </p>
            <span className="font-mono-num text-[11px] text-[#76736C]">
              {formatTripRange(tripDates)}
            </span>
          </div>
          <h2 className="font-editorial mt-1.5 text-3xl text-[#000000]">
            Bus &amp; Hagnaya Ferry Guide
          </h2>

          <div className="mt-5 space-y-4 text-xs leading-relaxed text-[#3E434B]">
            {/* Confirmed Booked Outbound Ferry Card */}
            <div className="rounded-xl border border-black/15 bg-[#ECD06F]/30 px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#000000]">
                  <Ship className="h-3.5 w-3.5" />
                  Booked Outbound Ferry — Jan 1
                </span>
                <span className="font-mono-num rounded bg-[#000000] px-2 py-0.5 text-[10.5px] font-semibold text-[#ECD06F]">
                  12:30 PM → 2:00 PM (14:00)
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] text-[#000000]">
                <strong>Hagnaya Port</strong> (12:30 PM) →{' '}
                <strong>Santa Fe Terminal Port</strong> (14:00 / 2:00 PM). Target
                the <strong>7:00–7:30 AM</strong> Ceres bus from Gatewalk to
                arrive at Hagnaya Port by 11:00–11:30 AM for smooth check-in.
              </p>
            </div>

            <div className="border-l-[3px] border-[#000000] pl-3.5">
              <p className="font-semibold text-[#000000]">
                1. Ayala Malls Gatewalk Terminal (Mandaue)
              </p>
              <p className="mt-1">
                Direct Ceres RoRo buses to Bantayan run{' '}
                <strong>1:15 AM–11:00 PM</strong>; Hagnaya aircon{' '}
                <strong>5:15 AM–6:45 PM</strong>, non-aircon{' '}
                <strong>3:00 AM–9:00 PM</strong>.
                {includesJan1 && (
                  <>
                    {' '}
                    Confirm departure bay on <strong>Dec 31</strong> during the
                    Jan 1–2 Gatewalk/CNBT transition.
                  </>
                )}
              </p>
            </div>

            <div className="border-l-[3px] border-[#FF9398] pl-3.5">
              <p className="font-semibold text-[#000000]">
                2. Hagnaya ↔ Santa Fe Ferry Schedule
              </p>
              <p className="mt-1">
                <strong>Super Shuttle</strong> (₱392/way) &amp;{' '}
                <strong>Island Shipping</strong> (₱380/way) run ~hourly crossings
                (~1 hr 15 min).{' '}
                {includesJan1 && (
                  <strong className="text-[#C81E37]">
                    On Jan 1, Super Shuttle starts at 8:00 AM and Aznar Shipping
                    (Kawit) has NO trips.
                  </strong>
                )}
              </p>
            </div>

            {/* Offline Ferry Quick-Reference Table */}
            <div className="overflow-hidden rounded-xl border border-black/10 bg-white/75 text-[11px]">
              <div className="flex items-center gap-1.5 border-b border-black/8 bg-black/[0.03] px-3 py-2 font-semibold text-[#000000]">
                <Ship className="h-3.5 w-3.5" />
                Hagnaya ↔ Santa Fe Quick Reference
              </div>
              <div className="divide-y divide-black/7">
                <div className="grid grid-cols-12 gap-2 px-3 py-2">
                  <span className="col-span-4 font-semibold text-[#000000]">
                    Super Shuttle
                  </span>
                  <span className="font-mono-num col-span-5 text-[#4A4A4A]">
                    Hagnaya ~5:30 AM–5:30 PM
                  </span>
                  <span className="font-mono-num col-span-3 text-right font-semibold text-[#000000]">
                    ₱392/way
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-2 px-3 py-2">
                  <span className="col-span-4 font-semibold text-[#000000]">
                    Island Shipping
                  </span>
                  <span className="font-mono-num col-span-5 text-[#4A4A4A]">
                    Hagnaya ~5:00 AM–5:30 PM
                  </span>
                  <span className="font-mono-num col-span-3 text-right font-semibold text-[#000000]">
                    ₱380/way
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-2 px-3 py-2">
                  <span className="col-span-4 font-semibold text-[#000000]">
                    Santa Fe Return
                  </span>
                  <span className="font-mono-num col-span-5 text-[#4A4A4A]">
                    Last trips ~4:30–5:30 PM
                  </span>
                  <span className="font-mono-num col-span-3 text-right text-[#4A4A4A]">
                    ~1h 15m
                  </span>
                </div>
              </div>
            </div>

            <div className="border-l-[3px] border-[#ECD06F] pl-3.5">
              <p className="font-semibold text-[#000000]">
                3. Hagnaya High-Tide Loading Buffer
              </p>
              <p className="mt-1">
                Cebu Port Authority pauses loading at Hagnaya wharf during high
                tide due to <strong>2025 earthquake subsidence</strong>. Build
                buffer time—reach Santa Fe Port by <strong>11:30 AM–12:00 PM</strong>{' '}
                on Day 3.
              </p>
            </div>
          </div>
        </section>

        <section className="editorial-sheet flex flex-col justify-between gap-5 rounded-2xl p-6">
          <div>
            <p className="inline-block rounded bg-[#FF9398]/35 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#000000]">
              On-Island Advisories
            </p>
            <h2 className="font-editorial mt-1.5 text-3xl text-[#000000]">
              Safety &amp; Local Notes
            </h2>

            <div className="mt-5 space-y-4 text-xs leading-relaxed text-[#3E434B]">
              <div className="border-l-[3px] border-[#FF9398] pl-3.5">
                <p className="font-semibold text-[#000000]">
                  Resort Scam Alert
                </p>
                <p className="mt-1">
                  Beware of fake Bantayan resort Facebook pages requesting
                  personal GCash deposits—verify official pages, platforms, or
                  confirmed phone numbers only.
                </p>
              </div>

              <div className="border-l-[3px] border-[#ECD06F] pl-3.5">
                <p className="font-semibold text-[#000000]">
                  Post-Sept 2025 Earthquake Closures
                </p>
                <p className="mt-1">
                  <strong>Ogtong Cave</strong> is closed due to rockfalls;{' '}
                  <strong>St. Peter the Apostle Parish</strong> interior is
                  closed (outdoor Masses only—exterior &amp; plaza remain open).
                </p>
              </div>

              <div className="border-l-[3px] border-[#000000] pl-3.5">
                <p className="font-semibold text-[#000000]">
                  Health &amp; Cash
                </p>
                <p className="mt-1">
                  Pack <strong>mosquito repellent</strong> (Nov 2026 dengue
                  advisory) and withdraw sufficient <strong>cash</strong> in
                  Cebu City—island ATMs often run empty over holiday weekends.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-black/8 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <a
                  href="https://www.pagasa.dost.gov.ph/marine#gale-warning"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#000000] underline decoration-[#ECD06F] decoration-2 underline-offset-2 hover:decoration-[#FF9398]"
                >
                  PAGASA Gale Warnings
                  <ExternalLink className="h-3 w-3" />
                </a>
                <span className="text-black/20">·</span>
                <a
                  href="https://www.pagasa.dost.gov.ph/weather"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#000000] underline decoration-[#ECD06F] decoration-2 underline-offset-2 hover:decoration-[#FF9398]"
                >
                  PAGASA Forecast
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <button
                type="button"
                onClick={onOpenEmergency}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#000000] px-3 py-1.5 text-xs font-semibold text-[#FF9398] transition hover:bg-[#FF9398] hover:text-[#000000]"
              >
                <Siren className="h-3.5 w-3.5" />
                Open LGU Emergency Directory
              </button>
            </div>
            <p className="text-[11px] text-[#76736C]">
              Always check PCG Central Visayas &amp; Santa Fe Tourism advisories
              before boarding ferries or Virgin Island boats. National
              Emergency: <strong className="text-[#000000]">911</strong>.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
