import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Briefcase,
  Car,
  Clock,
  Info,
  MapPin,
  Route,
  Users,
} from 'lucide-react';
import {
  HAGNAYA_TO_CEBU_VAN_OPTIONS,
  TRICYCLE_CATEGORIES,
  TRICYCLE_ETIQUETTE_TIPS,
  TRICYCLE_ROUTES,
  TricycleRoute,
  TricycleRouteCategory,
} from '../data/tricycle';
import { Place } from '../types';
import { LeafletMap, MapStopMarker, RouteLineSpec } from './LeafletMap';

interface TricycleFareGuideProps {
  travelers: number;
}

function fmtPeso(n: number): string {
  return `₱${Math.round(n).toLocaleString('en-PH')}`;
}

function fmtRange(min: number, max: number): string {
  return Math.round(min) === Math.round(max)
    ? fmtPeso(min)
    : `${fmtPeso(min)}–${fmtPeso(max)}`;
}

function waypointToPlace(
  wp: TricycleRoute['waypoints'][number],
  idx: number
): Place {
  return {
    id: wp.id,
    slug: 'tricycle-stop',
    name: wp.name,
    area:
      wp.lat > 11.24
        ? 'Madridejos'
        : wp.lng < 123.74
        ? 'Bantayan Center'
        : 'Santa Fe',
    category: idx === 0 ? 'Beaches' : 'Markets',
    lat: wp.lat,
    lng: wp.lng,
    fee: '',
    feeShort: `Stop ${idx + 1}`,
    hours: '',
    tagline: wp.name,
    description: '',
    tips: [],
    refFromKota: {
      distanceKm: 0,
      label: '',
      mode: 'trike',
      durationText: '',
    },
    photos: [],
  };
}

export const TricycleFareGuide: React.FC<TricycleFareGuideProps> = ({
  travelers,
}) => {
  const [category, setCategory] = useState<'All' | TricycleRouteCategory>('All');
  const [selectedRouteId, setSelectedRouteId] = useState<string>(
    TRICYCLE_ROUTES[0].id
  );
  const [withLuggage, setWithLuggage] = useState<boolean>(false);
  const [pricingMode, setPricingMode] = useState<'private' | 'waitReturn'>(
    'private'
  );
  const [fitTrigger, setFitTrigger] = useState<string>('trike-init');

  const filteredRoutes = useMemo(() => {
    if (category === 'All') return TRICYCLE_ROUTES;
    return TRICYCLE_ROUTES.filter((r) => r.category === category);
  }, [category]);

  const selectedRoute =
    filteredRoutes.find((r) => r.id === selectedRouteId) ??
    filteredRoutes[0] ??
    TRICYCLE_ROUTES[0];

  const paxPerTrike = withLuggage ? 3 : 4;
  const trikesNeeded = Math.max(1, Math.ceil(travelers / paxPerTrike));

  const mapMarkers: MapStopMarker[] = useMemo(() => {
    return selectedRoute.waypoints.map((wp, idx) => ({
      place: waypointToPlace(wp, idx),
      badgeText: String(idx + 1),
      subtitle:
        idx === 0
          ? 'Start'
          : idx === selectedRoute.waypoints.length - 1
          ? 'Destination'
          : `Stop ${idx + 1}`,
    }));
  }, [selectedRoute]);

  const mapRoutes: RouteLineSpec[] = useMemo(() => {
    const lines: RouteLineSpec[] = [];
    const wps = selectedRoute.waypoints;
    for (let i = 0; i < wps.length - 1; i++) {
      lines.push({
        points: [
          [wps[i].lat, wps[i].lng],
          [wps[i + 1].lat, wps[i + 1].lng],
        ],
        dashed: false,
        color: '#000000',
        label:
          wps.length === 2
            ? `${selectedRoute.distanceLabel} · ${selectedRoute.durationLabel}`
            : undefined,
      });
    }
    return lines;
  }, [selectedRoute]);

  const getActiveTrikeFare = (route: TricycleRoute) => {
    if (pricingMode === 'waitReturn' && route.waitAndReturnTrike) {
      return {
        range: route.waitAndReturnTrike,
        label: 'Wait & Return / trike',
      };
    }
    return {
      range: route.privateTrike,
      label:
        route.category === 'Loop Charters'
          ? 'Charter / trike'
          : 'Private (pakyaw) / trike',
    };
  };

  const selectedFare = getActiveTrikeFare(selectedRoute);
  const selectedGroupMin = selectedFare.range.min * trikesNeeded;
  const selectedGroupMax = selectedFare.range.max * trikesNeeded;

  return (
    <div className="space-y-6">
      {/* Group Trike Calculator Controls Bar */}
      <section className="editorial-sheet frosted-rim-top flex flex-col gap-4 rounded-2xl p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4A4A4A]">
            Live Group Estimate · Whole Bantayan Island (Santa Fe · Bantayan ·
            Madridejos)
          </p>
          <p className="mt-1 text-sm font-semibold text-[#000000]">
            {travelers} {travelers === 1 ? 'traveler' : 'travelers'} →{' '}
            <span className="font-mono-num rounded bg-[#ECD06F]/65 px-2 py-0.5 text-[#000000]">
              {trikesNeeded} {trikesNeeded === 1 ? 'tricycle' : 'tricycles'}
            </span>{' '}
            <span className="font-normal text-[#5C616A]">
              ({paxPerTrike} pax/trike{withLuggage ? ' w/ bags' : ' light'})
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Luggage Capacity Toggle */}
          <div className="inline-flex rounded-lg bg-black/6 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setWithLuggage(false)}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition ${
                !withLuggage
                  ? 'bg-[#000000] font-semibold text-[#ECD06F]'
                  : 'text-[#4A4A4A] hover:text-[#000000]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Light (4/trike)
            </button>
            <button
              type="button"
              onClick={() => setWithLuggage(true)}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition ${
                withLuggage
                  ? 'bg-[#000000] font-semibold text-[#ECD06F]'
                  : 'text-[#4A4A4A] hover:text-[#000000]'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              With Bags (3/trike)
            </button>
          </div>

          {/* One-Way vs Wait & Return Toggle */}
          <div className="inline-flex rounded-lg bg-black/6 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setPricingMode('private')}
              className={`rounded-md px-2.5 py-1.5 transition ${
                pricingMode === 'private'
                  ? 'bg-[#000000] font-semibold text-[#ECD06F]'
                  : 'text-[#4A4A4A] hover:text-[#000000]'
              }`}
            >
              One-Way / Charter
            </button>
            <button
              type="button"
              onClick={() => setPricingMode('waitReturn')}
              className={`rounded-md px-2.5 py-1.5 transition ${
                pricingMode === 'waitReturn'
                  ? 'bg-[#FF9398] font-semibold text-[#000000]'
                  : 'text-[#4A4A4A] hover:text-[#000000]'
              }`}
            >
              Wait &amp; Return
            </button>
          </div>
        </div>
      </section>

      {/* Main Split Studio: Left Route Matrix (7 cols) + Right Live Road Map & Breakdown (5 cols) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT: Filterable Route List */}
        <div className="space-y-4 lg:col-span-7">
          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {TRICYCLE_CATEGORIES.map((cat) => {
              const active = category === cat;
              const count =
                cat === 'All'
                  ? TRICYCLE_ROUTES.length
                  : TRICYCLE_ROUTES.filter((r) => r.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    const nextList =
                      cat === 'All'
                        ? TRICYCLE_ROUTES
                        : TRICYCLE_ROUTES.filter((r) => r.category === cat);
                    if (
                      nextList.length > 0 &&
                      !nextList.some((r) => r.id === selectedRouteId)
                    ) {
                      setSelectedRouteId(nextList[0].id);
                      setFitTrigger(`cat-${nextList[0].id}-${Date.now()}`);
                    }
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#000000] text-[#ECD06F]'
                      : 'bg-white/75 text-[#4A4A4A] ring-1 ring-black/10 hover:bg-[#ECD06F]/35 hover:text-[#000000]'
                  }`}
                >
                  {cat}{' '}
                  <span
                    className={`font-mono-num ml-0.5 text-[10.5px] ${
                      active ? 'text-white/65' : 'text-[#8A8F98]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Route Cards */}
          <div className="editorial-sheet divide-y divide-black/8 overflow-hidden rounded-2xl">
            {filteredRoutes.map((route) => {
              const isSelected = route.id === selectedRoute.id;
              const activeFare = getActiveTrikeFare(route);
              const groupMin = activeFare.range.min * trikesNeeded;
              const groupMax = activeFare.range.max * trikesNeeded;
              const perPaxMin = groupMin / travelers;
              const perPaxMax = groupMax / travelers;

              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => {
                    setSelectedRouteId(route.id);
                    setFitTrigger(`trike-${route.id}-${Date.now()}`);
                  }}
                  className={`relative flex w-full flex-col gap-2.5 p-4 text-left transition sm:flex-row sm:items-center sm:justify-between ${
                    isSelected
                      ? 'bg-[#ECD06F]/24'
                      : 'bg-transparent hover:bg-white/75'
                  }`}
                >
                  {isSelected && (
                    <span className="pharrell-shimmer-bar absolute inset-y-0 left-0 w-[3px]" />
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                      <span className="rounded bg-[#000000] px-1.5 py-0.5 font-semibold text-[#ECD06F]">
                        {route.category}
                      </span>
                      <span className="font-mono-num text-[#4A4A4A]">
                        {route.distanceLabel} · {route.durationLabel}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-[#000000]">
                      {route.title}
                    </h3>

                    <p className="text-xs text-[#5C616A]">
                      {route.routeSummary}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-[#4A4A4A]">
                      {route.sharedPerPax ? (
                        <span>
                          Shared:{' '}
                          <strong className="font-mono-num text-[#157F53]">
                            {fmtRange(
                              route.sharedPerPax.min,
                              route.sharedPerPax.max
                            )}
                            /pax
                          </strong>
                        </span>
                      ) : (
                        <span className="text-[#8A8F98]">
                          Charter / private only
                        </span>
                      )}

                      {route.habalHabal && (
                        <span>
                          Habal-habal:{' '}
                          <strong className="font-mono-num text-[#000000]">
                            {fmtRange(
                              route.habalHabal.min,
                              route.habalHabal.max
                            )}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right Fare Column */}
                  <div className="flex shrink-0 items-baseline justify-between gap-4 border-t border-black/6 pt-2 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:text-right">
                    <div>
                      <p className="text-[10px] font-medium text-[#76736C]">
                        {trikesNeeded} {trikesNeeded === 1 ? 'trike' : 'trikes'}{' '}
                        ({activeFare.label.split('/')[0].trim()})
                      </p>
                      <p className="font-mono-num text-base font-bold text-[#000000]">
                        {fmtRange(groupMin, groupMax)}
                      </p>
                    </div>
                    <span className="font-mono-num rounded bg-[#000000]/8 px-2 py-0.5 text-[11px] font-semibold text-[#000000]">
                      ~{fmtRange(perPaxMin, perPaxMax)}/pax
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Interactive Road Route Map + Selected Route Detail + Etiquette */}
        <div className="space-y-5 lg:sticky lg:top-22 lg:col-span-5">
          {/* Interactive Leaflet Road Map Card */}
          <section className="editorial-sheet overflow-hidden rounded-2xl">
            <div className="h-[270px] w-full sm:h-[300px]">
              <LeafletMap
                markers={mapMarkers}
                activePlaceId={null}
                routes={mapRoutes}
                onSelectPlace={() => {}}
                fitAllTrigger={fitTrigger}
                showStyleSwitcher={false}
                overlayPadding={{ left: 32, right: 32, top: 32, bottom: 32 }}
              />
            </div>

            <div className="space-y-3.5 p-5">
              <div>
                <p className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#4A4A4A]">
                  <Route className="h-3 w-3 text-[#000000]" />
                  Selected Tricycle Route
                </p>
                <h3 className="font-editorial mt-0.5 text-2xl leading-tight text-[#000000]">
                  {selectedRoute.title}
                </h3>
                <p className="mt-1 flex items-start gap-1.5 text-xs text-[#4A4A4A]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#000000]" />
                  <span>{selectedRoute.roadPath}</span>
                </p>
              </div>

              {/* Fare Breakdown Grid */}
              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-black/10 bg-[#FAF8F3] p-3.5 text-xs">
                <div>
                  <p className="text-[10.5px] text-[#76736C]">
                    Per Tricycle ({selectedFare.label.split('/')[0].trim()})
                  </p>
                  <p className="font-mono-num mt-0.5 text-sm font-bold text-[#000000]">
                    {fmtRange(selectedFare.range.min, selectedFare.range.max)}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[#76736C]">
                    For {travelers} Pax ({trikesNeeded}{' '}
                    {trikesNeeded === 1 ? 'trike' : 'trikes'})
                  </p>
                  <p className="font-mono-num mt-0.5 inline-block rounded bg-[#000000] px-2 py-0.5 text-sm font-bold text-[#ECD06F]">
                    {fmtRange(selectedGroupMin, selectedGroupMax)}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[#76736C]">
                    Shared (Panakay)
                  </p>
                  <p className="font-mono-num mt-0.5 font-semibold text-[#157F53]">
                    {selectedRoute.sharedPerPax
                      ? `${fmtRange(
                          selectedRoute.sharedPerPax.min,
                          selectedRoute.sharedPerPax.max
                        )} / pax`
                      : 'Private charter only'}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[#76736C]">
                    Distance &amp; Ride Time
                  </p>
                  <p className="font-mono-num mt-0.5 flex items-center gap-1 font-semibold text-[#000000]">
                    <Clock className="h-3 w-3 text-[#76736C]" />
                    {selectedRoute.distanceLabel} · {selectedRoute.durationLabel}
                  </p>
                </div>
              </div>

              {/* Local Driver Tip */}
              <div className="flex items-start gap-2.5 border-l-[3px] border-[#ECD06F] bg-[#ECD06F]/18 py-2.5 pl-3 pr-2.5 text-xs leading-relaxed text-[#000000]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#000000]" />
                <span>{selectedRoute.tip}</span>
              </div>
            </div>
          </section>

          {/* Fair-Fare & Hiring Etiquette Card */}
          <section className="editorial-sheet rounded-2xl p-5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#5C616A]">
              <Banknote className="h-3.5 w-3.5 text-[#000000]" />
              Local Tricycle Fare Tips
            </h3>
            <div className="mt-3 divide-y divide-black/7">
              {TRICYCLE_ETIQUETTE_TIPS.map((t) => (
                <div key={t.title} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-xs font-semibold text-[#000000]">
                    {t.title}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#5C616A]">
                    {t.detail}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-start gap-1.5 border-t border-black/8 pt-3 text-[11px] leading-relaxed text-[#76736C]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C81E37]" />
              <span>
                Fares reflect standard Santa Fe &amp; Bantayan Town market rates
                (not metered); holiday weekends (Jan 1–3) may sit near the upper
                range.
              </span>
            </p>
          </section>
        </div>
      </div>

      {/* MAINLAND TRANSFER: HAGNAYA PORT -> CEBU CITY VAN & V-HIRE FARES */}
      <section className="editorial-sheet frosted-rim-top overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-2 border-b border-black/8 px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded bg-[#FF9398]/35 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#000000]">
              <Car className="h-3 w-3" />
              Mainland Transfer · ~110 km (3–3.5 hrs)
            </p>
            <h2 className="font-editorial mt-1.5 text-3xl leading-none text-[#000000]">
              Hagnaya Port → Cebu City Van &amp; V-Hire Fares
            </h2>
            <p className="mt-1 text-xs text-[#4A4A4A]">
              One-way return transfer via San Remigio → Bogo → Carmen → Mandaue
              → Cebu City / MCIA Airport, calculated for{' '}
              <strong className="text-[#000000]">{travelers} pax</strong>.
            </p>
          </div>
          <span className="font-mono-num shrink-0 rounded-lg bg-[#000000] px-3 py-1.5 text-[11px] font-semibold text-[#ECD06F]">
            Hagnaya ↔ Cebu City
          </span>
        </div>

        <div className="divide-y divide-black/8">
          {HAGNAYA_TO_CEBU_VAN_OPTIONS.map((opt) => {
            const vehiclesNeeded =
              opt.pricingType === 'perVehicle'
                ? Math.max(1, Math.ceil(travelers / opt.vehicleCapacity))
                : 1;
            const groupMin =
              opt.pricingType === 'perPax'
                ? opt.oneWayMin * travelers
                : opt.oneWayMin * vehiclesNeeded;
            const groupMax =
              opt.pricingType === 'perPax'
                ? opt.oneWayMax * travelers
                : opt.oneWayMax * vehiclesNeeded;
            const perPaxMin = groupMin / travelers;
            const perPaxMax = groupMax / travelers;

            return (
              <div
                key={opt.id}
                className="flex flex-col gap-3 px-5 py-4 transition hover:bg-white/75 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#000000]">
                      {opt.title}
                    </h3>
                    <span className="font-mono-num rounded bg-black/6 px-1.5 py-0.5 text-[10px] font-semibold text-[#4A4A4A]">
                      {opt.travelTime}
                    </span>
                    {opt.pricingType === 'perVehicle' && (
                      <span className="rounded bg-[#ECD06F]/55 px-1.5 py-0.5 text-[10px] font-semibold text-[#000000]">
                        Up to {opt.vehicleCapacity} pax / vehicle
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#4A4A4A]">{opt.subtitle}</p>
                  <p className="text-[11px] text-[#5C616A]">
                    <strong className="text-[#000000]">Drop-off:</strong>{' '}
                    {opt.dropOff}
                  </p>
                  <p className="text-[11px] text-[#76736C]">
                    {opt.bestFor}
                    {opt.roundTripNote ? ` · ${opt.roundTripNote}` : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-baseline justify-between gap-4 border-t border-black/6 pt-2.5 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:text-right">
                  <div>
                    <p className="text-[10px] font-medium text-[#76736C]">
                      {opt.pricingType === 'perVehicle'
                        ? `${vehiclesNeeded} ${
                            vehiclesNeeded === 1 ? 'vehicle' : 'vehicles'
                          } (${fmtRange(opt.oneWayMin, opt.oneWayMax)}/unit)`
                        : `Group total (${travelers} pax)`}
                    </p>
                    <p className="font-mono-num text-base font-bold text-[#000000]">
                      {fmtRange(groupMin, groupMax)}
                    </p>
                  </div>
                  <span className="font-mono-num rounded bg-[#000000] px-2 py-0.5 text-[11px] font-semibold text-[#ECD06F]">
                    {fmtRange(perPaxMin, perPaxMax)}/pax
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-2 border-t border-black/8 bg-[#FAF8F3] px-5 py-3.5 text-[11.5px] leading-relaxed text-[#4A4A4A] sm:grid-cols-2 sm:px-6">
          <p>
            <strong className="text-[#000000]">Holiday &amp; Late-Night Note:</strong>{' '}
            Sunday return traffic into Mandaue/Cebu City can add 30–45 min.
            Early pre-5:00 AM or late-night private van pickups may add ~₱500
            surcharge.
          </p>
          <p>
            <strong className="text-[#000000]">Pasalubong Tip:</strong> Private
            van quotes include driver &amp; fuel (ferry &amp; port fees
            excluded). Have Bantayan Market double-seal dried fish (
            <em>danggit</em>) so the van cabin stays odor-free.
          </p>
        </div>
      </section>
    </div>
  );
};
