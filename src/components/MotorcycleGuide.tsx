import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bike, Car, Check, Phone, RotateCcw } from 'lucide-react';
import { TricycleFareGuide } from './TricycleFareGuide';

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
      'Squeeze both levers firmly and confirm the brake light illuminates before rolling out.',
  },
  {
    id: 'tires-mirrors-fuel',
    label: 'Check tire tread/pressure, side mirrors, and fuel gauge level',
    detail:
      'Snap a quick photo of the fuel gauge—fuel is excluded and bikes must return at the same level.',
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

const RENTAL_STEPS = [
  {
    num: '01',
    title: 'Where to Rent',
    body: 'Rent directly at your resort front desk, along the road outside Santa Fe Port, or near Santa Fe town center and MJ Square. Resort rentals are easiest if you want scooters ready outside your room on Day 2 morning.',
  },
  {
    num: '02',
    title: 'Rates & 24-Hour Terms',
    body: 'Standard 125cc scooters (Mio, Click, Beat) run ₱300–₱400/day (typical range ₱250–₱500) per 24-hour cycle. Larger or stylish models (NMAX, Fazzio) run ₱650–₱750/day. Fuel is excluded—return the tank at the same gauge level as pickup.',
  },
  {
    num: '03',
    title: 'License & ID Requirements',
    body: 'Bring a valid Philippine driver’s license with motorcycle restriction (LTO Code A / A1), plus a secondary valid ID or small refundable deposit. Tip: leave a secondary ID with the shop instead of your driver’s license so you always carry your physical license on the road.',
  },
  {
    num: '04',
    title: 'Refueling on the Island',
    body: 'Full-service gas stations operate in Santa Fe, Bantayan town center, and Madridejos (₱100–₱200 covers the full Santa Fe–Bantayan–Madridejos island loop on a 125cc; the flat scenic ride up to Kota Park takes ~35–45 min). Roadside bote-bote stalls are also available.',
  },
];

const ROAD_LAWS = [
  {
    law: 'Helmet Law (RA 10054)',
    penalty: '₱1,500 – ₱10,000',
    severity: 'high' as const,
    detail:
      'Standard helmet with PS/ICC sticker required for BOTH rider and back-rider (enforcement tightened in 2026). Repeat offenses risk license confiscation. Always request 2 proper helmets from the shop.',
  },
  {
    law: 'Valid License (LTO Code A / A1)',
    penalty: '₱3,000 + Impound',
    severity: 'high' as const,
    detail:
      'Riding without a valid license or motorcycle restriction carries a ₱3,000 fine and possible vehicle impoundment. Keep physical license on hand and OR/CR copy under the seat.',
  },
  {
    law: 'Child Passenger Law (RA 10666)',
    penalty: '₱3,000 Fine',
    severity: 'medium' as const,
    detail:
      'Applies if a child passenger cannot reach the foot pegs, wrap both arms around the rider’s waist, and wear a standard protective helmet. Hire tricycles or a multicab if traveling with young kids.',
  },
  {
    law: 'Island Riding Hazards',
    penalty: 'Ride Defensive',
    severity: 'info' as const,
    detail:
      'Watch for loose sand on beach tracks (especially approaching Sandira Beach—avoid locking the front brake), stray dogs, and narrow barangay streets. Never ride under the influence.',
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

interface MotorcycleGuideProps {
  travelers: number;
}

export const MotorcycleGuide: React.FC<MotorcycleGuideProps> = ({
  travelers,
}) => {
  const [rideTab, setRideTab] = useState<'tricycle' | 'scooters'>('tricycle');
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
    <div className="space-y-8">
      {/* Editorial Masthead */}
      <header className="border-b border-black/12 pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#000000]">
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-[#000000]" />
                <span className="h-2 w-2 rounded-full bg-[#ECD06F]" />
                <span className="h-2 w-2 rounded-full bg-[#FF9398]" />
              </span>
              Island &amp; Mainland Transport · Santa Fe, Bantayan &amp; Hagnaya
            </p>
            <h1 className="font-editorial mt-1 text-4xl leading-none text-[#000000] sm:text-5xl">
              {rideTab === 'tricycle'
                ? 'Tricycle & Van Fares'
                : 'Scooter Rentals & Road Rules'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#4A4A4A]">
              {rideTab === 'tricycle'
                ? 'Whole Bantayan Island tricycle fare matrix (Santa Fe, Bantayan & Madridejos) with interactive road routes, plus Hagnaya Port → Cebu City van & V-Hire rates.'
                : 'First-timer’s step-by-step guide to renting 125cc scooters across Bantayan Island (Santa Fe, Bantayan & Madridejos), local traffic enforcement, and your pre-ride inspection sheet.'}
            </p>
          </div>

          {/* Clean 2-Mode Transport Switcher */}
          <div className="inline-flex self-start rounded-xl bg-[#000000] p-1 text-xs font-semibold sm:self-auto">
            <button
              type="button"
              onClick={() => setRideTab('tricycle')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                rideTab === 'tricycle'
                  ? 'bg-[#ECD06F] text-[#000000]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Car className="h-3.5 w-3.5" />
              Tricycles &amp; Vans
            </button>
            <button
              type="button"
              onClick={() => setRideTab('scooters')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                rideTab === 'scooters'
                  ? 'bg-[#FF9398] text-[#000000]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Bike className="h-3.5 w-3.5" />
              Scooters &amp; Rules
            </button>
          </div>
        </div>

        {/* Key Spec Strip (4 horizontal metrics separated by hairlines) */}
        {rideTab === 'scooters' && (
          <dl className="mt-6 grid grid-cols-2 divide-y divide-black/10 border-t border-black/10 pt-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="pb-3 sm:pb-0 sm:pr-4">
              <dt className="text-[11px] text-[#76736C]">125cc Scooter</dt>
              <dd className="font-mono-num mt-0.5 text-base font-semibold text-[#000000]">
                ₱300–₱400 / 24h
              </dd>
            </div>
            <div className="pb-3 sm:px-4 sm:pb-0">
              <dt className="text-[11px] text-[#76736C]">NMAX / Fazzio</dt>
              <dd className="font-mono-num mt-0.5 text-base font-semibold text-[#000000]">
                ₱650–₱750 / 24h
              </dd>
            </div>
            <div className="pt-3 sm:px-4 sm:pt-0">
              <dt className="text-[11px] text-[#76736C]">License Required</dt>
              <dd className="font-mono-num mt-0.5 inline-block rounded bg-[#FF9398]/35 px-1.5 text-base font-semibold text-[#000000]">
                LTO Code A / A1
              </dd>
            </div>
            <div className="pt-3 sm:pl-4 sm:pt-0">
              <dt className="text-[11px] text-[#76736C]">Mandatory Gear</dt>
              <dd className="font-mono-num mt-0.5 inline-block rounded bg-[#ECD06F]/60 px-1.5 text-base font-semibold text-[#000000]">
                2× PS/ICC Helmets
              </dd>
            </div>
          </dl>
        )}
      </header>

      {rideTab === 'tricycle' ? (
        <TricycleFareGuide travelers={travelers} />
      ) : (
        /* Main 2-Column Editorial Manual */
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Rental Breakdown + Enforcement Table */}
        <div className="space-y-8 lg:col-span-7">
          {/* 4-Step Editorial Guide */}
          <section className="editorial-sheet rounded-2xl p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
              How to Rent — Step by Step
            </h2>

            <div className="mt-4 divide-y divide-black/8">
              {RENTAL_STEPS.map((step) => (
                <div key={step.num} className="flex gap-4 py-4 first:pt-1 last:pb-0">
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#000000] text-[10px] font-semibold text-[#ECD06F]">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#111315]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#3E434B]">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Traffic Enforcement & Road Rules */}
          <section className="editorial-sheet rounded-2xl p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
              Traffic Enforcement &amp; Penalties
            </h2>

            {/* Clean High-Signal Pharrell Coral Callout */}
            <div className="mt-4 flex items-start gap-3 border-l-[3px] border-[#FF9398] bg-[#FF9398]/18 py-3 pl-4 pr-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C81E37]" />
              <p className="text-xs leading-relaxed text-[#000000]">
                <strong>There is NO CITOM on Bantayan Island</strong> (CITOM
                operates in Cebu City only). <strong>However,</strong> local{' '}
                <strong>PNP</strong>, municipal traffic enforcers,{' '}
                <strong>LTO</strong>, and <strong>PNP-HPG</strong> actively run
                checkpoints and enforce national Philippine traffic laws across
                Santa Fe, Bantayan Town, and Madridejos.
              </p>
            </div>

            {/* Law & Penalty Reference Rows */}
            <div className="mt-5 divide-y divide-black/8">
              {ROAD_LAWS.map((rule) => (
                <div key={rule.law} className="py-4 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#111315]">
                      {rule.law}
                    </h3>
                    <span
                      className={`font-mono-num rounded px-1.5 py-0.5 text-xs font-semibold ${
                        rule.severity === 'high'
                          ? 'bg-[#FF9398]/35 text-[#000000]'
                          : rule.severity === 'medium'
                          ? 'bg-[#ECD06F]/55 text-[#000000]'
                          : 'bg-[#000000] text-[#ECD06F]'
                      }`}
                    >
                      {rule.penalty}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C616A]">
                    {rule.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols, sticky): Pre-Ride Checklist + Rental Shop Memo */}
        <div className="space-y-6 lg:sticky lg:top-22 lg:col-span-5">
          {/* Interactive Pre-Ride Inspection */}
          <section className="editorial-sheet frosted-rim-top rounded-2xl p-6">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
                  Pre-Ride Inspection
                </h2>
                <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                  Saved locally · check before riding off
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs font-semibold text-[#111315]">
                  {completedCount}/{INSPECTION_ITEMS.length}
                </span>
                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setChecked({})}
                    className="inline-flex items-center gap-1 text-[11px] text-[#5C616A] hover:text-[#111315]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Animated Pharrell shimmer progress bar */}
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/8">
              <div
                className="pharrell-shimmer-bar h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(completedCount / INSPECTION_ITEMS.length) * 100}%`,
                }}
              />
            </div>

            <div className="mt-4 divide-y divide-black/7">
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
                    className="flex cursor-pointer items-start gap-3 py-3 first:pt-1 last:pb-0"
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                        isDone
                          ? 'border-[#157F53] bg-[#157F53] text-white'
                          : 'border-black/25 bg-white'
                      }`}
                    >
                      {isDone && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-medium leading-snug ${
                          isDone
                            ? 'text-[#8A8F98] line-through'
                            : 'text-[#111315]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#5C616A]">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Rental Shop Memo */}
          <section className="editorial-sheet rounded-2xl p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
              Rental Shop Memo
            </h2>
            <p className="mt-1 text-xs text-[#5C616A]">
              Save your shop number &amp; 24-hour return time on this device.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#5C616A]">
                  Shop / Resort Name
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
                  className="mt-1 w-full rounded-lg border border-black/12 bg-[#FAF9F6] px-3 py-2 text-xs text-[#111315] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#5C616A]">
                  Shop Phone / Contact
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
                  className="font-mono-num mt-1 w-full rounded-lg border border-black/12 bg-[#FAF9F6] px-3 py-2 text-xs text-[#111315] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#5C616A]">
                    Return Time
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
                    placeholder="Sun Jan 3, 11:00 AM"
                    className="mt-1 w-full rounded-lg border border-black/12 bg-[#FAF9F6] px-3 py-2 text-xs text-[#111315] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#5C616A]">
                    Plates / Fuel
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
                    placeholder="3× Click · 3/4 tank"
                    className="mt-1 w-full rounded-lg border border-black/12 bg-[#FAF9F6] px-3 py-2 text-xs text-[#111315] focus:border-[#0D6E82] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {rentalNote.shopPhone.replace(/[^+\d]/g, '').length >= 7 && (
                <a
                  href={`tel:${rentalNote.shopPhone.replace(/[^+\d]/g, '')}`}
                  className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#252A30]"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call Rental Shop ({rentalNote.shopPhone})
                </a>
              )}
            </div>
          </section>
        </div>
      </div>
      )}
    </div>
  );
};
