import React, { useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  Bike,
  Bus,
  Car,
  Minus,
  Plus,
  Ship,
  Ticket,
  Utensils,
  Waves,
} from 'lucide-react';

import { CustomPlan } from '../types';
import { estimateCustomPlanFees } from '../utils/customPlan';

type Tier = 'budget' | 'midrange';
type BusOption = 'aircon' | 'non-ac';
type FerryOption = 'island' | 'supershuttle';

interface LineItem {
  id: string;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
  groupMin: number;
  groupMax: number;
  perPaxMin: number;
  perPaxMax: number;
  tag: string;
}

function formatPeso(amount: number): string {
  return '₱' + Math.round(amount).toLocaleString('en-PH');
}

function formatRange(min: number, max: number): string {
  if (Math.round(min) === Math.round(max)) return formatPeso(min);
  return `${formatPeso(min)}–${formatPeso(max)}`;
}

interface BudgetCalculatorProps {
  travelers: number;
  onChangeTravelers: (count: number) => void;
  customPlan?: CustomPlan;
}

const BUDGET_PREFS_STORAGE_KEY = 'bantayan2027_budget_prefs_v1';

interface SavedBudgetPrefs {
  tier: Tier;
  discountedPax: number;
  busOption: BusOption;
  ferryOption: FerryOption;
  scooterCount: number;
  scooterDays: number;
  scooterRate: number;
  replaceTourTrikes: boolean;
  syncCustomFees: boolean;
}

function loadBudgetPrefs(): SavedBudgetPrefs {
  try {
    const raw = localStorage.getItem(BUDGET_PREFS_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        tier: p.tier === 'midrange' ? 'midrange' : 'budget',
        discountedPax:
          typeof p.discountedPax === 'number' && p.discountedPax >= 0
            ? Math.min(30, Math.round(p.discountedPax))
            : 0,
        busOption: p.busOption === 'non-ac' ? 'non-ac' : 'aircon',
        ferryOption: p.ferryOption === 'island' ? 'island' : 'supershuttle',
        scooterCount:
          typeof p.scooterCount === 'number'
            ? Math.max(0, Math.min(10, Math.round(p.scooterCount)))
            : 3,
        scooterDays:
          typeof p.scooterDays === 'number'
            ? Math.max(1, Math.min(5, Math.round(p.scooterDays)))
            : 2,
        scooterRate:
          typeof p.scooterRate === 'number'
            ? Math.max(0, Math.min(2000, Math.round(p.scooterRate)))
            : 350,
        replaceTourTrikes: Boolean(p.replaceTourTrikes),
        syncCustomFees: Boolean(p.syncCustomFees),
      };
    }
  } catch {}
  return {
    tier: 'budget',
    discountedPax: 0,
    busOption: 'aircon',
    ferryOption: 'supershuttle',
    scooterCount: 3,
    scooterDays: 2,
    scooterRate: 350,
    replaceTourTrikes: false,
    syncCustomFees: false,
  };
}

export const BudgetCalculator: React.FC<BudgetCalculatorProps> = ({
  travelers,
  onChangeTravelers,
  customPlan,
}) => {
  const [initialPrefs] = useState<SavedBudgetPrefs>(loadBudgetPrefs);
  const [tier, setTier] = useState<Tier>(initialPrefs.tier);
  const [discountedPax, setDiscountedPax] = useState<number>(
    initialPrefs.discountedPax
  );
  const [busOption, setBusOption] = useState<BusOption>(initialPrefs.busOption);
  const [ferryOption, setFerryOption] = useState<FerryOption>(
    initialPrefs.ferryOption
  );
  const [scooterCount, setScooterCount] = useState<number>(
    initialPrefs.scooterCount
  );
  const [scooterDays, setScooterDays] = useState<number>(
    initialPrefs.scooterDays
  );
  const [scooterRate, setScooterRate] = useState<number>(
    initialPrefs.scooterRate
  );
  const [replaceTourTrikes, setReplaceTourTrikes] = useState<boolean>(
    initialPrefs.replaceTourTrikes
  );
  const [syncCustomFees, setSyncCustomFees] = useState<boolean>(
    initialPrefs.syncCustomFees
  );

  const customFeesSummary = useMemo(
    () => (customPlan ? estimateCustomPlanFees(customPlan, travelers) : null),
    [customPlan, travelers]
  );
  const hasCustomActivityFees = Boolean(
    customFeesSummary && customFeesSummary.items.length > 0
  );
  const usingCustomFees = syncCustomFees && hasCustomActivityFees;

  const safeDiscounted = Math.min(discountedPax, travelers);
  const regularPax = travelers - safeDiscounted;

  useEffect(() => {
    setDiscountedPax((d) => Math.min(d, travelers));
  }, [travelers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        BUDGET_PREFS_STORAGE_KEY,
        JSON.stringify({
          tier,
          discountedPax: safeDiscounted,
          busOption,
          ferryOption,
          scooterCount,
          scooterDays,
          scooterRate,
          replaceTourTrikes,
          syncCustomFees,
        })
      );
    } catch {}
  }, [
    tier,
    safeDiscounted,
    busOption,
    ferryOption,
    scooterCount,
    scooterDays,
    scooterRate,
    replaceTourTrikes,
    syncCustomFees,
  ]);

  const updateTravelers = (next: number) => {
    const clamped = Math.max(1, Math.min(30, next));
    onChangeTravelers(clamped);
    if (discountedPax > clamped) setDiscountedPax(clamped);
  };

  const calculation = useMemo(() => {
    const busBaseMin = busOption === 'aircon' ? 600 : 490;
    const busBaseMax = busOption === 'aircon' ? 720 : 490;
    const busGroupMin =
      regularPax * busBaseMin + safeDiscounted * (busBaseMin * 0.8);
    const busGroupMax =
      regularPax * busBaseMax + safeDiscounted * (busBaseMax * 0.8);

    const ferryBase = ferryOption === 'island' ? 760 : 784;
    const ferryGroup =
      regularPax * ferryBase + safeDiscounted * (ferryBase * 0.8);

    const portEcoMin = travelers * (40 + 30);
    const portEcoMax = travelers * (50 + 30);

    const portTrikeMin = travelers * 60;
    const portTrikeMax = travelers * 100;

    const roomUnits = Math.ceil(travelers / 6);
    const stayMin = (tier === 'budget' ? 5000 : 11600) * roomUnits;
    const stayMax = (tier === 'budget' ? 7000 : 16000) * roomUnits;

    const boatsNeeded = Math.ceil(travelers / 8);
    const virginMin = usingCustomFees
      ? customFeesSummary!.groupMin
      : boatsNeeded * 1500 + travelers * (100 + 250);
    const virginMax = usingCustomFees
      ? customFeesSummary!.groupMax
      : boatsNeeded * 2000 + travelers * (100 + 350);

    const trikeSets = Math.ceil(travelers / 6);
    const useScootersForLand = scooterCount > 0 && replaceTourTrikes;
    const defaultLandEntrances = usingCustomFees ? 0 : travelers * (70 + 50);
    const landMin =
      (useScootersForLand ? 0 : trikeSets * 1000 + trikeSets * 300) +
      defaultLandEntrances;
    const landMax =
      (useScootersForLand ? 0 : trikeSets * 1600 + trikeSets * 400) +
      defaultLandEntrances;

    const scooterTotal =
      Math.max(0, scooterCount) *
      Math.max(1, scooterDays) *
      Math.max(0, scooterRate);

    const mealMin = travelers * (tier === 'budget' ? 1200 : 2200);
    const mealMax = travelers * (tier === 'budget' ? 1800 : 3200);

    const items: LineItem[] = [
      {
        id: 'bus',
        label:
          busOption === 'aircon'
            ? 'Ceres Aircon Bus (Round-Trip)'
            : 'Ceres Non-Aircon Bus (Round-Trip)',
        sublabel:
          busOption === 'aircon'
            ? '₱600–₱720/pax RT · Gatewalk ↔ Hagnaya'
            : '₱490/pax RT · Gatewalk ↔ Hagnaya',
        icon: Bus,
        groupMin: busGroupMin,
        groupMax: busGroupMax,
        perPaxMin: busGroupMin / travelers,
        perPaxMax: busGroupMax / travelers,
        tag: safeDiscounted > 0 ? `${safeDiscounted} w/ 20% off` : 'Transit',
      },
      {
        id: 'ferry',
        label:
          ferryOption === 'island'
            ? 'Island Shipping Ferry (Round-Trip)'
            : 'Super Shuttle Ferry (Round-Trip)',
        sublabel:
          ferryOption === 'island'
            ? '₱760 RT (₱380/way) · Booked Jan 1: 12:30 PM Hagnaya → 2:00 PM Santa Fe'
            : '₱784 RT (₱392/way) · Booked Jan 1: 12:30 PM Hagnaya → 2:00 PM Santa Fe',
        icon: Ship,
        groupMin: ferryGroup,
        groupMax: ferryGroup,
        perPaxMin: ferryGroup / travelers,
        perPaxMax: ferryGroup / travelers,
        tag: safeDiscounted > 0 ? `${safeDiscounted} w/ 20% off` : 'Ferry',
      },
      {
        id: 'port-fees',
        label: 'Port Terminal Fees & Santa Fe Eco Fee',
        sublabel: '~₱40–₱50/pax terminal fees RT + ₱30/pax arrival eco fee',
        icon: Ticket,
        groupMin: portEcoMin,
        groupMax: portEcoMax,
        perPaxMin: 70,
        perPaxMax: 80,
        tag: 'Mandatory',
      },
      {
        id: 'port-trikes',
        label: 'Port ↔ Resort Tricycles (Round-Trip)',
        sublabel: '~₱60–₱100/pax arrival & departure transfers',
        icon: Car,
        groupMin: portTrikeMin,
        groupMax: portTrikeMax,
        perPaxMin: 60,
        perPaxMax: 100,
        tag: 'Local transfer',
      },
      {
        id: 'stay',
        label:
          tier === 'budget'
            ? '2 Nights Accommodation (Budget Room)'
            : '2 Nights Accommodation (Mid-Range Beachfront)',
        sublabel:
          tier === 'budget'
            ? `₱5,000–₱7,000 total (${roomUnits} group room${roomUnits > 1 ? 's' : ''}) split ${travelers} ways`
            : `₱11,600–₱16,000 total (${roomUnits} beachfront set${roomUnits > 1 ? 's' : ''}) split ${travelers} ways`,
        icon: BedDouble,
        groupMin: stayMin,
        groupMax: stayMax,
        perPaxMin: stayMin / travelers,
        perPaxMax: stayMax / travelers,
        tag: '2 nights',
      },
      {
        id: 'virgin',
        label: usingCustomFees
          ? `Custom Itinerary Activities (${customFeesSummary!.items.length} paid stops)`
          : 'Virgin Island Hopping (Boat + Eco + Entry)',
        sublabel: usingCustomFees
          ? customFeesSummary!.items.map((it) => it.name).join(' · ')
          : `₱1,500–₱2,000 boat (${boatsNeeded}x) + ₱100/pax eco + ₱250–₱350/pax entrance`,
        icon: Waves,
        groupMin: virginMin,
        groupMax: virginMax,
        perPaxMin: virginMin / travelers,
        perPaxMax: virginMax / travelers,
        tag: usingCustomFees ? 'Custom Plan' : 'Day 2 AM',
      },
      {
        id: 'land-tour',
        label: usingCustomFees
          ? useScootersForLand
            ? 'Land Tour Transport (Using Scooters)'
            : 'Land Tour & Market Tricycles Only'
          : useScootersForLand
          ? 'Land Tour Entrances Only (Using Scooters)'
          : 'Land Tour Trikes, Entrances & Market Run',
        sublabel: usingCustomFees
          ? useScootersForLand
            ? 'Tour trikes replaced by scooters · entrances synced from Custom Plan above'
            : `${trikeSets * 2} trikes (${formatRange(trikeSets * 1000, trikeSets * 1600)}) + market trike (${formatRange(trikeSets * 300, trikeSets * 400)}) · entrances synced above`
          : useScootersForLand
          ? 'Sandira ₱70 + Omagieca ₱50/pax (tour trikes replaced by scooters)'
          : `${trikeSets * 2} trikes (${formatRange(trikeSets * 1000, trikeSets * 1600)}) + Sandira ₱70 & Omagieca ₱50 + market trike (${formatRange(trikeSets * 300, trikeSets * 400)})`,
        icon: Car,
        groupMin: landMin,
        groupMax: landMax,
        perPaxMin: landMin / travelers,
        perPaxMax: landMax / travelers,
        tag: 'Day 2–3',
      },
      {
        id: 'scooters',
        label: `Scooter Rentals (${scooterCount} bike${scooterCount === 1 ? '' : 's'} × ${scooterDays}d)`,
        sublabel:
          scooterCount > 0
            ? `${formatPeso(scooterRate)}/day per bike (24-hr cycle; fuel excluded ~₱100–₱150/bike)`
            : '0 bikes selected',
        icon: Bike,
        groupMin: scooterTotal,
        groupMax: scooterTotal,
        perPaxMin: scooterTotal / travelers,
        perPaxMax: scooterTotal / travelers,
        tag: scooterCount > 0 ? 'Self-drive' : 'Skipped',
      },
      {
        id: 'meals',
        label:
          tier === 'budget'
            ? 'Meals & Coffee (3 Days · Budget)'
            : 'Meals & Coffee (3 Days · Mid-Range)',
        sublabel:
          tier === 'budget'
            ? '₱1,200–₱1,800/pax (silogs, MJ Square shared seafood, snacks)'
            : '₱2,200–₱3,200/pax (seafood feasts, AYO CAFE coffee, drinks)',
        icon: Utensils,
        groupMin: mealMin,
        groupMax: mealMax,
        perPaxMin: mealMin / travelers,
        perPaxMax: mealMax / travelers,
        tag: '3 days',
      },
    ];

    const totalGroupMin = items.reduce((s, it) => s + it.groupMin, 0);
    const totalGroupMax = items.reduce((s, it) => s + it.groupMax, 0);

    const sharedPerPaxMin =
      (portEcoMin +
        portTrikeMin +
        stayMin +
        virginMin +
        landMin +
        scooterTotal +
        mealMin) /
      travelers;
    const sharedPerPaxMax =
      (portEcoMax +
        portTrikeMax +
        stayMax +
        virginMax +
        landMax +
        scooterTotal +
        mealMax) /
      travelers;

    return {
      items,
      totalGroupMin,
      totalGroupMax,
      avgPerPaxMin: totalGroupMin / travelers,
      avgPerPaxMax: totalGroupMax / travelers,
      regularIndividualMin: sharedPerPaxMin + busBaseMin + ferryBase,
      regularIndividualMax: sharedPerPaxMax + busBaseMax + ferryBase,
      discountedIndividualMin:
        sharedPerPaxMin + (busBaseMin + ferryBase) * 0.8,
      discountedIndividualMax:
        sharedPerPaxMax + (busBaseMax + ferryBase) * 0.8,
      totalDiscountSavingsMin:
        safeDiscounted * (busBaseMin + ferryBase) * 0.2,
      totalDiscountSavingsMax:
        safeDiscounted * (busBaseMax + ferryBase) * 0.2,
    };
  }, [
    travelers,
    tier,
    safeDiscounted,
    regularPax,
    busOption,
    ferryOption,
    scooterCount,
    scooterDays,
    scooterRate,
    replaceTourTrikes,
    usingCustomFees,
    customFeesSummary,
  ]);

  return (
    <div className="space-y-8">
      {/* Editorial Page Masthead */}
      <header className="flex flex-col gap-4 border-b border-black/12 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#000000]">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-[#000000]" />
              <span className="h-2 w-2 rounded-full bg-[#ECD06F]" />
              <span className="h-2 w-2 rounded-full bg-[#FF9398]" />
            </span>
            3 Days, 2 Nights · Santa Fe · Bantayan · Madridejos
          </p>
          <h1 className="font-editorial mt-1 text-4xl leading-none text-[#000000] sm:text-5xl">
            Trip Budget
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#4A4A4A]">
            Live estimates in Philippine Pesos for transport, accommodation,
            Virgin Island hopping, scooters, and dining.
          </p>
        </div>

        {/* Clean Segmented Tier Switcher */}
        <div className="inline-flex self-start rounded-lg bg-[#000000] p-1 text-xs font-medium sm:self-auto">
          <button
            type="button"
            onClick={() => setTier('budget')}
            className={`rounded-md px-3.5 py-1.5 transition ${
              tier === 'budget'
                ? 'bg-[#ECD06F] font-semibold text-[#000000]'
                : 'text-white/70 hover:text-white'
            }`}
          >
            Budget
          </button>
          <button
            type="button"
            onClick={() => setTier('midrange')}
            className={`rounded-md px-3.5 py-1.5 transition ${
              tier === 'midrange'
                ? 'bg-[#FF9398] font-semibold text-[#000000]'
                : 'text-white/70 hover:text-white'
            }`}
          >
            Mid-Range
          </button>
        </div>
      </header>

      {/* Main 2-Column Financial Studio */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* LEFT STICKY SUMMARY LEDGER (4 cols) */}
        <aside className="editorial-sheet frosted-rim-top rounded-2xl p-6 lg:sticky lg:top-22 lg:col-span-4">
          <div className="flex items-center justify-between text-xs text-[#4A4A4A]">
            <span className="font-semibold uppercase tracking-[0.06em] text-[#000000]">
              Estimate Summary
            </span>
            <span className="font-mono-num rounded bg-[#ECD06F]/60 px-2 py-0.5 text-[11px] font-semibold text-[#000000]">
              {travelers} pax · {tier === 'budget' ? 'Budget' : 'Mid-Range'}
            </span>
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <p className="text-xs text-[#4A4A4A]">Per Person</p>
              <p className="font-mono-num mt-1 text-3xl font-semibold tracking-tight text-[#000000]">
                {formatRange(
                  calculation.avgPerPaxMin,
                  calculation.avgPerPaxMax
                )}
              </p>
              {safeDiscounted > 0 && regularPax > 0 && (
                <p className="mt-1.5 text-xs text-[#4A4A4A]">
                  Regular{' '}
                  <span className="font-mono-num font-medium text-[#000000]">
                    {formatRange(
                      calculation.regularIndividualMin,
                      calculation.regularIndividualMax
                    )}
                  </span>{' '}
                  · Discounted{' '}
                  <span className="font-mono-num rounded bg-[#ECD06F]/45 px-1 font-semibold text-[#000000]">
                    {formatRange(
                      calculation.discountedIndividualMin,
                      calculation.discountedIndividualMax
                    )}
                  </span>
                </p>
              )}
            </div>

            <div className="border-t border-black/10 pt-4">
              <p className="text-xs text-[#4A4A4A]">
                Total Group ({travelers}{' '}
                {travelers === 1 ? 'traveler' : 'travelers'})
              </p>
              <p className="font-mono-num mt-1 inline-block rounded-lg bg-[#000000] px-3 py-1 text-2xl font-semibold tracking-tight text-[#ECD06F]">
                {formatRange(
                  calculation.totalGroupMin,
                  calculation.totalGroupMax
                )}
              </p>
            </div>

            {safeDiscounted > 0 && (
              <div className="flex items-center justify-between rounded-lg bg-[#FF9398]/25 px-3 py-2 text-xs">
                <span className="font-medium text-[#000000]">
                  20% Student / Sr / PWD Savings
                </span>
                <span className="font-mono-num font-semibold text-[#000000]">
                  −
                  {formatRange(
                    calculation.totalDiscountSavingsMin,
                    calculation.totalDiscountSavingsMax
                  )}
                </span>
              </div>
            )}
          </div>

          <p className="mt-6 border-t border-black/8 pt-4 text-xs leading-relaxed text-[#5C616A]">
            Carry an extra{' '}
            <strong className="font-semibold text-[#111315]">
              ₱500–₱1,000/pax
            </strong>{' '}
            in cash for Bantayan Market <em>danggit</em> &amp; dried squid
            pasalubong and holiday peak fares.
          </p>
        </aside>

        {/* RIGHT CONTROLS + ITEMIZED LEDGER (8 cols) */}
        <div className="space-y-8 lg:col-span-8">
          {/* Structured Configuration Sheet */}
          <section className="editorial-sheet divide-y divide-black/8 rounded-2xl">
            {/* Row 1: Travelers & Discounts */}
            <div className="grid grid-cols-1 divide-y divide-black/8 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="text-xs font-semibold text-[#111315]">
                    Travelers
                  </p>
                  <p className="text-[11px] text-[#8A8F98]">
                    Synced across app (1–30)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateTravelers(travelers - 1)}
                    disabled={travelers <= 1}
                    aria-label="Decrease travelers"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#111315] hover:bg-[#F7F6F2] disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={travelers}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isNaN(v)) updateTravelers(v);
                    }}
                    aria-label="Custom number of travelers"
                    className="font-mono-num w-10 text-center text-base font-semibold text-[#111315] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateTravelers(travelers + 1)}
                    disabled={travelers >= 30}
                    aria-label="Increase travelers"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#111315] hover:bg-[#F7F6F2] disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="text-xs font-semibold text-[#111315]">
                    20% Discount Pax
                  </p>
                  <p className="text-[11px] text-[#8A8F98]">
                    Student, Senior, or PWD ID
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDiscountedPax(Math.max(0, safeDiscounted - 1))
                    }
                    disabled={safeDiscounted <= 0}
                    aria-label="Decrease discounted passengers"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#111315] hover:bg-[#F7F6F2] disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-num w-10 text-center text-base font-semibold text-[#111315]">
                    {safeDiscounted}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDiscountedPax((d) => Math.min(travelers, d + 1))
                    }
                    disabled={safeDiscounted >= travelers}
                    aria-label="Increase discounted passengers"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#111315] hover:bg-[#F7F6F2] disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Row 2: Bus & Ferry Class */}
            <div className="grid grid-cols-1 divide-y divide-black/8 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="p-5">
                <p className="text-xs font-semibold text-[#111315]">
                  Ceres Bus Class
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-lg bg-[#F4F3EE] p-1">
                  <button
                    type="button"
                    onClick={() => setBusOption('aircon')}
                    className={`rounded-md px-2.5 py-1.5 text-xs transition ${
                      busOption === 'aircon'
                        ? 'bg-white font-semibold text-[#111315] shadow-2xs'
                        : 'text-[#5C616A] hover:text-[#111315]'
                    }`}
                  >
                    Aircon · ₱600–720
                  </button>
                  <button
                    type="button"
                    onClick={() => setBusOption('non-ac')}
                    className={`rounded-md px-2.5 py-1.5 text-xs transition ${
                      busOption === 'non-ac'
                        ? 'bg-white font-semibold text-[#111315] shadow-2xs'
                        : 'text-[#5C616A] hover:text-[#111315]'
                    }`}
                  >
                    Non-AC · ₱490
                  </button>
                </div>
              </div>

              <div className="p-5">
                <p className="text-xs font-semibold text-[#111315]">
                  Hagnaya Ferry Line
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-lg bg-[#F4F3EE] p-1">
                  <button
                    type="button"
                    onClick={() => setFerryOption('supershuttle')}
                    className={`rounded-md px-2.5 py-1.5 text-xs transition ${
                      ferryOption === 'supershuttle'
                        ? 'bg-white font-semibold text-[#111315] shadow-2xs'
                        : 'text-[#5C616A] hover:text-[#111315]'
                    }`}
                  >
                    Super Shuttle · ₱784
                  </button>
                  <button
                    type="button"
                    onClick={() => setFerryOption('island')}
                    className={`rounded-md px-2.5 py-1.5 text-xs transition ${
                      ferryOption === 'island'
                        ? 'bg-white font-semibold text-[#111315] shadow-2xs'
                        : 'text-[#5C616A] hover:text-[#111315]'
                    }`}
                  >
                    Island Ship · ₱760
                  </button>
                </div>
              </div>
            </div>

            {/* Row 3: Scooter Rentals */}
            <div className="p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#111315]">
                    Motorcycle / Scooter Rentals
                  </p>
                  <p className="font-mono-num mt-0.5 text-[11px] text-[#5C616A]">
                    {scooterCount} bike{scooterCount === 1 ? '' : 's'} ×{' '}
                    {scooterDays}d @ {formatPeso(scooterRate)}/day ={' '}
                    <span className="font-semibold text-[#111315]">
                      {formatPeso(scooterCount * scooterDays * scooterRate)}
                    </span>
                  </p>
                </div>

                {scooterCount > 0 && (
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#3E434B]">
                    <input
                      type="checkbox"
                      checked={replaceTourTrikes}
                      onChange={(e) => setReplaceTourTrikes(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#0D6E82]"
                    />
                    Skip Day 2–3 tour trikes
                  </label>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Bikes */}
                <div className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-2">
                  <span className="text-xs text-[#5C616A]">Bikes</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setScooterCount((n) => Math.max(0, n - 1))}
                      disabled={scooterCount <= 0}
                      aria-label="Decrease motorcycles"
                      className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/5 disabled:opacity-30"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-mono-num w-5 text-center text-sm font-semibold text-[#111315]">
                      {scooterCount}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setScooterCount((n) => Math.min(10, n + 1))
                      }
                      disabled={scooterCount >= 10}
                      aria-label="Increase motorcycles"
                      className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/5 disabled:opacity-30"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Days */}
                <div className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-2">
                  <span className="text-xs text-[#5C616A]">Days</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setScooterDays((d) => Math.max(1, d - 1))}
                      disabled={scooterDays <= 1}
                      aria-label="Decrease rental days"
                      className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/5 disabled:opacity-30"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-mono-num w-5 text-center text-sm font-semibold text-[#111315]">
                      {scooterDays}
                    </span>
                    <button
                      type="button"
                      onClick={() => setScooterDays((d) => Math.min(5, d + 1))}
                      disabled={scooterDays >= 5}
                      aria-label="Increase rental days"
                      className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/5 disabled:opacity-30"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Daily Rate */}
                <div className="flex items-center justify-between gap-2 rounded-lg border border-black/10 px-3 py-1.5">
                  <span className="text-xs text-[#5C616A]">₱/day</span>
                  <input
                    type="number"
                    min={0}
                    max={2000}
                    step={50}
                    value={scooterRate}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setScooterRate(Number.isNaN(val) ? 0 : Math.max(0, val));
                    }}
                    aria-label="Daily motorcycle rental rate in pesos"
                    className="font-mono-num w-16 text-right text-sm font-semibold text-[#111315] outline-none"
                  />
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#8A8F98]">
                <span>Common rates:</span>
                {[300, 350, 400, 700].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setScooterRate(preset)}
                    className={`font-mono-num rounded px-2 py-0.5 transition ${
                      scooterRate === preset
                        ? 'bg-[#000000] font-semibold text-[#ECD06F]'
                        : 'bg-black/6 text-[#4A4A4A] hover:bg-[#ECD06F]/45 hover:text-[#000000]'
                    }`}
                  >
                    ₱{preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Custom Itinerary Activity Sync Row */}
            {hasCustomActivityFees && customFeesSummary && (
              <div className="flex flex-col gap-2 bg-[#ECD06F]/16 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#000000]">
                    Custom Itinerary Activity Fees Detected
                  </p>
                  <p className="text-[11px] text-[#4A4A4A]">
                    {customFeesSummary.items.map((it) => it.name).join(', ')} (
                    {formatRange(
                      customFeesSummary.perPaxMin,
                      customFeesSummary.perPaxMax
                    )}
                    /pax)
                  </p>
                </div>
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#000000] ring-1 ring-black/10">
                  <input
                    type="checkbox"
                    checked={syncCustomFees}
                    onChange={(e) => setSyncCustomFees(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#000000]"
                  />
                  Use Custom Plan Fees
                </label>
              </div>
            )}
          </section>

          {/* Clean Stripe-Style Itemized Ledger Table */}
          <section className="editorial-sheet overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-black/8 px-5 py-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
                Itemized Breakdown
              </h2>
              <span className="font-mono-num text-[11px] text-[#8A8F98]">
                PHP · {travelers} pax
              </span>
            </div>

            <div className="divide-y divide-black/7">
              {calculation.items.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 px-5 py-4 transition hover:bg-[#FAF9F6] sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#8A8F98]" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <p className="text-sm font-medium text-[#111315]">
                            {item.label}
                          </p>
                          <span className="text-[11px] text-[#8A8F98]">
                            {item.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#5C616A]">
                          {item.sublabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-baseline justify-between gap-6 pl-7 sm:justify-end sm:pl-0">
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] text-[#8A8F98] sm:hidden">
                          Per person
                        </p>
                        <p className="font-mono-num text-xs text-[#5C616A]">
                          {formatRange(item.perPaxMin, item.perPaxMax)}/pax
                        </p>
                      </div>
                      <div className="min-w-[104px] text-right">
                        <p className="text-[10px] text-[#8A8F98] sm:hidden">
                          Group
                        </p>
                        <p className="font-mono-num text-sm font-semibold text-[#111315]">
                          {formatRange(item.groupMin, item.groupMax)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Total Row */}
            <div className="flex items-center justify-between border-t border-black/10 bg-[#FAF9F6] px-5 py-4">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
                Total Estimated Spend ({travelers} pax)
              </span>
              <div className="text-right">
                <p className="font-mono-num text-base font-semibold text-[#111315]">
                  {formatRange(
                    calculation.totalGroupMin,
                    calculation.totalGroupMax
                  )}
                </p>
                <p className="font-mono-num text-[11px] font-medium text-[#4A4A4A]">
                  {formatRange(
                    calculation.avgPerPaxMin,
                    calculation.avgPerPaxMax
                  )}{' '}
                  per person
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
