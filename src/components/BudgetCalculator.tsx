import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgePercent,
  BedDouble,
  Bike,
  Bus,
  Calculator,
  Car,
  Minus,
  Plus,
  Ship,
  Ticket,
  Users,
  Utensils,
  Waves,
} from 'lucide-react';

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
}

export const BudgetCalculator: React.FC<BudgetCalculatorProps> = ({
  travelers,
  onChangeTravelers,
}) => {
  const [tier, setTier] = useState<Tier>('budget');
  const [discountedPax, setDiscountedPax] = useState<number>(0);
  const [busOption, setBusOption] = useState<BusOption>('aircon');
  const [ferryOption, setFerryOption] = useState<FerryOption>('supershuttle');
  // Motorcycle / Scooter Rental controls (default: 3 bikes, 2 days, ₱350/day)
  const [scooterCount, setScooterCount] = useState<number>(3);
  const [scooterDays, setScooterDays] = useState<number>(2);
  const [scooterRate, setScooterRate] = useState<number>(350);
  const [replaceTourTrikes, setReplaceTourTrikes] = useState<boolean>(false);

  const safeDiscounted = Math.min(discountedPax, travelers);
  const regularPax = travelers - safeDiscounted;

  useEffect(() => {
    setDiscountedPax((d) => Math.min(d, travelers));
  }, [travelers]);

  const updateTravelers = (next: number) => {
    const clamped = Math.max(1, Math.min(30, next));
    onChangeTravelers(clamped);
    if (discountedPax > clamped) setDiscountedPax(clamped);
  };

  const calculation = useMemo(() => {
    // 1. Ceres Bus RT (20% off for Student/Senior/PWD)
    const busBaseMin = busOption === 'aircon' ? 600 : 490;
    const busBaseMax = busOption === 'aircon' ? 720 : 490;
    const busGroupMin =
      regularPax * busBaseMin + safeDiscounted * (busBaseMin * 0.8);
    const busGroupMax =
      regularPax * busBaseMax + safeDiscounted * (busBaseMax * 0.8);

    // 2. Hagnaya <-> Santa Fe Ferry RT (20% off for Student/Senior/PWD)
    const ferryBase = ferryOption === 'island' ? 760 : 784;
    const ferryGroup =
      regularPax * ferryBase + safeDiscounted * (ferryBase * 0.8);

    // 3. Port Terminal Fees RT (~₱40–₱50/pax) + Santa Fe Arrival Eco Fee (₱30/pax)
    const portEcoMin = travelers * (40 + 30);
    const portEcoMax = travelers * (50 + 30);

    // 4. Port <-> Resort Tricycles RT (~₱60–₱100/pax)
    const portTrikeMin = travelers * 60;
    const portTrikeMax = travelers * 100;

    // 5. 2 Nights Accommodation (scales gently by rooms of up to 6 pax)
    const roomUnits = Math.ceil(travelers / 6);
    const stayMin = (tier === 'budget' ? 5000 : 11600) * roomUnits;
    const stayMax = (tier === 'budget' ? 7000 : 16000) * roomUnits;

    // 6. Virgin Island: Boat ₱1,500–₱2,000 (split by group; 1 boat up to 8 pax) + ₱100/pax eco + ₱250–₱350/pax entrance
    const boatsNeeded = Math.ceil(travelers / 8);
    const virginMin = boatsNeeded * 1500 + travelers * (100 + 250);
    const virginMax = boatsNeeded * 2000 + travelers * (100 + 350);

    // 7. Land Tour Transport (2 trikes ₱1,000–₱1,600 per 6 pax) + Entrances (Sandira ₱70 + Omagieca ₱50) + Day 3 market trike (₱300–₱400 per 6 pax)
    const trikeSets = Math.ceil(travelers / 6);
    const useScootersForLand = scooterCount > 0 && replaceTourTrikes;
    const landMin =
      (useScootersForLand ? 0 : trikeSets * 1000 + trikeSets * 300) +
      travelers * (70 + 50);
    const landMax =
      (useScootersForLand ? 0 : trikeSets * 1600 + trikeSets * 400) +
      travelers * (70 + 50);

    // 8. Motorcycle / Scooter Rentals (bikes * days * dailyRate; fuel excluded)
    const scooterTotal =
      Math.max(0, scooterCount) *
      Math.max(1, scooterDays) *
      Math.max(0, scooterRate);

    // 9. Meals (3 days): Budget ₱1,200–₱1,800/pax vs Mid-Range ₱2,200–₱3,200/pax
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
            ? '₱600–₱720/pax RT • Gatewalk ↔ Hagnaya'
            : '₱490/pax RT • Gatewalk ↔ Hagnaya',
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
            ? '₱760 RT (₱380/way) • Hagnaya ↔ Santa Fe'
            : '₱784 RT (₱392/way) • Jan 1 first trip 8:00 AM',
        icon: Ship,
        groupMin: ferryGroup,
        groupMax: ferryGroup,
        perPaxMin: ferryGroup / travelers,
        perPaxMax: ferryGroup / travelers,
        tag: safeDiscounted > 0 ? `${safeDiscounted} w/ 20% off` : 'Ferry',
      },
      {
        id: 'port-fees',
        label: 'Port Terminal Fees RT & Santa Fe Eco Fee',
        sublabel: '~₱40–₱50/pax terminal fees RT + ₱30/pax Santa Fe arrival eco fee',
        icon: Ticket,
        groupMin: portEcoMin,
        groupMax: portEcoMax,
        perPaxMin: 70,
        perPaxMax: 80,
        tag: 'Mandatory fees',
      },
      {
        id: 'port-trikes',
        label: 'Port ↔ Resort Tricycles (Round-Trip)',
        sublabel: '~₱60–₱100/pax total arrival & departure transfers',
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
            ? '2 Nights Accommodation (Budget Group Room)'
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
        label: 'Virgin Island Hopping (Boat + Eco + Entrance)',
        sublabel: `₱1,500–₱2,000 private boat (${boatsNeeded}x) + ₱100/pax eco fee + ₱250–₱350/pax entrance`,
        icon: Waves,
        groupMin: virginMin,
        groupMax: virginMax,
        perPaxMin: virginMin / travelers,
        perPaxMax: virginMax / travelers,
        tag: 'Day 2 AM',
      },
      {
        id: 'land-tour',
        label: useScootersForLand
          ? 'Land Tour Entrances Only (Using Scooters)'
          : 'Land Tour Trikes, Entrances & Market Run',
        sublabel: useScootersForLand
          ? 'Sandira ₱70 + Omagieca ₱50/pax (Day 2 & Day 3 trikes replaced by scooters)'
          : '2 trikes (₱1,000–₱1,600) + Sandira ₱70 & Omagieca ₱50/pax + Day 3 market trike (₱300–₱400)',
        icon: Car,
        groupMin: landMin,
        groupMax: landMax,
        perPaxMin: landMin / travelers,
        perPaxMax: landMax / travelers,
        tag: 'Day 2 PM & Day 3',
      },
      {
        id: 'scooters',
        label: `Motorcycle / Scooter Rentals (${scooterCount} bike${scooterCount === 1 ? '' : 's'} × ${scooterDays} day${scooterDays === 1 ? '' : 's'})`,
        sublabel:
          scooterCount > 0
            ? `${formatPeso(scooterRate)}/day per bike (24-hr cycle; fuel excluded — budget ~₱100–₱150/bike)`
            : 'Set to 0 bikes — increase above if your group plans to rent scooters',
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
            ? 'Meals & Coffee (3 Days • Budget)'
            : 'Meals & Coffee (3 Days • Mid-Range)',
        sublabel:
          tier === 'budget'
            ? '₱1,200–₱1,800/pax (silogs, MJ Square shared seafood, snacks)'
            : '₱2,200–₱3,200/pax (seafood feasts, AYO CAFE specialty coffee, drinks)',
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

    // Individual fare for a regular vs discounted traveler (for exact clarity)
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

    const regularIndividualMin = sharedPerPaxMin + busBaseMin + ferryBase;
    const regularIndividualMax = sharedPerPaxMax + busBaseMax + ferryBase;
    const discountedIndividualMin =
      sharedPerPaxMin + (busBaseMin + ferryBase) * 0.8;
    const discountedIndividualMax =
      sharedPerPaxMax + (busBaseMax + ferryBase) * 0.8;

    const totalDiscountSavingsMin =
      safeDiscounted * (busBaseMin + ferryBase) * 0.2;
    const totalDiscountSavingsMax =
      safeDiscounted * (busBaseMax + ferryBase) * 0.2;

    return {
      items,
      totalGroupMin,
      totalGroupMax,
      avgPerPaxMin: totalGroupMin / travelers,
      avgPerPaxMax: totalGroupMax / travelers,
      regularIndividualMin,
      regularIndividualMax,
      discountedIndividualMin,
      discountedIndividualMax,
      totalDiscountSavingsMin,
      totalDiscountSavingsMax,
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
  ]);

  return (
    <div className="space-y-5">
      {/* ASYMMETRIC BENTO HERO ROW: Dark Live Totals (Left 5) + Interactive Controls (Right 7) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Dark Obsidian Live Totals Bento Tile */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-br from-[#071324] via-[#0b2545] to-[#0e4a6b] p-6 text-white shadow-xl shadow-slate-900/20 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                <Calculator className="h-3 w-3" />
                3D2N Budget Studio
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">
                {travelers} {travelers === 1 ? 'Traveler' : 'Travelers'} •{' '}
                {tier === 'budget' ? 'Budget' : 'Mid-Range'}
              </h2>
            </div>
            {safeDiscounted > 0 && (
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                Saves{' '}
                {formatRange(
                  calculation.totalDiscountSavingsMin,
                  calculation.totalDiscountSavingsMax
                )}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                Estimated Per Person
              </p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums text-white sm:text-4xl">
                {formatRange(
                  calculation.avgPerPaxMin,
                  calculation.avgPerPaxMax
                )}
              </p>
              {safeDiscounted > 0 && regularPax > 0 && (
                <p className="mt-1.5 text-[11px] text-sky-200">
                  Reg:{' '}
                  <strong>
                    {formatRange(
                      calculation.regularIndividualMin,
                      calculation.regularIndividualMax
                    )}
                  </strong>{' '}
                  • Disc:{' '}
                  <strong className="text-cyan-300">
                    {formatRange(
                      calculation.discountedIndividualMin,
                      calculation.discountedIndividualMax
                    )}
                  </strong>
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-cyan-400/25 bg-cyan-400/10 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                Total Group ({travelers} Pax)
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-cyan-200 sm:text-3xl">
                {formatRange(
                  calculation.totalGroupMin,
                  calculation.totalGroupMax
                )}
              </p>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-300">
            Add <strong>₱500–₱1,000/pax</strong> cash buffer for Bantayan Market
            danggit/pusit pasalubong & New Year holiday surge pricing.
          </p>
        </div>

        {/* Right 7-Col Bento Controls Module */}
        <div className="bento-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                Customize Your Trip
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Group Size, Transit & Scooters
              </h3>
            </div>

            {/* Tier Toggle */}
            <div className="inline-flex self-start rounded-2xl bg-slate-950 p-1 sm:self-auto">
              <button
                type="button"
                onClick={() => setTier('budget')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  tier === 'budget'
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Budget Tier
              </button>
              <button
                type="button"
                onClick={() => setTier('midrange')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  tier === 'midrange'
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Mid-Range
              </button>
            </div>
          </div>

          {/* Steppers & Options */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Travelers Counter */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-sky-600" />
                Travelers
              </span>
              <span className="text-[11px] text-slate-400">1–30 pax</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => updateTravelers(travelers - 1)}
                disabled={travelers <= 1}
                aria-label="Decrease travelers"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <div className="flex items-baseline gap-1">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={travelers}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v)) updateTravelers(v);
                  }}
                  aria-label="Custom number of travelers"
                  className="w-12 rounded-lg bg-white/80 py-0.5 text-center font-display text-2xl font-bold text-slate-900 ring-1 ring-slate-200/80 focus:ring-2 focus:ring-sky-500 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <span className="font-sans text-xs font-medium text-slate-500">
                  pax
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateTravelers(travelers + 1)}
                disabled={travelers >= 30}
                aria-label="Increase travelers"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Discounted Passengers Counter */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span className="flex items-center gap-1.5">
                <BadgePercent className="h-4 w-4 text-amber-700" />
                20% Discount Pax
              </span>
              <span className="text-[11px] text-slate-400">
                Student/Sr/PWD
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setDiscountedPax(Math.max(0, safeDiscounted - 1))}
                disabled={safeDiscounted <= 0}
                aria-label="Decrease discounted passengers"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-display text-2xl font-bold text-amber-800">
                {safeDiscounted}{' '}
                <span className="font-sans text-xs font-medium text-slate-500">
                  / {travelers}
                </span>
              </span>
              <button
                type="button"
                onClick={() =>
                  setDiscountedPax((d) => Math.min(travelers, d + 1))
                }
                disabled={safeDiscounted >= travelers}
                aria-label="Increase discounted passengers"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Bus Choice */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Bus className="h-4 w-4 text-sky-700" />
              Ceres Bus Class
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setBusOption('aircon')}
                className={`rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                  busOption === 'aircon'
                    ? 'bg-white text-sky-900 shadow-xs ring-2 ring-sky-600/30'
                    : 'text-slate-500 hover:bg-white/60'
                }`}
              >
                Aircon
                <span className="block text-[10px] font-normal text-slate-500">
                  ₱600–₱720 RT
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBusOption('non-ac')}
                className={`rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                  busOption === 'non-ac'
                    ? 'bg-white text-sky-900 shadow-xs ring-2 ring-sky-600/30'
                    : 'text-slate-500 hover:bg-white/60'
                }`}
              >
                Non-AC
                <span className="block text-[10px] font-normal text-slate-500">
                  ₱490 RT
                </span>
              </button>
            </div>
          </div>

          {/* Ferry Choice */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Ship className="h-4 w-4 text-sky-700" />
              Hagnaya Ferry Line
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setFerryOption('supershuttle')}
                className={`rounded-xl px-2 py-2 text-xs font-semibold transition ${
                  ferryOption === 'supershuttle'
                    ? 'bg-white text-sky-900 shadow-xs ring-2 ring-sky-600/30'
                    : 'text-slate-500 hover:bg-white/60'
                }`}
              >
                Super Shuttle
                <span className="block text-[10px] font-normal text-slate-500">
                  ₱784 RT
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFerryOption('island')}
                className={`rounded-xl px-2 py-2 text-xs font-semibold transition ${
                  ferryOption === 'island'
                    ? 'bg-white text-sky-900 shadow-xs ring-2 ring-sky-600/30'
                    : 'text-slate-500 hover:bg-white/60'
                }`}
              >
                Island Ship.
                <span className="block text-[10px] font-normal text-slate-500">
                  ₱760 RT
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Motorcycle / Scooter Rental Controls Bar */}
        <div className="mt-3.5 rounded-2xl border border-sky-200/70 bg-sky-50/45 p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-600 text-white">
                <Bike className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Motorcycle / Scooter Rentals (Santa Fe & Bantayan Center)
                </p>
                <p className="text-[11px] text-slate-600">
                  {scooterCount} bike{scooterCount === 1 ? '' : 's'} ×{' '}
                  {scooterDays} day{scooterDays === 1 ? '' : 's'} @{' '}
                  {formatPeso(scooterRate)}/day ={' '}
                  <strong>
                    {formatPeso(scooterCount * scooterDays * scooterRate)}
                  </strong>{' '}
                  ({formatPeso((scooterCount * scooterDays * scooterRate) / travelers)}/pax)
                </p>
              </div>
            </div>

            {scooterCount > 0 && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 ring-1 ring-sky-200/80">
                <input
                  type="checkbox"
                  checked={replaceTourTrikes}
                  onChange={(e) => setReplaceTourTrikes(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-sky-600"
                />
                Skip Day 2–3 tour trikes (riding scooters)
              </label>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Number of Bikes */}
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Motorcycles</span>
                <span>Default: 3 bikes</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScooterCount((n) => Math.max(0, n - 1))}
                  disabled={scooterCount <= 0}
                  aria-label="Decrease motorcycles"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="font-display text-xl font-bold text-slate-900">
                  {scooterCount}{' '}
                  <span className="font-sans text-xs font-medium text-slate-500">
                    bike{scooterCount === 1 ? '' : 's'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setScooterCount((n) => Math.min(10, n + 1))}
                  disabled={scooterCount >= 10}
                  aria-label="Increase motorcycles"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Rental Days */}
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Rental Days</span>
                <span>Default: 2 days</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScooterDays((d) => Math.max(1, d - 1))}
                  disabled={scooterDays <= 1}
                  aria-label="Decrease rental days"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="font-display text-xl font-bold text-slate-900">
                  {scooterDays}{' '}
                  <span className="font-sans text-xs font-medium text-slate-500">
                    day{scooterDays === 1 ? '' : 's'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setScooterDays((d) => Math.min(5, d + 1))}
                  disabled={scooterDays >= 5}
                  aria-label="Increase rental days"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Daily Rate */}
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Daily Rate (₱/day)</span>
                <span>Default: ₱350</span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-500">₱</span>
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
                  className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-sm font-bold text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
                />
                <div className="flex flex-1 flex-wrap justify-end gap-1">
                  {[300, 350, 400, 700].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setScooterRate(preset)}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition ${
                        scooterRate === preset
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      ₱{preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Itemized Bento Breakdown Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Itemized Cost Breakdown
          </h3>
          <span className="text-xs font-semibold text-slate-500">
            Philippine Pesos (₱) • {travelers} pax
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {calculation.items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="bento-card flex flex-col justify-between gap-3 rounded-2xl p-4 transition hover:border-sky-300"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {item.tag}
                    </span>
                    <p className="mt-1 text-sm font-bold leading-snug text-slate-900">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                      {item.sublabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-end justify-between border-t border-slate-100 pt-2.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Per Person
                    </p>
                    <p className="text-sm font-bold tabular-nums text-slate-700">
                      {formatRange(item.perPaxMin, item.perPaxMax)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-sky-600">
                      Group ({travelers})
                    </p>
                    <p className="font-display text-base font-bold tabular-nums text-slate-900">
                      {formatRange(item.groupMin, item.groupMax)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
