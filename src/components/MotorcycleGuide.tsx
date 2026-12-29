import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bike,
  Check,
  ClipboardCheck,
  Clock,
  CreditCard,
  Fuel,
  HardHat,
  Info,
  MapPin,
  Phone,
  RotateCcw,
  ShieldAlert,
  Users,
} from 'lucide-react';

interface InspectionItem {
  id: string;
  label: string;
  detail: string;
}

const INSPECTION_ITEMS: InspectionItem[] = [
  {
    id: 'video-360',
    label: 'Take a 360° video & photos of existing scratches before leaving',
    detail:
      'Capture fairings, fenders, exhaust guard, mirrors, and odometer so you are protected on return.',
  },
  {
    id: 'lights-brakes',
    label:
      'Test front/rear brakes, horn, headlight, tail/brake light, and turn signals',
    detail:
      'Squeeze both levers firmly and confirm brake light illuminates before rolling out.',
  },
  {
    id: 'tires-mirrors-fuel',
    label: 'Check tire tread/pressure, side mirrors, and fuel gauge level',
    detail:
      'Snap a quick photo of the fuel gauge—fuel is excluded and bikes must be returned at the same level.',
  },
  {
    id: 'helmets-orcr',
    label:
      'Confirm 2 helmets with PS/ICC stickers + copy of OR/CR in the compartment',
    detail:
      'Both rider and back-rider must wear PS/ICC-marked standard helmets; keep OR/CR copy under the seat.',
  },
  {
    id: 'shop-contact',
    label: "Save the rental shop's phone number and exact 24-hour return time",
    detail:
      'Clarify grace period, overtime fee, and emergency contact in case of a flat tire.',
  },
];

const INSPECTION_STORAGE_KEY = 'bantayan2027_scooter_inspection';
const RENTAL_NOTES_STORAGE_KEY = 'bantayan2027_scooter_rental_notes';

interface RentalNote {
  shopName: string;
  shopPhone: string;
  returnTime: string;
  plateNumber: string;
}

export const MotorcycleGuide: React.FC = () => {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(INSPECTION_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [rentalNote, setRentalNote] = useState<RentalNote>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(RENTAL_NOTES_STORAGE_KEY) || 'null'
      );
      return (
        saved || {
          shopName: '',
          shopPhone: '',
          returnTime: '',
          plateNumber: '',
        }
      );
    } catch {
      return { shopName: '', shopPhone: '', returnTime: '', plateNumber: '' };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(INSPECTION_STORAGE_KEY, JSON.stringify(checked));
    } catch {}
  }, [checked]);

  useEffect(() => {
    try {
      localStorage.setItem(
        RENTAL_NOTES_STORAGE_KEY,
        JSON.stringify(rentalNote)
      );
    } catch {}
  }, [rentalNote]);

  const completedCount = INSPECTION_ITEMS.filter(
    (item) => checked[item.id]
  ).length;

  const toggleItem = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      {/* BENTO HERO HEADER: Dark Rider Essentials Spotlight + Quick Rates */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-3xl bg-gradient-to-br from-[#071324] via-[#0b2545] to-[#0f3d5e] p-6 text-white shadow-xl shadow-slate-900/15 lg:col-span-8">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            <Bike className="h-3.5 w-3.5" />
            Santa Fe & Bantayan Center Riding Guide
          </div>
          <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
            First-Timer’s Motorcycle Rental & Road Rules
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            Scooters are the fastest way to hop between Santa Fe beaches, The
            Ruins, Sandira, Omagieca Mangrove, and Bantayan Center. Check the
            enforcement rules & pre-ride inspection below before rolling out.
          </p>
        </div>

        <div className="bento-card flex flex-col justify-between gap-3 rounded-3xl p-5 lg:col-span-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
            Quick Scooter Snapshot
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/80">
              <p className="text-[10px] font-semibold text-slate-500">125cc Rate</p>
              <p className="mt-0.5 font-display text-lg font-bold text-slate-900">
                ₱300–400
              </p>
              <p className="text-[10px] text-slate-400">per 24 hrs</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/80">
              <p className="text-[10px] font-semibold text-slate-500">License</p>
              <p className="mt-0.5 font-display text-lg font-bold text-sky-700">
                Code A/A1
              </p>
              <p className="text-[10px] text-slate-400">2x ICC helmets</p>
            </div>
          </div>
          <p className="text-[11px] font-medium text-slate-500">
            NMAX / Fazzio: <strong className="text-slate-800">₱650–₱750/day</strong> • Fuel excluded.
          </p>
        </div>
      </div>

      {/* SECTION 1: First-Timer's Step-by-Step Motorcycle Rental Guide */}
      <section className="bento-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-xl font-bold text-slate-900">
            4-Step Rental Breakdown
          </h3>
          <span className="text-xs font-semibold text-sky-700">
            Leave a secondary ID — always carry your driver’s license
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {/* Step 1: Where to Rent */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-xs font-bold text-white">
                1
              </span>
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-sky-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Where to Rent
                </h3>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
              Rent directly at your <strong>resort front desk</strong>, along
              the road outside <strong>Santa Fe Port</strong>, or along{' '}
              <strong>Santa Fe town center / MJ Square</strong>. Resort rentals
              are convenient if you want bikes delivered right to your room on
              Day 2 morning.
            </p>
          </div>

          {/* Step 2: Rates & Terms */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-xs font-bold text-white">
                2
              </span>
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-sky-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Rates & 24-Hour Terms
                </h3>
              </div>
            </div>
            <ul className="mt-2.5 space-y-1 text-xs leading-relaxed text-slate-600">
              <li>
                • <strong>Standard 125cc scooters</strong> (Mio, Click, Beat):{' '}
                <strong className="text-slate-900">₱300–₱400/day</strong>{' '}
                (typical range ₱250–₱500) per 24-hour cycle.
              </li>
              <li>
                • <strong>Larger / stylish models</strong> (NMAX, Fazzio):{' '}
                <strong className="text-slate-900">₱650–₱750/day</strong>.
              </li>
              <li>
                • <strong>Fuel is excluded</strong> — return the scooter with
                the same fuel gauge level as pickup.
              </li>
            </ul>
          </div>

          {/* Step 3: Requirements */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-xs font-bold text-white">
                3
              </span>
              <div className="flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-sky-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  License & ID Requirements
                </h3>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
              You need a valid Philippine driver’s license with motorcycle
              restriction (<strong>LTO Code A / A1</strong>), plus a secondary
              valid ID or small refundable cash deposit.
            </p>
            <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-sky-50/80 px-3 py-2 text-[11px] font-medium text-sky-950 ring-1 ring-sky-200/70">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-700" />
              <span>
                <strong>Pro Tip:</strong> Leave a <strong>secondary ID</strong>{' '}
                with the rental shop instead of your driver’s license so you
                always carry your actual license on the road.
              </span>
            </div>
          </div>

          {/* Step 4: Refueling */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-xs font-bold text-white">
                4
              </span>
              <div className="flex items-center gap-1.5">
                <Fuel className="h-4 w-4 text-sky-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Refueling on the Island
                </h3>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
              Full-service <strong>gas stations</strong> operate in{' '}
              <strong>Santa Fe</strong> and{' '}
              <strong>Bantayan town center</strong> (typically ₱100–₱150 fills a
              125cc scooter for your entire Day 2–3 loop). Roadside{' '}
              <em>bote-bote</em> (bottled fuel) stalls are also scattered along
              barangay roads for emergencies.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: Traffic Enforcement & Road Rules (CITOM vs HPG/PNP/LTO) */}
      <section className="bento-card rounded-3xl border-rose-200/80 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
              Traffic Enforcement & Road Rules
            </p>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              CITOM vs. PNP / LTO / HPG on Bantayan Island
            </h2>
          </div>
        </div>

        {/* Prominent CITOM Clarification Callout */}
        <div className="mt-4 rounded-2xl border border-amber-300/90 bg-gradient-to-r from-amber-50 to-orange-50/70 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="text-xs leading-relaxed text-slate-800 sm:text-sm">
              <strong className="text-amber-950">
                There is NO CITOM on Bantayan Island
              </strong>{' '}
              (CITOM operates in Cebu City only).{' '}
              <strong className="text-rose-900 underline decoration-rose-400 underline-offset-2">
                HOWEVER,
              </strong>{' '}
              local <strong>PNP</strong>, municipal traffic enforcers,{' '}
              <strong>LTO</strong>, and <strong>PNP-HPG</strong> actively
              conduct checkpoints and enforce national Philippine traffic laws
              across Santa Fe and Bantayan Town.
            </div>
          </div>
        </div>

        {/* 4 Warning Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {/* Helmet Law */}
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/45 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardHat className="h-4 w-4 text-rose-700" />
                <h3 className="text-sm font-bold text-rose-950">
                  Helmet Law (RA 10054)
                </h3>
              </div>
              <span className="shrink-0 rounded-full bg-rose-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                ₱1,500 – ₱10,000
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              A standard motorcycle helmet with a{' '}
              <strong>PS / ICC sticker</strong> is mandatory for{' '}
              <strong>BOTH rider and back-rider</strong> (enforcement tightened
              in 2026). Fines start at <strong>₱1,500</strong> (1st offense) up
              to <strong>₱10,000 + license confiscation</strong>. Always request{' '}
              <strong>2 proper helmets</strong> from the rental shop.
            </p>
          </div>

          {/* Valid License */}
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/45 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-rose-700" />
                <h3 className="text-sm font-bold text-rose-950">
                  Valid License (LTO Code A / A1)
                </h3>
              </div>
              <span className="shrink-0 rounded-full bg-rose-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                ₱3,000 + Impound
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Riding without a valid driver’s license or without the required
              motorcycle restriction (<strong>Code A / A1</strong>) carries a{' '}
              <strong>₱3,000 fine</strong> and possible vehicle impoundment.
              Keep your physical license with you and verify OR/CR papers are in
              the scooter compartment.
            </p>
          </div>

          {/* Child Passenger Law */}
          <div className="rounded-2xl border border-amber-200/90 bg-amber-50/55 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-amber-800" />
                <h3 className="text-sm font-bold text-amber-950">
                  Child Passenger Law (RA 10666)
                </h3>
              </div>
              <span className="shrink-0 rounded-full bg-amber-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                ₱3,000 Fine
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Carries a <strong>₱3,000 fine</strong> (1st offense) if a child
              passenger cannot comfortably reach the foot pegs, wrap both arms
              around the rider’s waist, and wear a standard protective helmet.
              Use tricycles or a multicab if traveling with young kids.
            </p>
          </div>

          {/* Island Riding Safety */}
          <div className="rounded-2xl border border-sky-200/80 bg-sky-50/45 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bike className="h-4 w-4 text-sky-800" />
                <h3 className="text-sm font-bold text-sky-950">
                  Island Riding Safety
                </h3>
              </div>
              <span className="shrink-0 rounded-full bg-sky-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                Stay Alert
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Watch out for <strong>loose sand on beach access roads</strong>{' '}
              (especially the dirt track into Sandira Beach—brake gently and
              avoid front-brake lockup), <strong>stray dogs</strong>, and{' '}
              <strong>narrow barangay streets</strong>. Never ride under the
              influence of alcohol.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: Interactive Pre-Ride Scooter Inspection Checklist */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="bento-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-700">
                <ClipboardCheck className="h-3.5 w-3.5" />
                Saved in Browser • Check Before Riding Off
              </p>
              <h3 className="mt-0.5 font-display text-xl font-semibold text-slate-900">
                Interactive Pre-Ride Scooter Inspection Checklist
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
                {completedCount} / {INSPECTION_ITEMS.length} Ready
              </span>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setChecked({})}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{
                width: `${(completedCount / INSPECTION_ITEMS.length) * 100}%`,
              }}
            />
          </div>

          <div className="mt-4 space-y-2.5">
            {INSPECTION_ITEMS.map((item) => {
              const isDone = Boolean(checked[item.id]);
              return (
                <div
                  key={item.id}
                  role="checkbox"
                  aria-checked={isDone}
                  tabIndex={0}
                  onClick={() => toggleItem(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleItem(item.id);
                    }
                  }}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition ${
                    isDone
                      ? 'border-emerald-200 bg-emerald-50/55'
                      : 'border-slate-200/80 bg-slate-50/80 hover:border-sky-300 hover:bg-white'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      isDone
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-semibold sm:text-sm ${
                        isDone
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Companion Quick-Log Card: Rental Shop Contact & Return Time */}
        <div className="bento-card rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Phone className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Handy On-Trip Memo
              </p>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Rental Shop & Return Details
              </h3>
            </div>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Log your shop’s phone number and exact 24-hour return time here so
            you can pull it up quickly (saved locally on your device).
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Rental Shop / Resort Name
              </label>
              <input
                type="text"
                value={rentalNote.shopName}
                onChange={(e) =>
                  setRentalNote((prev) => ({
                    ...prev,
                    shopName: e.target.value,
                  }))
                }
                placeholder="e.g., Santa Fe Scooter Rentals near MJ Square"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-sky-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Shop Phone / Emergency Contact
              </label>
              <input
                type="tel"
                value={rentalNote.shopPhone}
                onChange={(e) =>
                  setRentalNote((prev) => ({
                    ...prev,
                    shopPhone: e.target.value,
                  }))
                }
                placeholder="e.g., 0917-xxx-xxxx"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-sky-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Exact Return Time
                </label>
                <input
                  type="text"
                  value={rentalNote.returnTime}
                  onChange={(e) =>
                    setRentalNote((prev) => ({
                      ...prev,
                      returnTime: e.target.value,
                    }))
                  }
                  placeholder="e.g., Sun Jan 3, 11:00 AM"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-sky-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Scooter Plate(s) / Fuel
                </label>
                <input
                  type="text"
                  value={rentalNote.plateNumber}
                  onChange={(e) =>
                    setRentalNote((prev) => ({
                      ...prev,
                      plateNumber: e.target.value,
                    }))
                  }
                  placeholder="e.g., 3x Click • 3/4 tank"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-sky-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {rentalNote.shopPhone.replace(/[^+\d]/g, '').length >= 7 && (
              <a
                href={`tel:${rentalNote.shopPhone.replace(/[^+\d]/g, '')}`}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:from-sky-700 hover:to-cyan-700"
              >
                <Phone className="h-3.5 w-3.5" />
                Call Rental Shop ({rentalNote.shopPhone})
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
