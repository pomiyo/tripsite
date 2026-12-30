export type TricycleRouteCategory =
  | 'Port Transfers'
  | 'Point-to-Point'
  | 'Loop Charters';

export interface TricycleRouteWaypoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface TricycleRoute {
  id: string;
  category: TricycleRouteCategory;
  title: string;
  routeSummary: string;
  roadPath: string;
  distanceLabel: string;
  durationLabel: string;
  /** Shared per-person fare (panakay), null if not regularly available */
  sharedPerPax?: { min: number; max: number } | null;
  /** Private whole-tricycle one-way or charter rate (fits 3–4 adults) */
  privateTrike: { min: number; max: number };
  /** Private whole-tricycle wait-and-return rate, if applicable */
  waitAndReturnTrike?: { min: number; max: number } | null;
  /** Optional solo habal-habal (motorbike taxi) reference */
  habalHabal?: { min: number; max: number };
  tip: string;
  waypoints: TricycleRouteWaypoint[];
}

export const TRICYCLE_CATEGORIES: ('All' | TricycleRouteCategory)[] = [
  'All',
  'Port Transfers',
  'Point-to-Point',
  'Loop Charters',
];

const WP = {
  sfPort: {
    id: 'trike-sf-port',
    name: 'Santa Fe Terminal Port',
    lat: 11.1674,
    lng: 123.8049,
  },
  sfProper: {
    id: 'trike-sf-proper',
    name: 'Santa Fe Proper / MJ Square',
    lat: 11.155488,
    lng: 123.807148,
  },
  kota: {
    id: 'trike-kota',
    name: 'Kota Beach',
    lat: 11.151989,
    lng: 123.808001,
  },
  anikaOkoy: {
    id: 'trike-okoy',
    name: 'Anika / Beach Placid (Okoy)',
    lat: 11.168655,
    lng: 123.8042,
  },
  sugarPooc: {
    id: 'trike-pooc',
    name: 'Sugar Beach / Pooc Resorts',
    lat: 11.151787,
    lng: 123.796547,
  },
  ruins: {
    id: 'trike-ruins',
    name: 'The Ruins (German Ruins)',
    lat: 11.149063,
    lng: 123.793047,
  },
  sandira: {
    id: 'trike-sandira',
    name: 'Sandira Beach (Paradise Beach)',
    lat: 11.146556,
    lng: 123.779168,
  },
  omagieca: {
    id: 'trike-omagieca',
    name: 'Omagieca Mangrove Garden',
    lat: 11.151016,
    lng: 123.750312,
  },
  btyPlaza: {
    id: 'trike-bty-plaza',
    name: 'St. Peter Parish & Bantayan Plaza',
    lat: 11.166702,
    lng: 123.719385,
  },
  btyMarket: {
    id: 'trike-bty-market',
    name: 'Bantayan Dried Fish Market',
    lat: 11.165575,
    lng: 123.718284,
  },
  naturePark: {
    id: 'trike-nature-park',
    name: 'Bantayan Island Nature Park',
    lat: 11.21313,
    lng: 123.76661,
  },
  kotaParkMadridejos: {
    id: 'trike-kota-park',
    name: 'Kota Park & Fort (Madridejos)',
    lat: 11.299416,
    lng: 123.730004,
  },
  madridejosMarket: {
    id: 'trike-madridejos-market',
    name: 'Madridejos Fish Port & Market',
    lat: 11.295744,
    lng: 123.729154,
  },
} as const;

export const TRICYCLE_ROUTES: TricycleRoute[] = [
  // ======================== PORT TRANSFERS ========================
  {
    id: 'port-to-sf-proper',
    category: 'Port Transfers',
    title: 'Santa Fe Port → MJ Square / Kota Beach',
    routeSummary: 'Main port arrival transfer into Santa Fe Poblacion',
    roadPath: 'Santa Fe Port → F. Roska St → Poblacion / MJ Square / Kota Beach',
    distanceLabel: '~2.1 km',
    durationLabel: '6–8 min',
    sharedPerPax: { min: 30, max: 50 },
    privateTrike: { min: 100, max: 150 },
    habalHabal: { min: 50, max: 80 },
    tip: 'Walk past the first crowded port gate if you want calmer negotiations; agree on total price before loading bags.',
    waypoints: [WP.sfPort, WP.sfProper, WP.kota],
  },
  {
    id: 'port-to-pooc-resorts',
    category: 'Port Transfers',
    title: 'Santa Fe Port → Sugar Beach / Pooc Resorts',
    routeSummary: 'Direct ride to Sugar Beach, Ogtong Cave, La Playa or Jelly’s Haven',
    roadPath: 'Santa Fe Port → F. Roska St → C. Batiancila St (Brgy. Pooc)',
    distanceLabel: '~3.2 km',
    durationLabel: '9–12 min',
    sharedPerPax: { min: 40, max: 60 },
    privateTrike: { min: 150, max: 200 },
    habalHabal: { min: 80, max: 100 },
    tip: 'Some beachfront resorts offer free port pickup if you message them your 12:30 PM ferry ETA ahead of time.',
    waypoints: [WP.sfPort, WP.sugarPooc],
  },
  {
    id: 'port-to-okoy',
    category: 'Port Transfers',
    title: 'Santa Fe Port → Okoy Resorts (Anika / Beach Placid)',
    routeSummary: 'Short hop north of Santa Fe Port along Brgy. Okoy',
    roadPath: 'Santa Fe Port → Pantalan → F. Roska St (Brgy. Okoy)',
    distanceLabel: '~0.8 km',
    durationLabel: '3–5 min',
    sharedPerPax: { min: 25, max: 40 },
    privateTrike: { min: 80, max: 120 },
    habalHabal: { min: 40, max: 60 },
    tip: 'Anika & Beach Placid are ~3 minutes from the pier—check if your resort provides complimentary port shuttle.',
    waypoints: [WP.sfPort, WP.anikaOkoy],
  },

  // ======================== POINT-TO-POINT ========================
  {
    id: 'sf-to-ruins',
    category: 'Point-to-Point',
    title: 'Santa Fe Proper → The Ruins (German Ruins)',
    routeSummary: 'Quick coastal cliffside sightseeing hop along Tourist Rd',
    roadPath: 'Santa Fe Proper → C. Batiancila St → Tourist Rd (Brgy. Pooc)',
    distanceLabel: '~2.1 km',
    durationLabel: '6–8 min',
    sharedPerPax: { min: 30, max: 40 },
    privateTrike: { min: 120, max: 150 },
    waitAndReturnTrike: { min: 250, max: 300 },
    habalHabal: { min: 60, max: 80 },
    tip: 'Best bundled as a free 15-minute photo stop on the way to Sandira Beach rather than booked separately.',
    waypoints: [WP.sfProper, WP.ruins],
  },
  {
    id: 'sf-to-sandira',
    category: 'Point-to-Point',
    title: 'Santa Fe Proper → Sandira Beach (Paradise Beach)',
    routeSummary: 'Secluded white-sand cove via Tourist Rd & short dirt track',
    roadPath: 'Santa Fe Proper → Tourist Rd → Sandira Beach access road',
    distanceLabel: '~4.5 km',
    durationLabel: '14–16 min',
    sharedPerPax: null,
    privateTrike: { min: 200, max: 250 },
    waitAndReturnTrike: { min: 400, max: 500 },
    habalHabal: { min: 100, max: 150 },
    tip: 'Always negotiate Wait & Return—passing tricycles rarely enter the remote dirt road back to Sandira cove.',
    waypoints: [WP.sfProper, WP.sandira],
  },
  {
    id: 'sf-to-omagieca',
    category: 'Point-to-Point',
    title: 'Santa Fe Proper → Omagieca Mangrove Garden',
    routeSummary: 'Bamboo boardwalk & Camp Sawi viewing tower in Brgy. Obo-ob',
    roadPath: 'Santa Fe Proper → Bantayan–Santa Fe Rd → Obo-ob Coastal Rd',
    distanceLabel: '~7.3 km',
    durationLabel: '16–20 min',
    sharedPerPax: { min: 40, max: 50 },
    privateTrike: { min: 250, max: 300 },
    waitAndReturnTrike: { min: 450, max: 550 },
    habalHabal: { min: 100, max: 150 },
    tip: 'Shared trikes drop you at the Obo-ob highway junction; book private or wait-and-return for direct gate drop-off.',
    waypoints: [WP.sfProper, WP.omagieca],
  },
  {
    id: 'sf-to-bantayan-center',
    category: 'Point-to-Point',
    title: 'Santa Fe Proper → Bantayan Town Center (Plaza / Market)',
    routeSummary: 'Main cross-island route to St. Peter Parish, ATMs & Dried Fish Market',
    roadPath: 'Santa Fe Proper → Bantayan–Santa Fe National Rd → Ticad → Poblacion',
    distanceLabel: '~10.9 km',
    durationLabel: '22–26 min',
    sharedPerPax: { min: 40, max: 50 },
    privateTrike: { min: 250, max: 350 },
    waitAndReturnTrike: { min: 400, max: 500 },
    habalHabal: { min: 100, max: 150 },
    tip: 'Easiest route to catch a cheap shared (panakay) trike along the main Santa Fe–Bantayan highway.',
    waypoints: [WP.sfProper, WP.btyPlaza, WP.btyMarket],
  },
  {
    id: 'sf-to-nature-park',
    category: 'Point-to-Point',
    title: 'Santa Fe Proper → Bantayan Island Nature Park',
    routeSummary: 'Northeast coastal road up to Brgy. Tamiao cliffside eco-park',
    roadPath: 'Santa Fe Proper → Okoy → Baigad Rd → Sillon → Brgy. Tamiao',
    distanceLabel: '~9.5 km',
    durationLabel: '20–24 min',
    sharedPerPax: null,
    privateTrike: { min: 300, max: 400 },
    waitAndReturnTrike: { min: 550, max: 700 },
    habalHabal: { min: 150, max: 200 },
    tip: 'Call ahead (0917 710 1865) to verify cave pool access after the 2025 earthquake before chartering out here.',
    waypoints: [WP.sfProper, WP.naturePark],
  },
  {
    id: 'sf-to-madridejos',
    category: 'Point-to-Point',
    title: 'Santa Fe Proper → Madridejos (Kota Park / Fish Port)',
    routeSummary: 'Northern tip sunset fort, wooden boardwalk & Lawis Fish Port',
    roadPath:
      'Santa Fe Proper → Bantayan–Santa Fe Rd → Bantayan–Madridejos Rd → Kota Park',
    distanceLabel: '~25 km',
    durationLabel: '40–45 min',
    sharedPerPax: { min: 70, max: 90 },
    privateTrike: { min: 450, max: 600 },
    waitAndReturnTrike: { min: 750, max: 950 },
    habalHabal: { min: 200, max: 250 },
    tip: 'Shared ride (₱70–₱90) requires a quick tricycle transfer at Bantayan Town Plaza; renting a scooter (₱350/day) is often cheaper for pairs.',
    waypoints: [WP.sfProper, WP.btyPlaza, WP.kotaParkMadridejos],
  },
  {
    id: 'bantayan-to-madridejos',
    category: 'Point-to-Point',
    title: 'Bantayan Town Center → Madridejos (Kota Park)',
    routeSummary: 'Direct northern highway leg between Bantayan Plaza & Lawis',
    roadPath:
      'Bantayan Plaza → Bantayan–Madridejos National Rd → Maalat → Kota Park',
    distanceLabel: '~14 km',
    durationLabel: '20–25 min',
    sharedPerPax: { min: 30, max: 40 },
    privateTrike: { min: 200, max: 250 },
    waitAndReturnTrike: { min: 350, max: 450 },
    habalHabal: { min: 100, max: 150 },
    tip: 'Frequent shared tricycles depart near Bantayan Public Market & Plaza heading north to Madridejos.',
    waypoints: [WP.btyPlaza, WP.madridejosMarket, WP.kotaParkMadridejos],
  },

  // ======================== LOOP CHARTERS (PAKYAW) ========================
  {
    id: 'charter-coastal-halfday',
    category: 'Loop Charters',
    title: 'Santa Fe Coastal Half-Day Charter (~4 hrs)',
    routeSummary: 'The Ruins → Sandira Beach → Omagieca Mangrove (driver waits)',
    roadPath: 'Kota Beach → Tourist Rd → Sandira → Obo-ob Mangrove → Santa Fe',
    distanceLabel: '~16 km loop',
    durationLabel: '~4 hours',
    sharedPerPax: null,
    privateTrike: { min: 500, max: 800 },
    tip: 'Great value if you only want the southern coastal loop—confirm waiting time is included before leaving.',
    waypoints: [WP.kota, WP.ruins, WP.sandira, WP.omagieca],
  },
  {
    id: 'charter-day2-full-loop',
    category: 'Loop Charters',
    title: 'Day 2 Full Loop: Ruins + Sandira + Omagieca + Bantayan Plaza',
    routeSummary: 'Matches the recommended Day 2 afternoon itinerary (driver waits)',
    roadPath:
      'Santa Fe → The Ruins → Sandira → Omagieca → Bantayan Plaza → Santa Fe',
    distanceLabel: '~25 km loop',
    durationLabel: '5–6 hours',
    sharedPerPax: null,
    privateTrike: { min: 500, max: 800 },
    tip: 'For 6 travelers, 2 tricycles run ₱1,000–₱1,600 total (₱167–₱267/pax)—or hire one multicab for the whole group.',
    waypoints: [WP.sfProper, WP.ruins, WP.sandira, WP.omagieca, WP.btyPlaza],
  },
  {
    id: 'charter-whole-island-fullday',
    category: 'Loop Charters',
    title: 'Whole-Island Full-Day Charter (Santa Fe + Bantayan + Madridejos)',
    routeSummary:
      'Complete 7–8 hr island tour ending with sunset at Kota Park, Madridejos',
    roadPath:
      'Santa Fe → The Ruins → Sandira → Omagieca → Bantayan Plaza → Kota Park (Madridejos) → Santa Fe',
    distanceLabel: '~54 km full loop',
    durationLabel: '7–8 hours',
    sharedPerPax: null,
    privateTrike: { min: 1000, max: 1500 },
    tip: 'Best value for covering all 3 municipalities without renting scooters—confirm sunset wait time at Kota Park before departing.',
    waypoints: [
      WP.sfProper,
      WP.sandira,
      WP.omagieca,
      WP.btyPlaza,
      WP.kotaParkMadridejos,
    ],
  },
  {
    id: 'charter-day3-market-port',
    category: 'Loop Charters',
    title: 'Day 3 Pasalubong Run: Santa Fe → Dried Fish Market → Port',
    routeSummary: 'Wait-and-return market run with extra space for danggit boxes',
    roadPath:
      'Santa Fe Proper → Bantayan Dried Fish Market (wait ~1 hr) → Santa Fe Port',
    distanceLabel: '~22 km RT',
    durationLabel: '1.5–2 hours',
    sharedPerPax: null,
    privateTrike: { min: 300, max: 400 },
    tip: 'Leave Bantayan Market by 11:00 AM sharp to reach Santa Fe Port comfortably by 11:30 AM–12:00 PM.',
    waypoints: [WP.sfProper, WP.btyMarket, WP.sfPort],
  },
];

export interface MainlandVanOption {
  id: string;
  title: string;
  subtitle: string;
  vehicleCapacity: number;
  pricingType: 'perPax' | 'perVehicle';
  oneWayMin: number;
  oneWayMax: number;
  roundTripNote?: string;
  travelTime: string;
  dropOff: string;
  bestFor: string;
}

export const HAGNAYA_TO_CEBU_VAN_OPTIONS: MainlandVanOption[] = [
  {
    id: 'shared-vhire',
    title: 'Shared V-Hire (Public Van)',
    subtitle: 'Pay per seat · departs Hagnaya Port when full',
    vehicleCapacity: 14,
    pricingType: 'perPax',
    oneWayMin: 300,
    oneWayMax: 350,
    travelTime: '~3 – 3.5 hrs',
    dropOff: 'Cebu North Bus Terminal / SM City Cebu (Mandaue corridor)',
    bestFor: 'Solo / budget riders traveling light (extra seat fee may apply for large pasalubong boxes)',
  },
  {
    id: 'private-hiace-van',
    title: 'Private Van Charter (Toyota Hiace / Commuter)',
    subtitle: 'Whole vehicle · driver + fuel included · door-to-door',
    vehicleCapacity: 12,
    pricingType: 'perVehicle',
    oneWayMin: 4500,
    oneWayMax: 6000,
    roundTripNote: 'Round-trip package ~₱11,000–₱12,500',
    travelTime: '~3 – 3.5 hrs direct',
    dropOff: 'Any hotel, home, or Mactan-Cebu Airport (MCIA)',
    bestFor: 'Groups of 6–12 with luggage & danggit boxes wanting non-stop comfort',
  },
  {
    id: 'private-mpv-suv',
    title: 'Private MPV / SUV (Innova / Avanza)',
    subtitle: 'Whole vehicle · driver + fuel included · door-to-door',
    vehicleCapacity: 5,
    pricingType: 'perVehicle',
    oneWayMin: 4000,
    oneWayMax: 5000,
    travelTime: '~3 – 3.5 hrs direct',
    dropOff: 'Any Cebu City / Mandaue / Mactan Airport address',
    bestFor: 'Smaller groups (3–5 pax) who want a faster private transfer',
  },
  {
    id: 'ceres-aircon-compare',
    title: 'Ceres Aircon Bus (Reference Comparison)',
    subtitle: 'Public bus · spacious undercarriage for luggage & boxes',
    vehicleCapacity: 45,
    pricingType: 'perPax',
    oneWayMin: 300,
    oneWayMax: 360,
    travelTime: '~3.5 – 4 hrs',
    dropOff: 'Ayala Malls Gatewalk Terminal (Mandaue) / Cebu North Bus Terminal',
    bestFor: 'Most frequent departures + 20% Student/Senior/PWD discount applies',
  },
];

export const TRICYCLE_ETIQUETTE_TIPS = [
  {
    title: 'Agree on total fare before boarding',
    detail:
      'Bantayan tricycles have no meters. Confirm whether the quoted price is per person (shared) or for the whole tricycle (pakyaw) before loading bags.',
  },
  {
    title: 'Standard capacity: 3–4 adults per trike',
    detail:
      'A local tricycle fits 4 light passengers comfortably, or 3 adults with backpacks/luggage. Groups of 6 typically charter 2 tricycles (or 1 multicab).',
  },
  {
    title: 'Clarify waiting time on remote stops',
    detail:
      'For Sandira Beach, Omagieca Mangrove, and Bantayan Market runs, confirm the driver will wait and bring you back—return trikes are scarce at coves.',
  },
  {
    title: 'Carry small bills (₱20, ₱50, ₱100)',
    detail:
      'Drivers rarely have change for ₱500 or ₱1,000 bills right outside Santa Fe Port. Check the Santa Fe Tourism Office fare board at arrival for updates.',
  },
];
