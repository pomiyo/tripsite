import { DayPlan } from '../types';

export const ITINERARY_DAYS: DayPlan[] = [
  {
    day: 1,
    dateLabel: 'Friday, January 1, 2027',
    shortLabel: 'Day 1 • Fri, Jan 1',
    subtitle: 'Arrival & Santa Fe Beachfront',
    themeColor: '#0284c7',
    transitBanner: {
      title: 'Morning Transit: Cebu City → Santa Fe Port',
      time: '5:15 AM – ~1:30 PM',
      steps: [
        '5:15 AM — Board Ceres Aircon bus at Ayala Malls Gatewalk Terminal (Mandaue) bound for Hagnaya Port (~3.5–4 hrs).',
        '~9:00–9:30 AM — Arrive Hagnaya Port, buy Super Shuttle Ferry / Island Shipping tickets & pay port terminal fee (Jan 1 first Super Shuttle trip is 8:00 AM; Aznar Kawit has NO trips on Jan 1).',
        '~10:00–11:30 AM — Ferry crossing to Santa Fe Port (~1 hr 15 min) + ₱30/pax arrival eco fee + tricycle to Santa Fe resort & check-in/lunch.',
      ],
      alert:
        'Confirm bus bay on Dec 31 (Jan 1–2 Gatewalk/CNBT transition) and allow buffer for Hagnaya high-tide loading pauses.',
    },
    stops: [
      {
        id: 'd1-kota',
        placeId: 'kota-beach',
        order: 1,
        timeRange: '2:30 PM – 5:30 PM',
        title: 'Kota Beach',
        activity:
          'First dip in the turquoise shallows, sandbar photos, sunset hangout, and lock in your Day 2 private Virgin Island boat for 6.',
        legFromPrev: {
          distanceText: 'Walk from Santa Fe resort',
          durationText: '5–10 min',
          mode: 'walk',
          note: 'Drop bags & settle into Santa Fe proper first',
        },
        tip: 'Confirm 8:00 AM boat pickup, life vests for all 6, and total boat price (₱1,500–₱2,000 RT) before dusk.',
      },
      {
        id: 'd1-mj',
        placeId: 'mj-square',
        order: 2,
        timeRange: '6:30 PM – 9:00 PM',
        title: 'MJ Square',
        activity:
          'Group seafood dinner—sinugba squid, grilled fish, garlic scallops, hanging rice, and cold drinks with live acoustic vibes.',
        legFromPrev: {
          distanceText: '550 m',
          durationText: '7 min walk',
          mode: 'walk',
          note: 'Easy flat stroll from Kota Beach',
        },
        tip: 'Bring cash for stalls and split the shared seafood platters in the Expense Splitter.',
      },
    ],
  },
  {
    day: 2,
    dateLabel: 'Saturday, January 2, 2027',
    shortLabel: 'Day 2 • Sat, Jan 2',
    subtitle: 'Virgin Island & Bantayan Center Loop',
    themeColor: '#0891b2',
    stops: [
      {
        id: 'd2-virgin',
        placeId: 'virgin-island',
        order: 1,
        timeRange: '8:00 AM – 12:00 PM',
        title: 'Virgin Island (Silion Island)',
        activity:
          'Private boat charter for 6 across to the iconic sandbar. Swim, snorkel, and beat the afternoon NE Amihan breeze.',
        legFromPrev: {
          distanceText: '~7.4 km by sea',
          durationText: '25–30 min boat',
          mode: 'boat',
          note: 'Depart from Santa Fe beachfront / Kota area',
        },
        tip: 'Pack drinking water, snacks, dry bags, and exact cash (₱100/pax eco fee + ₱250–₱350/pax island entrance). Rinse off & grab quick lunch in Santa Fe after returning.',
      },
      {
        id: 'd2-ruins',
        placeId: 'the-ruins',
        order: 2,
        timeRange: '1:15 PM – 1:30 PM',
        title: 'The Ruins (German Ruins)',
        activity:
          'Quick 15-minute cliffside sightseeing & coastal photo stop right along the Tourist Road on the way to Sandira Beach (Free entry).',
        legFromPrev: {
          distanceText: '2.1 km',
          durationText: '6 min trike / scooter',
          mode: 'trike',
          note: 'From Santa Fe proper after lunch (between Ogtong Cave & Kandugyap)',
        },
        tip: 'Sightseeing and photos only—swimming and cliff diving are prohibited here for safety.',
      },
      {
        id: 'd2-sandira',
        placeId: 'sandira-beach',
        order: 3,
        timeRange: '1:45 PM – 3:00 PM',
        title: 'Sandira Beach (Paradise Beach)',
        activity:
          'Relaxed afternoon swim at Santa Fe’s secluded white-sand cove via chartered multicab, 2 tricycles, or rented scooters.',
        legFromPrev: {
          distanceText: '2.2 km',
          durationText: '7 min trike / scooter',
          mode: 'trike',
          note: 'Continue west from The Ruins (short dirt track at end)',
        },
        tip: '₱70/head entrance. Agree on the full afternoon loop price (Ruins → Sandira → Omagieca → Bantayan Plaza → back to Santa Fe) if hiring trikes.',
      },
      {
        id: 'd2-omagieca',
        placeId: 'omagieca-mangrove',
        order: 4,
        timeRange: '3:15 PM – 4:15 PM',
        title: 'Omagieca Obo-ob Mangrove Garden',
        activity:
          'Walk the shaded bamboo boardwalk, climb the viewing tower, and take group photos at the Camp Sawi spots.',
        legFromPrev: {
          distanceText: '3.8 km',
          durationText: '10 min trike',
          mode: 'trike',
          note: 'Direct coastal road west from Sandira Beach',
        },
        tip: '₱50/head entrance. Spray mosquito repellent before stepping onto the boardwalk.',
      },
      {
        id: 'd2-church',
        placeId: 'st-peter-parish',
        order: 5,
        timeRange: '4:30 PM – 6:00 PM',
        title: 'St. Peter the Apostle Parish & Bantayan Plaza',
        activity:
          'Admire the historic coral-stone church exterior, stroll the breezy town plaza, and sample Bantayan Food Street snacks before heading back to Santa Fe.',
        legFromPrev: {
          distanceText: '4.7 km',
          durationText: '12 min trike',
          mode: 'trike',
          note: 'West into Bantayan Town Center (no Madridejos detour)',
        },
        tip: 'Church interior is closed after the Sept 2025 earthquake (outdoor Masses); enjoy the plaza & Food Street snacks, then ride ~22 min back to Santa Fe.',
      },
    ],
  },
  {
    day: 3,
    dateLabel: 'Sunday, January 3, 2027',
    shortLabel: 'Day 3 • Sun, Jan 3',
    subtitle: 'Sugar Beach, Coffee & Pasalubong',
    themeColor: '#4f46e5',
    stops: [
      {
        id: 'd3-sugar',
        placeId: 'sugar-beach',
        order: 1,
        timeRange: '7:00 AM – 8:15 AM',
        title: 'Sugar Beach',
        activity:
          'Calm sunrise dip on Santa Fe’s wide powdery-sand public beach before packing up for checkout.',
        legFromPrev: {
          distanceText: '650 m from Kota Beach',
          durationText: '8 min walk',
          mode: 'walk',
          note: 'Easy morning stroll along Santa Fe shore',
        },
        tip: 'Pack most bags before heading out so you only need a quick shower and checkout around 9:45 AM.',
      },
      {
        id: 'd3-ayo',
        placeId: 'ayo-cafe',
        order: 2,
        timeRange: '8:30 AM – 9:30 AM',
        title: 'AYO CAFE',
        activity:
          'Specialty coffee, iced lattes, and hearty all-day breakfast together before the market run.',
        legFromPrev: {
          distanceText: '850 m',
          durationText: '11 min walk',
          mode: 'walk',
          note: 'Straight up from Sugar Beach toward MJ Square',
        },
        tip: 'Budget ₱150–₱350/pax. Great time to settle final group balances in the Expense Splitter.',
      },
      {
        id: 'd3-market',
        placeId: 'bantayan-dried-fish-market',
        order: 3,
        timeRange: '10:00 AM – 11:00 AM',
        title: 'Bantayan Dried Fish & Vegetable Market',
        activity:
          'Load up on cheaper danggit, dried squid, and island pasalubong—have stalls double-seal boxes for the ferry & bus.',
        legFromPrev: {
          distanceText: '10.9 km',
          durationText: '22 min trike',
          mode: 'trike',
          note: 'Charter 2 tricycles RT (~₱300–₱400 total) or take luggage straight to port after',
        },
        tip: 'Leave the market by 11:00 AM sharp so you are back at Santa Fe Port by 11:30 AM–12:00 PM.',
      },
    ],
    departureNote: {
      title: 'Return to Santa Fe Port → Hagnaya → Cebu City',
      time: '11:30 AM – 12:00 PM at Santa Fe Port',
      detail:
        'Check in for an early afternoon ferry back to Hagnaya Port (Sunday holiday return + Hagnaya high-tide loading pauses can add queues), then catch a Ceres bus back to Cebu City.',
    },
  },
];
