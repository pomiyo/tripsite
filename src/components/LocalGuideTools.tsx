import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Bus,
  Check,
  CheckSquare,
  CloudRain,
  CloudSun,
  Copy,
  ExternalLink,
  LifeBuoy,
  Minus,
  Plus,
  RefreshCw,
  ShieldAlert,
  Ship,
  Sun,
  Trash2,
  Users,
  Wallet,
  Waves,
  Wind,
} from 'lucide-react';
import {
  ChecklistItem,
  DEFAULT_CHECKLIST,
  DEFAULT_TRAVELERS,
} from '../data/guide';
import { DailyWeather, SharedExpense, WeatherState } from '../types';
import { formatTripRange, TripDates } from '../utils/dates';
import { EmergencyContacts } from './EmergencyContacts';

interface LocalGuideToolsProps {
  weather: WeatherState;
  weatherLoading: boolean;
  onRefreshWeather: () => void;
  travelersCount: number;
  onChangeTravelers: (count: number) => void;
  tripDates: TripDates;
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
      return <Sun className={`${className} text-amber-500`} />;
    case 'wind':
      return <Wind className={`${className} text-sky-600`} />;
    case 'cloud-rain':
      return <CloudRain className={`${className} text-blue-600`} />;
    default:
      return <CloudSun className={`${className} text-sky-600`} />;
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

  // Greedy min-transfers settlement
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
}) => {
  // 1. Packing checklist state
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

  // 2. Expense splitter state (dynamically synced to custom travelersCount)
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
    for (let i = 0; i < travelersCount; i++) {
      list.push(storedNames[i] || `Traveler ${i + 1}`);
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
  const [expPaidBy, setExpPaidBy] = useState<string>(travelers[0] || 'Traveler 1');
  const [expCategory, setExpCategory] =
    useState<SharedExpense['category']>('Food & Drinks');
  const [expSplitAmong, setExpSplitAmong] = useState<string[]>(travelers);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Keep split selection & paidBy aligned ONLY when travelersCount changes
  // (so renaming a traveler preserves custom split toggles!)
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
    // Prevent duplicate traveler keys by disambiguating only on commit/non-empty collision
    const trimmed = nextName.trim();
    const effective =
      trimmed.length === 0
        ? `Traveler ${idx + 1}`
        : travelers.some((t, i) => i !== idx && t === trimmed)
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

  const copySettlements = async () => {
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
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {}
  };

  return (
    <div className="space-y-5">
      {/* SECTION 1: Dark Obsidian Weather & Sea Outlook Bento Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#071324] via-[#0b2545] to-[#0f3d5e] p-5 text-white shadow-xl shadow-slate-900/15 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
                <Waves className="h-3 w-3" />
                {weather.source === 'open-meteo-live'
                  ? 'Live Open-Meteo Feed'
                  : `${formatTripRange(tripDates)} Outlook`}
              </span>
              <span className="text-[11px] text-slate-300">
                Santa Fe (11.1536°N, 123.8090°E) • {weather.updatedAt}
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
              Weather & Sea Outlook ({formatTripRange(tripDates)})
            </h2>
          </div>

          <button
            type="button"
            onClick={onRefreshWeather}
            disabled={weatherLoading}
            className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60 sm:self-auto"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-cyan-300 ${
                weatherLoading ? 'animate-spin' : ''
              }`}
            />
            {weatherLoading ? 'Checking Open-Meteo…' : 'Refresh Live Weather'}
          </button>
        </div>

        <p className="mt-2.5 max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
          {weather.note}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {weather.days.map((d) => (
            <div
              key={d.date}
              className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-cyan-300">
                    {d.dayLabel}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {d.condition}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                  <WeatherIcon icon={d.icon} className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold tabular-nums text-white">
                  {d.tempMin}–{d.tempMax}°C
                </span>
                <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
                  Rain {d.rainChance}%
                </span>
              </div>

              <div className="mt-3 space-y-1 border-t border-white/10 pt-2.5 text-xs text-slate-300">
                <p className="flex items-center justify-between">
                  <span className="text-slate-400">Waves</span>
                  <span className="font-semibold text-white">
                    {d.waveHeightM}
                  </span>
                </p>
                <p className="flex items-center justify-between">
                  <span className="text-slate-400">Wind</span>
                  <span className="font-medium text-slate-200">
                    {d.windKmh} km/h {d.windDir}
                  </span>
                </p>
                <p className="text-[11px] font-semibold text-cyan-300">
                  {d.seaState}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: Transit Alerts & Safety Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Transit Alerts */}
        <section className="bento-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Bus className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Critical Holiday Logistics
              </p>
              <h3 className="font-display text-xl font-semibold text-slate-900">
                Jan 1–3 Transit Alerts
              </h3>
            </div>
          </div>

          <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700">
            <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
              <p className="font-bold text-slate-900">
                1. Ayala Malls Gatewalk Terminal (Mandaue)
              </p>
              <p className="mt-1">
                Direct Ceres RoRo buses to Bantayan run{' '}
                <strong>1:15 AM–11:00 PM</strong>; Hagnaya aircon buses run{' '}
                <strong>5:15 AM–6:45 PM</strong>, non-aircon{' '}
                <strong>3:00 AM–9:00 PM</strong>. Confirm departure bay on{' '}
                <strong>Dec 31</strong> during the Jan 1–2 Gatewalk/CNBT
                terminal transition.
              </p>
            </div>

            <div className="rounded-2xl bg-rose-50/75 p-3.5 ring-1 ring-rose-200/70">
              <p className="flex items-center gap-1.5 font-bold text-rose-950">
                <Ship className="h-3.5 w-3.5 text-rose-700" />
                2. Jan 1 Ferry Schedule — Use Hagnaya Port Only
              </p>
              <p className="mt-1 text-rose-900">
                <strong>Super Shuttle</strong> starts at{' '}
                <strong>8:00 AM</strong> from Hagnaya Port on Jan 1.{' '}
                <strong>Aznar Shipping (Kawit) has NO trips on Jan 1.</strong>
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50/75 p-3.5 ring-1 ring-amber-200/80">
              <p className="flex items-center gap-1.5 font-bold text-amber-950">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                3. Hagnaya High-Tide Loading Buffer
              </p>
              <p className="mt-1 text-amber-950/90">
                Cebu Port Authority pauses vehicle/passenger loading at Hagnaya
                wharf during high tide due to <strong>2025 earthquake subsidence</strong>.
                Build extra buffer—especially returning{' '}
                <strong>Sunday, Jan 3</strong> (reach Santa Fe Port by 11:30 AM–12:00 PM).
              </p>
            </div>
          </div>
        </section>

        {/* Safety & Local Notes + Emergency Links */}
        <section className="bento-card flex flex-col justify-between gap-4 rounded-3xl p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                  Know Before You Go
                </p>
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  Safety & Local Advisories
                </h3>
              </div>
            </div>

            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-700">
              <li className="flex gap-2.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
                <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  <strong>Resort Scam Alert:</strong> Beware of fake Bantayan
                  resort Facebook pages asking for personal GCash deposits—verify
                  official pages, booking platforms, or confirmed phone numbers
                  only.
                </span>
              </li>
              <li className="flex gap-2.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Post-Sept 2025 Earthquake Closures:</strong>{' '}
                  <strong>Ogtong Cave</strong> is closed due to rockfalls;{' '}
                  <strong>Bantayan Church (St. Peter Parish)</strong> interior is
                  closed (outdoor Masses only—exterior & plaza are open).
                </span>
              </li>
              <li className="flex gap-2.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
                <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                <span>
                  <strong>Health & Cash:</strong> Pack{' '}
                  <strong>mosquito repellent</strong> (Nov 2026 dengue advisory)
                  and carry enough <strong>cash</strong> from Cebu City—island
                  ATMs frequently run dry over the Jan 1–3 holiday weekend.
                </span>
              </li>
            </ul>
          </div>

          {/* Emergency & Quick Links */}
          <div className="rounded-2xl border border-sky-200/70 bg-sky-50/60 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sky-900">
              <LifeBuoy className="h-4 w-4 text-sky-700" />
              Emergency & Sea Advisory Links
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <a
                href="https://www.pagasa.dost.gov.ph/marine#gale-warning"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-sky-900 shadow-xs ring-1 ring-sky-200 transition hover:bg-sky-100/60"
              >
                PAGASA Gale Warnings
                <ExternalLink className="h-3.5 w-3.5 text-sky-700" />
              </a>
              <a
                href="https://www.pagasa.dost.gov.ph/weather"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-sky-900 shadow-xs ring-1 ring-sky-200 transition hover:bg-sky-100/60"
              >
                PAGASA Weather Forecast
                <ExternalLink className="h-3.5 w-3.5 text-sky-700" />
              </a>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-sky-950/80">
              <strong>Coast Guard & Santa Fe Tourism Reminder:</strong> Before
              heading to Hagnaya Port (Jan 1) or boarding Virgin Island boats
              (Jan 2), check Philippine Coast Guard (PCG) Central Visayas &
              Santa Fe Tourism advisories for any gale suspension. PH National
              Emergency Hotline: <strong>911</strong>.
            </p>
          </div>
        </section>
      </div>

      {/* SECTION 2.5: Local Government & Emergency Hotlines (Bantayan & Cebu) */}
      <EmergencyContacts />

      {/* SECTION 3: Interactive Group Tools (Packing Checklist + Expense Splitter) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* TOOL 1: Packing & Pre-Trip Checklist */}
        <section className="bento-card rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                Saved in Browser
              </p>
              <h3 className="font-display text-xl font-semibold text-slate-900">
                Packing & Pre-Trip Checklist
              </h3>
            </div>
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800">
              {checklistDone} / {allChecklist.length}
            </span>
          </div>

          {/* Progress bar */}
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{
                width: `${
                  allChecklist.length
                    ? (checklistDone / allChecklist.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1 coastal-scroll">
            {allChecklist.map((item) => {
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
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition ${
                    isChecked
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-200/80 bg-slate-50/80 hover:border-sky-300'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      isChecked
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-semibold ${
                        isChecked
                          ? 'text-slate-400 line-through'
                          : 'text-slate-800'
                      }`}
                    >
                      {item.label}
                    </p>
                    {item.note && (
                      <p className="mt-0.5 text-[11px] text-slate-500">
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
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add Custom Item */}
          <form onSubmit={addCustomChecklistItem} className="mt-3.5 flex gap-2">
            <input
              type="text"
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder="Add item (e.g., snorkel mask, card game)..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </section>

        {/* TOOL 2: Quick Group Expense Splitter (Custom N Travelers • Bento Studio) */}
        <section className="bento-card overflow-hidden rounded-3xl p-5 sm:p-6 lg:col-span-7">
          {/* Modern Dark-Obsidian Splitter Header & Live Balance Hero */}
          <div className="rounded-2xl bg-gradient-to-br from-[#071324] via-[#0b2545] to-[#0e4a6b] p-4 text-white shadow-md sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  <Wallet className="h-3 w-3" />
                  {travelersCount}-Traveler Auto-Settler • LocalStorage
                </span>
                <h3 className="mt-1.5 font-display text-xl font-bold text-white">
                  Quick Group Expense Splitter
                </h3>
              </div>

              {/* Inline Custom Travelers Counter + Edit Names */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-1 backdrop-blur-sm"
                  title="Adjust number of travelers"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onChangeTravelers(Math.max(1, travelersCount - 1))
                    }
                    disabled={travelersCount <= 1}
                    aria-label="Decrease travelers in expense splitter"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-35"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="min-w-[44px] text-center text-xs font-bold tabular-nums text-cyan-200">
                    {travelersCount} pax
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeTravelers(Math.min(30, travelersCount + 1))
                    }
                    disabled={travelersCount >= 30}
                    aria-label="Increase travelers in expense splitter"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-35"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingNames((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/15 px-3 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/25"
                >
                  <Users className="h-3.5 w-3.5" />
                  {editingNames ? 'Done' : `Edit ${travelersCount} Names`}
                </button>
              </div>
            </div>

            {/* Live KPI Bento Strip inside Dark Header */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/8 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Total Tracked
                </p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-white">
                  ₱{Math.round(totalSpent).toLocaleString('en-PH')}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/8 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Avg / Person
                </p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-cyan-300">
                  ₱
                  {Math.round(
                    totalSpent / Math.max(1, travelersCount)
                  ).toLocaleString('en-PH')}
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-white/10 bg-white/8 px-3 py-2.5 sm:col-span-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Transfers Needed
                </p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-emerald-300">
                  {settlements.length}
                </p>
              </div>
            </div>
          </div>

          {/* Editable Traveler Names */}
          {editingNames && (
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-sky-200/80 bg-sky-50/60 p-3 sm:grid-cols-3">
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
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none"
                  aria-label={`Traveler ${idx + 1} name`}
                />
              ))}
            </div>
          )}

          {/* Quick-fill presets */}
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400">
              Quick fill:
            </span>
            {[
              {
                label: 'Virgin Island Boat (₱1,800)',
                amount: 1800,
                cat: 'Boat & Tours' as const,
              },
              {
                label: 'Day 2 Land Trikes (₱1,400)',
                amount: 1400,
                cat: 'Transport' as const,
              },
              {
                label: 'MJ Square Dinner (₱2,400)',
                amount: 2400,
                cat: 'Food & Drinks' as const,
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  loadSampleExpense(
                    preset.label.split(' (')[0],
                    preset.amount,
                    preset.cat
                  )
                }
                className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"
              >
                + {preset.label}
              </button>
            ))}
          </div>

          {/* Add Expense Form */}
          <form
            onSubmit={addExpense}
            className="mt-3 space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="Expense (e.g., Virgin Island boat, seafood dinner)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-sky-500 focus:outline-none sm:col-span-5"
                required
              />
              <input
                type="number"
                min="1"
                step="any"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="Amount (₱)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold tabular-nums text-slate-800 focus:border-sky-500 focus:outline-none sm:col-span-3"
                required
              />
              <select
                value={expPaidBy}
                onChange={(e) => setExpPaidBy(e.target.value)}
                aria-label="Paid by"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:outline-none sm:col-span-4"
              >
                {travelers.map((t) => (
                  <option key={t} value={t}>
                    Paid by: {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500">
                  Split ({expSplitAmong.length}/{travelersCount}):
                </span>
                <button
                  type="button"
                  onClick={() => setExpSplitAmong(travelers)}
                  className="rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-300/70"
                >
                  All
                </button>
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
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        included
                          ? 'bg-slate-950 text-cyan-300 shadow-2xs'
                          : 'bg-white text-slate-400 ring-1 ring-slate-200'
                      }`}
                    >
                      {person}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-sky-600/20 transition hover:from-sky-700 hover:to-cyan-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Expense
              </button>
            </div>
          </form>

          {/* Summary & Who Owes Whom */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-sky-200/80 bg-sky-50/60 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wide text-sky-900">
                  Who Owes Whom
                </p>
                {expenses.length > 0 && (
                  <button
                    type="button"
                    onClick={copySettlements}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100/50"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedSummary ? 'Copied!' : 'Copy'}
                  </button>
                )}
              </div>

              {settlements.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  {expenses.length === 0
                    ? 'Add shared trip expenses above to auto-calculate settlements.'
                    : `All ${travelersCount} ${
                        travelersCount === 1 ? 'traveler is' : 'travelers are'
                      } settled up!`}
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {settlements.map((s, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs shadow-2xs ring-1 ring-sky-100"
                    >
                      <span className="flex items-center gap-1.5 font-medium text-slate-700">
                        <strong className="text-slate-900">{s.from}</strong>
                        <ArrowRight className="h-3 w-3 text-sky-600" />
                        <strong className="text-sky-800">{s.to}</strong>
                      </span>
                      <span className="font-bold tabular-nums text-slate-900">
                        ₱{s.amount.toLocaleString('en-PH')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Net Balances ({travelersCount})
                </p>
                <span className="text-[10px] font-semibold text-slate-400">
                  + receives / − owes
                </span>
              </div>
              <div className="mt-2 grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 coastal-scroll">
                {travelers.map((t) => {
                  const bal = Math.round(balances[t] || 0);
                  return (
                    <div
                      key={t}
                      className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-[11px] ring-1 ring-slate-200/70"
                    >
                      <span className="truncate font-medium text-slate-700">
                        {t}
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          bal > 0
                            ? 'text-emerald-600'
                            : bal < 0
                            ? 'text-rose-600'
                            : 'text-slate-400'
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

          {/* Recorded Expenses List */}
          {expenses.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">
                  Recorded Expenses ({expenses.length})
                </span>
                <button
                  type="button"
                  onClick={() => setExpenses([])}
                  className="text-[11px] font-medium text-rose-600 hover:underline"
                >
                  Clear all
                </button>
              </div>
              <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1 coastal-scroll">
                {expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">
                        {exp.description}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Paid by <strong>{exp.paidBy}</strong> • split{' '}
                        {exp.splitAmong.length} ways (₱
                        {Math.round(
                          exp.amount / Math.max(1, exp.splitAmong.length)
                        ).toLocaleString('en-PH')}
                        /pax)
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-bold text-slate-900">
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
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {expenses.length === 0 && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
              <CheckSquare className="h-4 w-4 text-sky-700" />
              Expenses and custom names save automatically on this device.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
