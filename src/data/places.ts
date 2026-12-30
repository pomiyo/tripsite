import { Place, PlaceCategory, PlacePhoto } from '../types';

const KOTA_LAT = 11.1519891;
const KOTA_LNG = 123.8080014;

/** Portable relative image paths — works identically on GitHub Pages & Codeberg Pages */
export const CATEGORY_FALLBACK_IMAGE: Record<PlaceCategory, string> = {
  Beaches: './images/fallback-beaches.jpg',
  'Food & Eats': './images/fallback-food.jpg',
  Cafes: './images/fallback-cafes.jpg',
  'Bars & Nightlife': './images/fallback-bars.jpg',
  Resorts: './images/fallback-resorts.jpg',
  'Nature & Culture': './images/fallback-nature.jpg',
  Markets: './images/fallback-markets.jpg',
};

const CATEGORY_GRADIENT: Record<PlaceCategory, string> = {
  Beaches: 'from-cyan-700 via-teal-600 to-amber-200',
  'Food & Eats': 'from-amber-700 via-orange-600 to-amber-200',
  Cafes: 'from-stone-700 via-amber-700 to-amber-100',
  'Bars & Nightlife': 'from-indigo-800 via-teal-700 to-amber-400',
  Resorts: 'from-sky-700 via-teal-600 to-amber-100',
  'Nature & Culture': 'from-emerald-800 via-teal-700 to-lime-200',
  Markets: 'from-orange-700 via-amber-600 to-stone-200',
};

function makePhoto(
  slug: string,
  category: PlaceCategory,
  caption: string,
  credit = 'Local / Category Preview'
): PlacePhoto {
  return {
    url: `./images/${slug}.jpg`,
    fallbackUrl: CATEGORY_FALLBACK_IMAGE[category],
    caption,
    credit,
    fallbackGradient: CATEGORY_GRADIENT[category],
  };
}

function calcRefFromKota(
  lat: number,
  lng: number,
  forceBoat = false
): Place['refFromKota'] {
  const R = 6371;
  const dLat = ((lat - KOTA_LAT) * Math.PI) / 180;
  const dLng = ((lng - KOTA_LNG) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((KOTA_LAT * Math.PI) / 180) *
      Math.cos((lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const straightKm = R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));

  if (straightKm < 0.03) {
    return {
      distanceKm: 0,
      label: '0 m (At Kota Beach)',
      mode: 'walk',
      durationText: 'Santa Fe beachfront hub',
    };
  }

  if (forceBoat) {
    return {
      distanceKm: Number((straightKm * 1.15).toFixed(1)),
      label: `~${(straightKm * 1.15).toFixed(1)} km by sea`,
      mode: 'boat',
      durationText: '~25–30 min boat',
    };
  }

  const roadKm = straightKm * 1.24;
  if (roadKm < 1.1) {
    const meters = Math.max(50, Math.round((roadKm * 1000) / 50) * 50);
    const mins = Math.max(2, Math.round(roadKm * 13));
    return {
      distanceKm: Number(roadKm.toFixed(2)),
      label: `${meters} m`,
      mode: 'walk',
      durationText: `~${mins} min walk`,
    };
  }

  const trikeMins = Math.max(4, Math.round((roadKm / 26) * 60));
  return {
    distanceKm: Number(roadKm.toFixed(1)),
    label: `${roadKm.toFixed(1)} km`,
    mode: 'trike',
    durationText: `~${trikeMins} min trike / scooter`,
  };
}

/**
 * 48 Verified Bantayan Island Places (Whole Island: Santa Fe, Bantayan Town, Madridejos & Offshore Islands).
 * 9 Core Itinerary Spots + 27 Verified Restaurants, Cafes, Bars, Resorts, Market & Nature Park.
 * Drop updated photos into `images/<slug>.jpg` (see IMAGES_CHECKLIST.md).
 */
export const PLACES: Place[] = [
  // =========================================================================
  // CORE ITINERARY SPOTS (9 EXISTING — IDs preserved for 3-Day Itinerary)
  // =========================================================================
  {
    id: 'kota-beach',
    slug: 'kota-beach',
    name: 'Kota Beach',
    area: 'Santa Fe',
    address: 'F. Duarte St, Poblacion, Santa Fe',
    category: 'Beaches',
    lat: 11.1519891,
    lng: 123.8080014,
    fee: 'Free public shoreline',
    feeShort: 'Free',
    hours: 'Open 24 hours',
    tagline: 'Iconic white-sand beach & sweeping tidal sandbar in Santa Fe',
    description:
      'Santa Fe’s postcard beachfront with powdery white sand, calm turquoise shallows, and a curved sandbar that emerges at low tide. Walkable from most Santa Fe resorts and the best home base for sunsets and booking your Virgin Island boat.',
    tips: [
      'Best light is 4:00 PM–5:45 PM for golden-hour swims and sunset photos.',
      'Approach licensed boatmen along the shore on Day 1 afternoon to lock in your Day 2 8:00 AM private boat for 6 to Virgin Island.',
      'No entrance fee along the public beachfront; resort cottages/daybeds carry separate fees if rented.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.1519891,123.8080014',
    refFromKota: {
      distanceKm: 0,
      label: '0 m (Base)',
      mode: 'walk',
      durationText: 'Santa Fe hub',
    },
    photos: [
      makePhoto(
        'kota-beach',
        'Beaches',
        'Santa Fe white-sand shoreline & crystal shallows',
        'Wikimedia Commons'
      ),
      {
        url: './images/kota-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE.Beaches,
        caption: 'Calm turquoise water along Bantayan’s Santa Fe coast',
        credit: 'Wikimedia Commons',
        fallbackGradient: CATEGORY_GRADIENT.Beaches,
      },
    ],
  },
  {
    id: 'mj-square',
    slug: 'mj-square',
    name: 'MJ Square',
    area: 'Santa Fe',
    address: 'A. Batobalonos St, Poblacion, Santa Fe',
    category: 'Food & Eats',
    lat: 11.1554878,
    lng: 123.8071475,
    fee: 'Free entry (pay per order)',
    feeShort: 'Free entry',
    hours: '7:00 AM – 12:00 AM (Dining strip peaks evenings until ~10 PM–12 AM)',
    tagline:
      'Open-air dining strip home to Bantayan Burrito Co., TapaMaster, sinugba & live music',
    description:
      'Santa Fe’s lively open-air dining hub along A. Batobalonos St—home to Bantayan Burrito Company, TapaMaster, sinugba seafood grills, silog stalls, tacos, and acoustic music, with Liquido, Larry’s Sarapoi, and Tiki Bar just steps away.',
    tips: [
      'Bring cash—most stalls inside MJ Square (including Bantayan Burrito Co.) are cash-only and holiday ATMs can run dry.',
      'Arrive around 6:30 PM on Jan 1 to grab a 6-seater table before the dinner rush peaks.',
      'Only a flat 550 m (~7 min) walk from Kota Beach.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.1554878,123.8071475',
    refFromKota: {
      distanceKm: 0.55,
      label: '550 m',
      mode: 'walk',
      durationText: '~7 min walk',
    },
    photos: [
      makePhoto(
        'mj-square',
        'Food & Eats',
        'Freshly grilled sinugba seafood & barbecue favorites',
        'Wikimedia Commons'
      ),
      {
        url: './images/mj-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE['Food & Eats'],
        caption: 'Classic Cebuano puso (hanging rice) paired with grilled dishes',
        credit: 'Wikimedia Commons',
        fallbackGradient: CATEGORY_GRADIENT['Food & Eats'],
      },
    ],
  },
  {
    id: 'virgin-island',
    slug: 'virgin-island',
    name: 'Virgin Island (Silion Island)',
    area: 'Offshore Santa Fe',
    address: 'Offshore NE of Santa Fe (25–30 min bangka)',
    category: 'Beaches',
    lat: 11.216688,
    lng: 123.792562,
    fee: '~₱250–₱350/head + ₱1,500–₱2,000 boat (split 6 ways) + ₱100 eco fee',
    feeShort: '₱250–₱350 + boat',
    hours: '8:00 AM – 4:00 PM (Boat tours; best 8:00 AM–12:00 PM)',
    tagline: 'Postcard offshore sandbar & electric-blue reef waters',
    description:
      'A privately managed islet northeast of Santa Fe famous for its luminous white sandbar, reef snorkeling, and clear turquoise waters. Charter a private outrigger bangka for all 6 travelers and go early for calm morning seas and fewer crowds.',
    tips: [
      'Bring your own drinking water, light snacks, and reef-safe sunscreen—island food & drinks are marked up.',
      'Confirm total inclusions with your boatman (private boat ₱1,500–₱2,000 RT; ₱100/pax eco fee; ₱250–₱350/pax entrance).',
      'Breezy NE Amihan winds pick up in the afternoon on Jan 2, so an 8:00 AM–12:00 PM morning run is the smoothest crossing.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.216688,123.792562',
    refFromKota: {
      distanceKm: 7.4,
      label: '~7.4 km by sea',
      mode: 'boat',
      durationText: '~25–30 min boat',
    },
    photos: [
      makePhoto(
        'virgin-island',
        'Beaches',
        'Virgin Island (Silion Island) clear turquoise waters & shore',
        'Openverse CC (Flickr)'
      ),
      {
        url: './images/virgin-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE.Beaches,
        caption: 'Traditional motorized bangka off Santa Fe heading to the islets',
        credit: 'Openverse CC (Flickr)',
        fallbackGradient: CATEGORY_GRADIENT.Beaches,
      },
    ],
  },
  {
    id: 'sandira-beach',
    slug: 'sandira-beach',
    name: 'Sandira Beach (Paradise Beach)',
    area: 'Santa Fe',
    address: 'Brgy. Pooc / Western Santa Fe Coast',
    category: 'Beaches',
    lat: 11.1465556,
    lng: 123.779168,
    fee: '₱70/head entrance',
    feeShort: '₱70/pax',
    hours: '6:00 AM – 5:30 PM',
    tagline: 'Secluded white-sand cove tucked down a quiet coastal track',
    description:
      'A peaceful, undeveloped white-sand cove framed by limestone cliffs and coastal shrubs west of Santa Fe proper. Far quieter than the main town strip, making it a relaxing post-island-hopping swim stop before heading toward Bantayan Center.',
    tips: [
      'Reached via a short bumpy dirt track (~15 min / 4.5 km from Santa Fe proper)—ride slow on loose sand if using scooters.',
      'Bring your own towel, drinking water, and exact cash (₱70/head); facilities are minimal and rustic.',
      'Note: Nearby Ogtong Cave remains closed after the 2025 earthquake rockfalls, so prioritize Sandira for your coastal stop.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.1465556,123.779168',
    refFromKota: {
      distanceKm: 4.5,
      label: '4.5 km',
      mode: 'trike',
      durationText: '~15 min trike / scooter',
    },
    photos: [
      makePhoto(
        'sandira-beach',
        'Beaches',
        'Quiet white-sand cove & clear shallow surf in Santa Fe',
        'Openverse CC (Flickr)'
      ),
      {
        url: './images/sandira-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE.Beaches,
        caption: 'Limestone & turquoise coastline along southern Bantayan',
        credit: 'Openverse CC (Flickr)',
        fallbackGradient: CATEGORY_GRADIENT.Beaches,
      },
    ],
  },
  {
    id: 'omagieca-mangrove',
    slug: 'omagieca-mangrove',
    name: 'Omagieca Obo-ob Mangrove Garden',
    area: 'Bantayan Center',
    address: 'Brgy. Obo-ob, Bantayan',
    category: 'Nature & Culture',
    lat: 11.1510161,
    lng: 123.7503115,
    fee: '₱50/head entrance',
    feeShort: '₱50/pax',
    hours: '6:00 AM – 6:00 PM',
    tagline: 'Community-run bamboo boardwalk, Camp Sawi spots & viewing tower',
    description:
      'A lush, community-managed mangrove eco-park between Santa Fe and Bantayan Center. Stroll elevated bamboo footbridges through shaded coastal mangroves, climb the wooden viewing tower, and snap group photos at the famous “Camp Sawi” signs.',
    tips: [
      'Only 3.8 km (~10 min) from Sandira Beach—pairs naturally on the Day 2 afternoon loop toward Bantayan Town.',
      'Apply mosquito repellent before walking the boardwalk (Nov 2026 dengue advisory).',
      'Optional short kayak or paddle-boat rides are sometimes offered by local caretakers depending on the tide.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.1510161,123.7503115',
    refFromKota: {
      distanceKm: 7.4,
      label: '7.4 km',
      mode: 'trike',
      durationText: '~18 min trike / scooter',
    },
    photos: [
      makePhoto(
        'omagieca-mangrove',
        'Nature & Culture',
        'Elevated bamboo boardwalk inside Omagieca Obo-ob Mangrove Garden',
        'Openverse CC (Flickr)'
      ),
      {
        url: './images/omagieca-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE['Nature & Culture'],
        caption: 'Dense coastal mangrove canopy along the Obo-ob waterway',
        credit: 'Openverse CC (Flickr)',
        fallbackGradient: CATEGORY_GRADIENT['Nature & Culture'],
      },
    ],
  },
  {
    id: 'st-peter-parish',
    slug: 'st-peter-parish',
    name: 'St. Peter the Apostle Parish & Town Plaza',
    area: 'Bantayan Center',
    address: 'Town Plaza, Poblacion, Bantayan',
    category: 'Nature & Culture',
    lat: 11.1667015,
    lng: 123.7193852,
    fee: 'Free (exterior & plaza stop)',
    feeShort: 'Free',
    hours: 'Open 24 hours (Plaza open daily; best 4:30 PM–6:30 PM)',
    tagline: '19th-century coral-stone church exterior, plaza & Food Street snacks',
    description:
      'The historic heart of Bantayan Town, anchored by the centuries-old coral-stone parish facade and shady town plaza. Ideal in the late afternoon when the breeze cools down and nearby Bantayan Food Street stalls start firing up local snacks.',
    tips: [
      'Important: The church interior remains closed following the Sept 2025 earthquake; Masses are held outdoors—enjoy the historic facade and plaza respectfully from outside.',
      'Located 4.7 km (~12 min) from Omagieca Mangrove Garden and a 5-min walk to Kermit’s Cafe & Pastry.',
      'Stay into early dusk for street food, barbecue, and kakanin around Bantayan Food Street beside the plaza.',
    ],
    warningBadge:
      'Church interior closed post-Sept 2025 earthquake (outdoor Masses only; plaza open)',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.1667015,123.7193852',
    refFromKota: {
      distanceKm: 10.8,
      label: '10.8 km',
      mode: 'trike',
      durationText: '~22 min trike / scooter',
    },
    photos: [
      makePhoto(
        'st-peter-parish',
        'Nature & Culture',
        'Sts. Peter and Paul Parish coral-stone facade & belfry',
        'Openverse CC (Flickr)'
      ),
      {
        url: './images/church-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE['Nature & Culture'],
        caption: 'Historic Bantayan Parish exterior facing the Town Plaza',
        credit: 'Openverse CC (Flickr)',
        fallbackGradient: CATEGORY_GRADIENT['Nature & Culture'],
      },
    ],
  },
  {
    id: 'sugar-beach',
    slug: 'sugar-beach',
    name: 'Sugar Beach',
    area: 'Santa Fe',
    address: 'Poblacion / Pooc Shoreline, Santa Fe',
    category: 'Beaches',
    lat: 11.1511996,
    lng: 123.8026075,
    fee: 'Free public access',
    feeShort: 'Free',
    hours: 'Open 24 hours • best 6:30 AM–8:30 AM',
    tagline: 'Wide, calm powdery-sand public beach perfect for morning swims',
    description:
      'A broad, tranquil stretch of fine white sand just west of Kota Beach in Santa Fe. Gentle morning waves and soft sunrise light make it the ideal relaxed Day 3 swim before walking over to AYO CAFE for coffee and breakfast.',
    tips: [
      'Go early (7:00 AM–8:15 AM) for glassy water, uncrowded sands, and cool morning shade.',
      'Only ~650 m (8 min walk) from Kota Beach and 850 m (11 min walk) to AYO CAFE.',
      'Bring a dry bag if heading straight to breakfast after a quick rinse at your resort.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.1511996,123.8026075',
    refFromKota: {
      distanceKm: 0.65,
      label: '650 m',
      mode: 'walk',
      durationText: '~8 min walk',
    },
    photos: [
      makePhoto(
        'sugar-beach',
        'Beaches',
        'Wide powdery white shoreline along Santa Fe’s public beach',
        'Openverse CC (Flickr)'
      ),
      {
        url: './images/sugar-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE.Beaches,
        caption: 'Morning coastline views across Santa Fe Bay',
        credit: 'Openverse CC (Flickr)',
        fallbackGradient: CATEGORY_GRADIENT.Beaches,
      },
    ],
  },
  {
    id: 'ayo-cafe',
    slug: 'ayo-cafe',
    name: 'AYO CAFE',
    area: 'Santa Fe',
    address: 'Near MJ Square, Poblacion, Santa Fe',
    category: 'Cafes',
    lat: 11.1551089,
    lng: 123.8075102,
    fee: '₱150–₱350/meal',
    feeShort: '₱150–₱350',
    hours: '6:00 AM – 11:00 PM',
    tagline: 'Specialty coffee, cold brews & all-day breakfast in Santa Fe',
    description:
      'A bright, cozy island cafe steps from MJ Square serving properly pulled espresso, iced lattes, smoothie bowls, and hearty all-day breakfast plates. Perfect morning recharge spot for all 6 travelers before the Day 3 pasalubong run.',
    tips: [
      'Easy 850 m (~11 min) walk from Sugar Beach or 500 m (~6 min) from Kota Beach.',
      'Opens early at 6:00 AM—great if you want a pre-boat espresso on Day 2 as well.',
      'Order ahead for a group of 6 so you stay on schedule for the 10:00 AM Bantayan Market trip.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.1551089,123.8075102',
    refFromKota: {
      distanceKm: 0.5,
      label: '500 m',
      mode: 'walk',
      durationText: '~6 min walk',
    },
    photos: [
      makePhoto(
        'ayo-cafe',
        'Cafes',
        'Freshly poured specialty latte art & island cafe vibes',
        'Openverse CC (Flickr)'
      ),
      {
        url: './images/ayo-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE.Cafes,
        caption: 'Morning espresso & all-day breakfast stop in Santa Fe',
        credit: 'Openverse CC (Flickr)',
        fallbackGradient: CATEGORY_GRADIENT.Cafes,
      },
    ],
  },
  {
    id: 'bantayan-dried-fish-market',
    slug: 'bantayan-dried-fish-market',
    name: 'Bantayan Dried Fish & Vegetable Market',
    area: 'Bantayan Center',
    address: 'Public Market, Poblacion, Bantayan',
    category: 'Markets',
    lat: 11.1655745,
    lng: 123.7182839,
    fee: 'Free entry',
    feeShort: 'Free entry',
    hours: '5:00 AM – 7:00 PM',
    tagline: 'Cheaper danggit, dried squid & island pasalubong straight from source',
    description:
      'Bantayan’s bustling central public market—known across Cebu for significantly fresher and more affordable danggit (dried rabbitfish), pusit (dried squid), tocino fish, and local produce than Cebu City’s Taboan.',
    tips: [
      'Ask vendors to double-seal or vacuum-pack your danggit and dried squid in tape-wrapped cartons/plastic so it stays odor-free on the ferry and bus.',
      '10.9 km (~22 min) from Santa Fe; leave by 11:00 AM sharp to reach Santa Fe Port by 11:30 AM–12:00 PM.',
      'Bring small bills and cash for faster bargaining and packing.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=11.1655745,123.7182839',
    refFromKota: {
      distanceKm: 10.9,
      label: '10.9 km',
      mode: 'trike',
      durationText: '~22 min trike / scooter',
    },
    photos: [
      makePhoto(
        'bantayan-dried-fish-market',
        'Markets',
        'Assorted sun-dried fish, danggit & dried squid stalls',
        'Openverse CC (Flickr)'
      ),
      {
        url: './images/market-2.jpg',
        fallbackUrl: CATEGORY_FALLBACK_IMAGE.Markets,
        caption: 'Local market dried seafood packed ready for pasalubong',
        credit: 'Openverse CC (Flickr)',
        fallbackGradient: CATEGORY_GRADIENT.Markets,
      },
    ],
  },

  // =========================================================================
  // NEW VERIFIED PLACES (27 ADDED — Food, Bars, Cafes, Resorts, Market, Nature)
  // =========================================================================

  // --- Food, Eats & Bars (Santa Fe) ---
  {
    id: 'bantayan-burrito-company',
    slug: 'bantayan-burrito-company',
    name: 'Bantayan Burrito Company',
    area: 'Santa Fe',
    address: 'Inside MJ Square, A. Batobalonos St, Santa Fe',
    category: 'Food & Eats',
    lat: 11.155762,
    lng: 123.807266,
    rating: 4.6,
    reviewCount: '786',
    fee: 'Pay per order (Cash only)',
    feeShort: 'Cash only',
    hours: 'Open daily 10:00 AM – 10:00 PM',
    tagline: 'Tex-Mex & 12-hr smoked brisket burritos, Cuban sandwiches & margaritas',
    description:
      'Santa Fe’s cult-favorite Tex-Mex joint inside MJ Square famous for massive 12-hour smoked brisket burritos, pressed Cuban sandwiches, tacos, and frozen margaritas.',
    tips: [
      'Cash only—bring bills before heading to MJ Square.',
      'Note: No longer serves coffee (grab coffee next door at AYO CAFE or Everyday Sunday).',
      'Great hearty meal for the group after Day 2 island hopping.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862ae23d94161:0x6ce55a7a06ef8b0e?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.155762, 123.807266),
    photos: [
      makePhoto(
        'bantayan-burrito-company',
        'Food & Eats',
        'Bantayan Burrito Company — smoked brisket burritos & Tex-Mex at MJ Square'
      ),
    ],
  },
  {
    id: 'stumble-inn-beach-club',
    slug: 'stumble-inn-beach-club',
    name: 'Stumble Inn Beach Club',
    area: 'Santa Fe',
    address: 'Cor. F. Roska St & V. Illut St, Santa Fe (~190m from MJ Square)',
    category: 'Bars & Nightlife',
    lat: 11.1546399,
    lng: 123.8086843,
    rating: 4.4,
    reviewCount: '342',
    fee: 'Pay per order (Cash only)',
    feeShort: 'Cash only',
    hours: 'Open daily 8:30 AM – 10:00 PM',
    tagline: 'Beachfront bar & grill overlooking the sandbar with sports TVs & free billiards',
    description:
      'Laid-back beachfront bar and grill overlooking the Santa Fe sandbar serving Western comfort plates, ice-cold beer, live sports TVs, and free billiards tables—just ~190m from MJ Square.',
    tips: [
      'Cash only—settle tabs in PHP cash.',
      'Fun late-afternoon hangout for the group with sea views and free pool.',
      'Easy 2-minute walk from MJ Square or 5 minutes up the beach from Kota.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862af9e5692b1:0xe1fa4c97adfaaabe?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1546399, 123.8086843),
    photos: [
      makePhoto(
        'stumble-inn-beach-club',
        'Bars & Nightlife',
        'Stumble Inn Beach Club — sandbar views, cold beer & billiards'
      ),
    ],
  },
  {
    id: 'larrys-sarapoi',
    slug: 'larrys-sarapoi',
    name: "Larry's Sarapoi",
    area: 'Santa Fe',
    address: 'A. Batobalonos St, near MJ Square, Santa Fe',
    category: 'Food & Eats',
    lat: 11.155712,
    lng: 123.807453,
    rating: 4.6,
    reviewCount: '201',
    fee: 'Budget-friendly dining',
    feeShort: 'Budget eats',
    hours: 'Open daily 5:00 PM – 10:00 PM (Dinner only)',
    tagline: 'Budget-friendly seafood & comfort food — baked scallops, blue crabs & vindaloo',
    description:
      'Highly rated dinner-only neighborhood spot right beside MJ Square beloved for generous, wallet-friendly seafood and comfort plates including baked scallops, blue crabs, pork vindaloo with naan, and sizzling steak.',
    tips: [
      'Dinner only (opens 5:00 PM)—plan for Day 1 or Day 2 evening.',
      'Arrive early for a group of 6 since seating fills up quickly.',
      'Must-tries: baked scallops, blue crabs, and vindaloo with warm naan.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862ae27ed6aff:0x3dc919eaf1fff587?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.155712, 123.807453),
    photos: [
      makePhoto(
        'larrys-sarapoi',
        'Food & Eats',
        "Larry's Sarapoi — baked scallops, blue crabs & comfort dinner"
      ),
    ],
  },
  {
    id: 'pizzeria-la-filomina',
    slug: 'pizzeria-la-filomina',
    name: 'Pizzeria La Filomina',
    area: 'Santa Fe',
    address: 'F. Roska St, Talisay, Santa Fe',
    category: 'Food & Eats',
    lat: 11.158712,
    lng: 123.805891,
    rating: 4.5,
    reviewCount: '293',
    fee: 'Mid-range Italian dining',
    feeShort: 'Brick-oven',
    hours: 'Open daily 11:30 AM – 9:30 PM',
    tagline: 'Open-air roadside brick-oven pizzeria with wood-fired pizza & homemade pasta',
    description:
      'Charming open-air Italian roadside spot along F. Roska St in Talisay serving crisp wood-fired brick-oven pizzas, fresh homemade pasta, and rich 4-cheese gnocchi.',
    tips: [
      'Easy 3-minute scooter/trike ride (or ~10 min walk) north of MJ Square.',
      'Order a mix of wood-fired pizzas and 4-cheese gnocchi to share across 6 people.',
      'Great relaxed lunch or early dinner spot away from the MJ Square crowd.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a863c176ddf831:0x3c9df9b977c4d679?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.158712, 123.805891),
    photos: [
      makePhoto(
        'pizzeria-la-filomina',
        'Food & Eats',
        'Pizzeria La Filomina — wood-fired brick-oven pizza & homemade pasta'
      ),
    ],
  },
  {
    id: 'coucou-bar-hotel',
    slug: 'coucou-bar-hotel',
    name: 'Coucou Bar Hotel & Restaurant',
    area: 'Santa Fe',
    address: 'A. Batobalonos St, Poblacion, Santa Fe',
    category: 'Bars & Nightlife',
    lat: 11.154688,
    lng: 123.806703,
    rating: 3.9,
    reviewCount: '768',
    fee: 'Pay per order',
    feeShort: 'Resto-bar',
    hours: 'Open daily 7:00 AM – 11:00 PM',
    tagline: 'Rustic resto-bar & modest hotel for thin-crust pizza, pasta & cocktails',
    description:
      'Well-known rustic open-air resto-bar and modest hotel along A. Batobalonos St serving crisp thin-crust pizza, pasta, and tropical cocktails from breakfast through late evening.',
    tips: [
      'Central walk from Kota Beach (~400 m) and MJ Square.',
      'If considering staying overnight, note that rooms can pick up late-night bass from a nearby club.',
      'Good casual backup for drinks and thin-crust pizza.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862b01be8654d:0x4efbc8d38c5a1429?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.154688, 123.806703),
    photos: [
      makePhoto(
        'coucou-bar-hotel',
        'Bars & Nightlife',
        'Coucou Bar Hotel & Restaurant — rustic cocktails & thin-crust pizza'
      ),
    ],
  },
  {
    id: 'liquido',
    slug: 'liquido',
    name: 'Liquido',
    area: 'Santa Fe',
    address: 'Beside MJ Square, Poblacion, Santa Fe',
    category: 'Bars & Nightlife',
    lat: 11.155987,
    lng: 123.807359,
    rating: 4.4,
    reviewCount: '15',
    fee: 'Cocktails & spirits',
    feeShort: 'Cocktail bar',
    hours: 'Open daily 3:00 PM – 2:00 AM',
    tagline: 'Late-night cocktail & spirits bar right next to MJ Square',
    description:
      'Stylish late-night cocktail and spirits bar immediately beside MJ Square—ideal for post-dinner drinks with the group. Also operates a sister daytime lagoon bar, “Liquido by the C” (Brgy. Baigad, 11.182537, 123.787172, 9 AM–11 PM).',
    tips: [
      'Stays open until 2:00 AM—perfect nightcap right after dinner at MJ Square.',
      'If renting scooters on Day 2, check out their sister daytime lagoon bar “Liquido by the C” in Brgy. Baigad (11.182537, 123.787172, 9 AM–11 PM).',
      'Walk back safely to your Santa Fe resort—never ride scooters after drinking.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862ae217692d1:0xe9e434407c53f869?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.155987, 123.807359),
    photos: [
      makePhoto(
        'liquido',
        'Bars & Nightlife',
        'Liquido — late-night cocktails & spirits beside MJ Square'
      ),
    ],
  },
  {
    id: 'tapamaster-bantayan-island',
    slug: 'tapamaster-bantayan-island',
    name: 'TapaMaster Bantayan Island',
    area: 'Santa Fe',
    address: 'Inside MJ Square, A. Batobalonos St, Santa Fe',
    category: 'Food & Eats',
    lat: 11.155762,
    lng: 123.807266,
    rating: 3.8,
    reviewCount: '91',
    fee: 'Budget silog meals',
    feeShort: 'Silog & grill',
    hours: '~10:00 AM – 12:00 AM (Typical MJ Square hours; confirm locally)',
    tagline: 'Casual tapa & grilled silog meals inside MJ Square',
    description:
      'Quick, no-frills Filipino beef tapa and grilled silog stall located right inside MJ Square—handy when part of the group wants classic rice meals or a late-night bite.',
    tips: [
      'Operating hours are unposted online—check locally as it often serves into the late evening.',
      'Convenient to mix-and-match with Bantayan Burrito Co. or seafood grills at the same MJ Square table.',
      'Bring cash for faster ordering.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862ae28e6e14f:0x9755887cb6f78ed8?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.155762, 123.807266),
    photos: [
      makePhoto(
        'tapamaster-bantayan-island',
        'Food & Eats',
        'TapaMaster Bantayan Island — beef tapa & grilled silog inside MJ Square'
      ),
    ],
  },
  {
    id: 'izla-sugba',
    slug: 'izla-sugba',
    name: 'Izla Sugba',
    area: 'Santa Fe',
    address: 'G. Borraska St, Poblacion, Santa Fe',
    category: 'Food & Eats',
    lat: 11.1569041,
    lng: 123.8058284,
    rating: 4.2,
    reviewCount: '221',
    fee: 'Affordable seafood & boodle',
    feeShort: 'Seafood grill',
    hours: 'Open daily 9:00 AM – 9:00 PM',
    tagline: 'Affordable Filipino seafood grill — baked scallops, seafood bilao & kinilaw',
    description:
      'Popular local Filipino seafood and grill spot on G. Borraska St in Santa Fe known for group-friendly seafood bilao / boodle fights, baked scallops, garlic butter shrimp, and fresh kinilaw.',
    tips: [
      'Map pin note: Placed accurately on G. Borraska St, Santa Fe (Google Maps has a known bug pinning this listing in Cebu City—navigate via G. Borraska St locally!).',
      'Awesome value for 6 people if you order a shared seafood bilao / boodle fight.',
      'Open from 9:00 AM—works well for a big Day 2 post-Virgin Island lunch.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a863cd4f17eaa1:0x5f205f6ef414c6d8?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1569041, 123.8058284),
    photos: [
      makePhoto(
        'izla-sugba',
        'Food & Eats',
        'Izla Sugba — seafood bilao, baked scallops & grilled favorites on G. Borraska St'
      ),
    ],
  },
  {
    id: 'tiki-bar-bantayan',
    slug: 'tiki-bar-bantayan',
    name: 'Tiki Bar Bantayan',
    area: 'Santa Fe',
    address: 'A. Batobalonos St, Santa Fe (~55m from MJ Square)',
    category: 'Bars & Nightlife',
    lat: 11.1552157,
    lng: 123.8075702,
    rating: 4.0,
    reviewCount: '300',
    fee: 'Pay per order (Cash only)',
    feeShort: 'Cash only',
    hours: 'Open daily 7:00 AM – 11:00 PM',
    tagline: 'Open-air Hawaiian-themed bar/restaurant & inn with Saturday live music',
    description:
      'Festive open-air Hawaiian-themed resto-bar and inn just ~55m from MJ Square serving tropical cocktails, grilled seafood, pizza, and lively Saturday night live music (ideal for Sat, Jan 2!).',
    tips: [
      'Cash only—have bills ready for food and cocktail rounds.',
      'Saturday live music makes this a fun Day 2 (Sat, Jan 2) evening stop.',
      'Only a 6-minute walk from Kota Beach.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862ae29d22e4b:0xbbaaeb579c5f29f5?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1552157, 123.8075702),
    photos: [
      makePhoto(
        'tiki-bar-bantayan',
        'Bars & Nightlife',
        'Tiki Bar Bantayan — open-air island cocktails & Saturday live music'
      ),
    ],
  },
  {
    id: 'the-hungry-beach-co',
    slug: 'the-hungry-beach-co',
    name: 'The Hungry Beach Co.',
    area: 'Santa Fe',
    address: 'Saagundo St, near Kota Beach, Santa Fe',
    category: 'Food & Eats',
    lat: 11.1522686,
    lng: 123.8056657,
    rating: 4.5,
    reviewCount: '172',
    fee: 'Free entry (12+ stalls)',
    feeShort: 'Food park',
    hours: 'Open daily 8:00 AM – 1:00 AM',
    tagline: 'Beachfront food park with 12+ eateries, Balay Coffee, buko shakes & bar',
    description:
      'Breezy beachfront food park on Saagundo St steps from Kota Beach featuring 12+ food stalls, specialty cafes (including Balay Coffee), cold buko shakes, grilled seafood, and a seafront bar open past midnight.',
    tips: [
      'Only ~300 m (4 min walk) from Kota Beach—great when everyone in the group wants something different.',
      'Open early (8:00 AM) for beachside coffee and stays lively until 1:00 AM.',
      'Ideal casual sunset drink & dinner alternative to MJ Square.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a863812ebbc815:0x540104218daa8ee8?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1522686, 123.8056657),
    photos: [
      makePhoto(
        'the-hungry-beach-co',
        'Food & Eats',
        'The Hungry Beach Co. — beachfront food park & Balay Coffee near Kota Beach'
      ),
    ],
  },
  {
    id: 'abtanan-sa-isla',
    slug: 'abtanan-sa-isla',
    name: 'Abtanan sa Isla (AbtananSaIsla)',
    area: 'Santa Fe',
    address: 'Saagundo St (The Hungry Beach Co. area), Poblacion, Santa Fe',
    category: 'Food & Eats',
    lat: 11.15235,
    lng: 123.80582,
    fee: '₱200–₱400/dish (affordable seafood & grill)',
    feeShort: '₱200–₱400/dish',
    hours: 'Mon–Thu 11:00 AM – 9:00 PM; Fri–Sun 11:00 AM – 11:00 PM',
    tagline: 'Cozy beachfront Filipino eatery — garlic butter seafood broil, baked scallops & grilled squid',
    description:
      'Beloved open-air coastal eatery along Saagundo St near Kota Beach and The Hungry Beach Co. serving generous, budget-friendly Filipino comfort food, spicy mixed seafood broil, cheesy baked scallops, and grilled pusit with occasional acoustic live music.',
    tips: [
      'Great value for groups—order garlic butter seafood broil, cheesy scallops, and grilled squid to share.',
      'Open late until 11:00 PM on Fri–Sun, only a 4-minute walk from Kota Beach.',
      'Bring cash as a backup for casual open-air stalls along Saagundo St.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=AbtananSaIsla+Saagundo+St+Santa+Fe+Bantayan+Cebu',
    refFromKota: calcRefFromKota(11.15235, 123.80582),
    photos: [
      makePhoto(
        'abtanan-sa-isla',
        'Food & Eats',
        'Abtanan sa Isla — open-air beachfront seafood & Filipino grill in Santa Fe'
      ),
    ],
  },
  {
    id: 'thai-phoon',
    slug: 'thai-phoon',
    name: 'Thai~Phoon',
    area: 'Santa Fe',
    address: 'F. Roska St, Talisay, Santa Fe',
    category: 'Food & Eats',
    lat: 11.1569396,
    lng: 123.8072367,
    rating: 4.7,
    reviewCount: '446',
    fee: 'Mid-range Thai dining',
    feeShort: 'Thai dining',
    hours: 'Mon, Wed–Thu 11 AM–9 PM; Fri–Sun 11 AM–10 PM (Closed Tue)',
    tagline: 'Popular modern Thai — pineapple fried rice, pad thai, curries & mango sticky rice',
    description:
      'One of Santa Fe’s highest-rated restaurants (4.7★) serving vibrant, authentic Thai dishes including pineapple fried rice, pad thai, red/green curries, and sweet mango sticky rice.',
    tips: [
      'Open all 3 days of your Jan 1–3 (Fri–Sun) trip from 11:00 AM to 10:00 PM (closed Tuesdays).',
      'Share curries, pad thai, and pineapple fried rice family-style for 6.',
      'Just a short walk north of MJ Square along F. Roska St.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a8634be25da30f:0x9e9f9e0257afb13e?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1569396, 123.8072367),
    photos: [
      makePhoto(
        'thai-phoon',
        'Food & Eats',
        'Thai~Phoon — modern Thai curries, pad thai & mango sticky rice'
      ),
    ],
  },

  // --- Cafes & Bantayan Town Center Eats ---
  {
    id: 'everyday-sunday-cafe',
    slug: 'everyday-sunday-cafe',
    name: 'Everyday Sunday Cafe',
    area: 'Santa Fe',
    address: 'C. Batiancila St, Santa Fe',
    category: 'Cafes',
    lat: 11.1550568,
    lng: 123.8053798,
    rating: 4.7,
    reviewCount: '170',
    fee: 'Cafe brunch (Cards accepted)',
    feeShort: 'Accepts cards',
    hours: 'Mon, Thu–Sun 7 AM–8 PM; Tue–Wed 7 AM–2 PM',
    tagline: 'Beloved brunch cafe — homemade bread, chorizo bungkag, bagels & unli coffee',
    description:
      'Sunny, top-rated (4.7★) Santa Fe brunch cafe famous for fresh homemade bread, Bantayan chorizo bungkag plates, toasted bagels, and unlimited brewed coffee—and one of the rare spots in town that accepts credit/debit cards.',
    tips: [
      'Accepts cards—helpful if you want to conserve cash for markets and trikes.',
      'Open 7:00 AM–8:00 PM throughout Fri–Sun (Jan 1–3).',
      'Easy ~6-minute walk from Kota Beach or MJ Square.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a8890064da5601:0x9ab4dac8c4c2787b?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1550568, 123.8053798),
    photos: [
      makePhoto(
        'everyday-sunday-cafe',
        'Cafes',
        'Everyday Sunday Cafe — homemade bread, bagels & unlimited brewed coffee'
      ),
    ],
  },
  {
    id: 'kermits-cafe-and-pastry',
    slug: 'kermits-cafe-and-pastry',
    name: "Kermit's Cafe and Pastry",
    area: 'Bantayan Center',
    address: 'B. Rodrigues St, Bantayan (~5 min walk off plaza)',
    category: 'Cafes',
    lat: 11.167487,
    lng: 123.7182377,
    rating: 4.4,
    reviewCount: '430',
    fee: '~₱95–₱100/cake slice (Cash only)',
    feeShort: '₱95–₱100',
    hours: 'Open daily 9:00 AM – 9:00 PM',
    tagline: 'Bantayan town favorite for affordable cakes, pastries & cooling halo-halo',
    description:
      'A beloved Bantayan Town institution just a 5-minute walk from St. Peter Parish & Town Plaza, famous for delicious, ultra-affordable cake slices (~₱95–₱100), fresh pastries, and icy halo-halo.',
    tips: [
      'Cash only—bring small bills.',
      'Perfect Day 2 afternoon merienda stop right alongside St. Peter Parish & Bantayan Plaza.',
      'Great air-conditioned breather after exploring Omagieca Mangrove Garden.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a888a58adf41c5:0xc1fa84e66e15d5af?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.167487, 123.7182377),
    photos: [
      makePhoto(
        'kermits-cafe-and-pastry',
        'Cafes',
        "Kermit's Cafe and Pastry — affordable cakes, pastries & halo-halo in Bantayan Center"
      ),
    ],
  },
  {
    id: 'diegos-kitchen',
    slug: 'diegos-kitchen',
    name: "Diego's Kitchen",
    area: 'Bantayan Center',
    address: '703 Rizal Ave, Bantayan Town Center',
    category: 'Food & Eats',
    lat: 11.1690889,
    lng: 123.7236206,
    rating: 4.2,
    reviewCount: '121',
    fee: 'Family-style Filipino dining',
    feeShort: 'Filipino eats',
    hours: 'Open daily 10:00 AM – 8:30 PM (confirm locally)',
    tagline: 'Bantayan Town Filipino & seafood dining — sisig, tuna sinigang & crispy pata',
    description:
      'Classic Bantayan Town Center Filipino & seafood restaurant along Rizal Ave serving crowd-pleasers for groups: sizzling pork sisig, tuna belly sinigang, crispy pata, and freshly grilled local fish.',
    tips: [
      'Confirm opening hours locally (typically ~10:00 AM–8:30 PM).',
      'Great early dinner stop in Bantayan Center on Day 2 before riding back to Santa Fe.',
      'Generous sharing portions fit a group of 6 well.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a889131d25c725:0x5163ada27cb0608c?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1690889, 123.7236206),
    photos: [
      makePhoto(
        'diegos-kitchen',
        'Food & Eats',
        "Diego's Kitchen — crispy pata, tuna belly sinigang & sizzling sisig"
      ),
    ],
  },

  // --- Resorts (Santa Fe) ---
  {
    id: 'kota-beach-resort',
    slug: 'kota-beach-resort',
    name: 'Kota Beach Resort',
    area: 'Santa Fe',
    address: 'F. Duarte St, Poblacion, Santa Fe',
    category: 'Resorts',
    lat: 11.1519891,
    lng: 123.8080014,
    rating: 4.4,
    reviewCount: '2,400+',
    fee: 'Resort stay / casual dining',
    feeShort: 'Sandbar resort',
    hours: 'Open daily 8:00 AM – 9:00 PM',
    tagline: 'Iconic beachfront cottage resort right on Kota Beach’s famous sandbar',
    description:
      'Bantayan’s most recognizable beachfront cottage resort sitting directly on the Kota Beach sandbar, featuring native-style cottages, beachfront loungers, and a casual Filipino restaurant & bar.',
    tips: [
      'Verify official booking channels only—beware of fake Facebook pages asking for personal GCash deposits.',
      'Even if staying elsewhere, the casual beachfront restaurant & bar is open daily 8 AM–9 PM.',
      'Prime spot for sunrise and golden-hour sandbar walks.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862b0071400b3:0x9e551b4960a750ca?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1519891, 123.8080014),
    photos: [
      makePhoto(
        'kota-beach-resort',
        'Resorts',
        'Kota Beach Resort — iconic beachfront cottages right on the sandbar'
      ),
    ],
  },
  {
    id: 'amihan-beach-cabanas',
    slug: 'amihan-beach-cabanas',
    name: 'Amihan Beach Cabanas',
    area: 'Santa Fe',
    address: 'A. Batobalonos St, Poblacion, Santa Fe',
    category: 'Resorts',
    lat: 11.15605,
    lng: 123.80819,
    rating: 4.2,
    reviewCount: '684',
    fee: 'Resort stay / resto-bar',
    feeShort: 'Beach cabanas',
    hours: 'Open 24 hours',
    tagline: 'Bamboo beachfront cabanas with sunrise views, rooftop lounge & kitesurfing',
    description:
      'Breezy bamboo-style beachfront cabanas right along Santa Fe’s sunrise shoreline, complete with a panoramic rooftop lounge, in-house restaurant/bar, and kitesurfing center (active during NE Amihan season!).',
    tips: [
      'Great location just a 2-minute walk from MJ Square and AYO CAFE.',
      'January is prime NE Amihan wind season—watch kitesurfers launch right offshore.',
      'Check out the rooftop lounge for breezy evening drinks.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862b1e7b17e43:0xb6fdbf8f6e2344bf?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.15605, 123.80819),
    photos: [
      makePhoto(
        'amihan-beach-cabanas',
        'Resorts',
        'Amihan Beach Cabanas — bamboo beachfront cabanas & rooftop lounge'
      ),
    ],
  },
  {
    id: 'ogtong-cave-resort',
    slug: 'ogtong-cave-resort',
    name: 'Ogtong Cave Resort',
    area: 'Santa Fe',
    address: 'Santa Fe–Hagnaya Rd, Brgy. Pooc, Santa Fe',
    category: 'Resorts',
    lat: 11.1501692,
    lng: 123.7940152,
    rating: 4.1,
    reviewCount: '1,300+',
    fee: 'Resort stay / day-use (call ahead)',
    feeShort: 'Call ahead',
    hours: 'Open 24 hours (Resort)',
    tagline: 'Beachfront resort with pool (NOTE: Ogtong Cave closed post-Sept 2025 quake)',
    description:
      'Long-standing Santa Fe beachfront resort with landscaped grounds and swimming pool. Note that Ogtong Cave itself closed after the Sept 2025 earthquake rockfalls—call 0932 433 6282 before visiting.',
    tips: [
      'WARNING: Ogtong Cave itself closed post-Sept 2025 earthquake—call 0932 433 6282 to confirm resort & day-use status before heading over.',
      'Only ~1.8 km west of Kota Beach along the coastal road toward Sandira Beach.',
      'If swimming in a secluded cove is the priority, continue 10 minutes west to Sandira Beach.',
    ],
    warningBadge:
      'WARNING: Ogtong Cave closed post-Sept 2025 earthquake — call 0932 433 6282 before visiting',
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a8881dc9f4faed:0x4c2f1343e5da46e5?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1501692, 123.7940152),
    photos: [
      makePhoto(
        'ogtong-cave-resort',
        'Resorts',
        'Ogtong Cave Resort — beachfront resort & pool (cave closed post-2025 quake)'
      ),
    ],
  },
  {
    id: 'anika-island-resort',
    slug: 'anika-island-resort',
    name: 'Anika Island Resort',
    area: 'Santa Fe',
    address: 'F. Roska St, Brgy. Okoy, Santa Fe',
    category: 'Resorts',
    lat: 11.1691946,
    lng: 123.8034434,
    rating: 4.3,
    reviewCount: '1,100+',
    fee: 'Day-use ₱888/pax consumable (8 AM–8 PM)',
    feeShort: '₱888 day-use',
    hours: 'Reception 6:00 AM – 10:00 PM (verify Sat–Sun walk-in)',
    tagline: 'Beachfront resort ~5 min from port with pool & Chloe’s Restaurant',
    description:
      'Well-kept beachfront resort ~5 minutes from Santa Fe Port featuring a swimming pool, white-sand frontage, and Chloe’s Restaurant. Offers a ₱888/pax consumable day-use pass (8 AM–8 PM).',
    tips: [
      'Verify Sat–Sun / holiday walk-in day-use availability first at 0917 328 4898.',
      'Super convenient for Day 1 arrival or Day 3 checkout since it’s ~5 minutes from Santa Fe Port.',
      '₱888/pax day-use is consumable at Chloe’s Restaurant.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a87d5115ca4959:0xe37996b85b0ade88?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1691946, 123.8034434),
    photos: [
      makePhoto(
        'anika-island-resort',
        'Resorts',
        "Anika Island Resort — beachfront pool & Chloe's Restaurant near Santa Fe Port"
      ),
    ],
  },
  {
    id: 'santa-fe-beach-club',
    slug: 'santa-fe-beach-club',
    name: 'Santa Fe Beach Club',
    area: 'Santa Fe',
    address: 'Pantalan, Brgy. Talisay, Santa Fe',
    category: 'Resorts',
    lat: 11.167113,
    lng: 123.805453,
    rating: 4.2,
    reviewCount: '609',
    fee: '₱100 walk-in beach access (no pool)',
    feeShort: '₱100 walk-in',
    hours: 'Open 24 hours',
    tagline: 'White-sand beachfront resort near Santa Fe Port with restaurant & kayaks',
    description:
      'Classic white-sand beachfront resort steps from Santa Fe Port with calm turquoise water, an open-air restaurant, kayak rentals, and affordable ₱100 walk-in beach access (no swimming pool).',
    tips: [
      'Handy final swim or lunch spot right next to Santa Fe Port before catching your Sunday afternoon ferry.',
      'Walk-in beach access is only ₱100/head (note: no pool).',
      'Kayaks are available on site when morning seas are calm.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a87d5228e5fbdd:0x4038cf5331855e76?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.167113, 123.805453),
    photos: [
      makePhoto(
        'santa-fe-beach-club',
        'Resorts',
        'Santa Fe Beach Club — white-sand beachfront & kayaks near Santa Fe Port'
      ),
    ],
  },
  {
    id: 'la-playa-estrella-beach-resort',
    slug: 'la-playa-estrella-beach-resort',
    name: 'La Playa Estrella Beach Resort',
    area: 'Santa Fe',
    address: 'C. Batiancila St, Brgy. Pooc, Santa Fe',
    category: 'Resorts',
    lat: 11.152013,
    lng: 123.797641,
    rating: 4.0,
    reviewCount: '569',
    fee: 'Resort stay / beachfront dining (no pool)',
    feeShort: 'Beach resort',
    hours: 'Open 24 hours',
    tagline: 'Uncrowded Pooc beachfront resort with restaurant/bar & weekend BBQ',
    description:
      'Relaxed, uncrowded beachfront resort along Brgy. Pooc offering wide sandy views, an in-house restaurant/bar, and weekend BBQ nights (note: strict no-outside-food policy and no pool).',
    tips: [
      'Strict no-outside-food policy—plan to order from their restaurant/bar or weekend BBQ.',
      'Quieter stretch of sand west of Sugar Beach (~1.4 km from Kota Beach).',
      'Note: Beachfront swimming only (no swimming pool).',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862a77a22a381:0xa4e85f7289b86971?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.152013, 123.797641),
    photos: [
      makePhoto(
        'la-playa-estrella-beach-resort',
        'Resorts',
        'La Playa Estrella Beach Resort — uncrowded Pooc beachfront & weekend BBQ'
      ),
    ],
  },
  {
    id: 'marlins-beach-resort',
    slug: 'marlins-beach-resort',
    name: 'Marlins Beach Resort',
    area: 'Santa Fe',
    address: 'F. Roska St, Talisay, Santa Fe',
    category: 'Resorts',
    lat: 11.155288,
    lng: 123.808484,
    rating: 4.3,
    reviewCount: '405',
    fee: 'Resort stay / 2 restaurants (no pool)',
    feeShort: 'Seafront resort',
    hours: 'Front desk & dining ~6:00 AM – 9:00 PM (confirm directly)',
    tagline: 'Relaxed seafront resort with 2 restaurants & beachside bar near Santa Fe center',
    description:
      'Easygoing seafront resort along Santa Fe’s main eastern beach featuring two restaurants, a breezy beachside bar, and walkable proximity to MJ Square and central Santa Fe dining (no pool).',
    tips: [
      'Confirm dining hours and room availability directly—especially for the Jan 1–3 holiday weekend.',
      'Super walkable: ~450 m from Kota Beach and ~2 min from MJ Square.',
      'Great sunrise seafront setting right on the sand.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862b1ce5abda7:0x32f8ecde3c7470ce?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.155288, 123.808484),
    photos: [
      makePhoto(
        'marlins-beach-resort',
        'Resorts',
        'Marlins Beach Resort — seafront rooms, restaurants & beachside bar'
      ),
    ],
  },
  {
    id: 'kandugyap-house-by-the-sea',
    slug: 'kandugyap-house-by-the-sea',
    name: 'Kandugyap House by the Sea',
    area: 'Santa Fe',
    address: 'Tourist Rd, Brgy. Pooc, Santa Fe',
    category: 'Resorts',
    lat: 11.146962,
    lng: 123.786891,
    rating: 4.8,
    reviewCount: '371',
    fee: 'Boutique 3-room coastal B&B',
    feeShort: '4.8★ B&B',
    hours: 'Front desk ~9:00 AM – 8:00 PM',
    tagline: 'Quiet 3-room coastal B&B with pool & private beach access (top-rated 4.8★)',
    description:
      'Serene, top-rated (4.8★) 3-room coastal bed-and-breakfast in Brgy. Pooc with an ocean-view swimming pool and private beach access—an intimate fit if your group of 6 books all 3 rooms.',
    tips: [
      'Motorbike/scooter rental strongly recommended—located ~3 km west of Santa Fe town center.',
      'With only 3 rooms, book well ahead for holiday dates (and verify official contact channels).',
      'Right on the way toward Sandira Beach and Omagieca Mangrove Garden.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a88818411421f3:0x73859db618ed0224?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.146962, 123.786891),
    photos: [
      makePhoto(
        'kandugyap-house-by-the-sea',
        'Resorts',
        'Kandugyap House by the Sea — quiet 3-room coastal B&B with pool'
      ),
    ],
  },
  {
    id: 'jellys-haven-resort',
    slug: 'jellys-haven-resort',
    name: "Jelly's Haven Resort",
    area: 'Santa Fe',
    address: 'C. Batiancila St, Brgy. Pooc, Santa Fe',
    category: 'Resorts',
    lat: 11.151787,
    lng: 123.796547,
    rating: 4.3,
    reviewCount: '341',
    fee: 'Resort stay / kayak & SUP rentals',
    feeShort: 'Beach resort',
    hours: 'Open daily 6:00 AM – 12:00 AM',
    tagline: 'Uncrowded beachfront resort with private beach, kayak/SUP & resto-bar',
    description:
      'Peaceful, uncrowded beachfront resort in Brgy. Pooc featuring a clean private beach stretch, kayak and stand-up paddleboard rentals, and a full restaurant/bar open from 6:00 AM until midnight.',
    tips: [
      'Great spot for morning kayaking or stand-up paddleboarding when waters are glassy.',
      '~1.5 km west of Kota Beach—easy 5-minute trike or scooter hop to MJ Square.',
      'Restaurant and bar stay open until midnight.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862a606dfc125:0xbddb709f878ebb37?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.151787, 123.796547),
    photos: [
      makePhoto(
        'jellys-haven-resort',
        'Resorts',
        "Jelly's Haven Resort — private beachfront, kayaks & paddleboards"
      ),
    ],
  },
  {
    id: 'beach-placid-resort',
    slug: 'beach-placid-resort',
    name: 'Beach Placid Resort and Restaurant',
    area: 'Santa Fe',
    address: 'F. Roska St, Brgy. Okoy/Talisay, Santa Fe',
    category: 'Resorts',
    lat: 11.169063,
    lng: 123.804047,
    rating: 3.7,
    reviewCount: '269',
    fee: 'Budget-friendly beachfront stay',
    feeShort: 'Budget resort',
    hours: 'Open 24 hours',
    tagline: 'Budget-friendly white-sand beachfront resort with free port pickup',
    description:
      'Wallet-friendly white-sand beachfront resort near Santa Fe Port with an open-air restaurant/bar and complimentary port pickup—a practical budget base for groups of 6.',
    tips: [
      'Coordinate your Jan 1 ferry arrival time in advance to avail of the free Santa Fe Port pickup.',
      'Located ~2.4 km north of Kota Beach—rent scooters or take a quick trike into MJ Square.',
      'Simple, laid-back beachfront stay with open-air dining.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a87d510fb315ef:0x255cd00a9b7c9f2a?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.169063, 123.804047),
    photos: [
      makePhoto(
        'beach-placid-resort',
        'Resorts',
        'Beach Placid Resort and Restaurant — budget white-sand beachfront stay'
      ),
    ],
  },
  {
    id: 'hoyohoy-villas',
    slug: 'hoyohoy-villas',
    name: 'Hoyohoy Villas',
    area: 'Santa Fe',
    address: 'F. Roska St, Talisay, Santa Fe (~1.1 km from port)',
    category: 'Resorts',
    lat: 11.1622488,
    lng: 123.8055365,
    rating: 4.0,
    reviewCount: '145',
    fee: 'Boutique beachfront villas',
    feeShort: 'Boutique villas',
    hours: 'Open 24 hours',
    tagline: 'Quiet boutique beachfront resort (~1.1 km from port) with pool & Simoy resto',
    description:
      'Tranquil boutique beachfront villa resort in Talisay (~1.1 km from Santa Fe Port) offering spacious villas, a serene swimming pool, private beach access, and in-house dining at Simoy Restaurant.',
    tips: [
      'Sits conveniently halfway between Santa Fe Port (~1.1 km) and MJ Square (~1 km).',
      'Great mid-range option if your group wants both a swimming pool and quiet private beach access.',
      'Try Simoy Restaurant on site for a relaxed beachfront meal.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862ad2ee00701:0x312354a97dba5360?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.1622488, 123.8055365),
    photos: [
      makePhoto(
        'hoyohoy-villas',
        'Resorts',
        'Hoyohoy Villas — quiet boutique beachfront villas, pool & Simoy restaurant'
      ),
    ],
  },

  // --- Market & Nature Park ---
  {
    id: 'sta-fe-public-market',
    slug: 'sta-fe-public-market',
    name: 'Sta. Fe Public Market',
    area: 'Santa Fe',
    address: 'F. Duarte St, Poblacion, Santa Fe',
    category: 'Markets',
    lat: 11.154513,
    lng: 123.806641,
    rating: 4.1,
    reviewCount: '236',
    fee: 'Free entry (Cash only)',
    feeShort: 'Cash only',
    hours: 'Open daily 5:30 AM – 11:00 PM',
    tagline: 'Local wet/dry market for fresh seafood, danggit, produce & ihaw-ihawan',
    description:
      'Santa Fe’s walkable community wet and dry market along F. Duarte St—great for grabbing fresh fruit, drinking water/snacks before Virgin Island, budget carinderia/ihaw-ihawan meals, and last-minute danggit.',
    tips: [
      'Cash only—bring ₱20s, ₱50s, and ₱100s.',
      'Only ~350 m from Kota Beach—handy on Day 2 morning (opens 5:30 AM) to buy water & snacks before your 8:00 AM Virgin Island boat.',
      'For bigger bulk dried fish pasalubong, Bantayan Dried Fish Market in Bantayan Center usually has wider selection.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a862afc94ded8b:0xc95ea5430359d07f?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.154513, 123.806641),
    photos: [
      makePhoto(
        'sta-fe-public-market',
        'Markets',
        'Sta. Fe Public Market — fresh seafood, produce & budget ihaw-ihawan stalls'
      ),
    ],
  },
  {
    id: 'bantayan-island-nature-park',
    slug: 'bantayan-island-nature-park',
    name: 'Bantayan Island Nature Park and Resort',
    area: 'Bantayan Center',
    address: 'Brgy. Tamiao, Bantayan (~7 km NE of Bantayan Center)',
    category: 'Nature & Culture',
    lat: 11.21313,
    lng: 123.76661,
    rating: 4.1,
    reviewCount: '328',
    fee: 'Day-use ~₱250/pax',
    feeShort: '~₱250/pax',
    hours: 'Open daily 8:00 AM – 10:00 PM',
    tagline: 'Cliffside eco-resort with large pool, mini zoo & Sto. Niño Cave Pool',
    description:
      'Scenic cliffside eco-resort in Brgy. Tamiao (~7 km NE of Bantayan town center, ~20 min from Santa Fe) featuring a large cliff-view swimming pool (day-use ~₱250/pax), mini zoo, and the Sto. Niño Cave Pool.',
    tips: [
      'WARNING: Call 0917 710 1865 before visiting to verify Sto. Niño Cave Pool and cliff-step access after the Sept 2025 earthquake.',
      'About ~20 minutes by scooter or trike from Santa Fe; easy add-on if your group rents scooters on Day 2.',
      'Day-use is ~₱250/pax—bring swimwear, water, and mosquito repellent.',
    ],
    warningBadge:
      'WARNING: Call 0917 710 1865 to verify cave pool / cliff-step status after the Sept 2025 earthquake',
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a887a21e92c68f:0x8155871046d02801?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.21313, 123.76661),
    photos: [
      makePhoto(
        'bantayan-island-nature-park',
        'Nature & Culture',
        'Bantayan Island Nature Park and Resort — cliffside pool, mini zoo & cave pool'
      ),
    ],
  },
  {
    id: 'the-ruins',
    slug: 'the-ruins',
    name: 'The Ruins (German Ruins)',
    area: 'Santa Fe',
    address:
      'Brgy. Pooc, Santa Fe (Tourist Rd, between Ogtong Cave Resort & Kandugyap)',
    category: 'Nature & Culture',
    lat: 11.149063,
    lng: 123.793047,
    rating: 4.1,
    reviewCount: '871',
    fee: 'Free entry',
    feeShort: 'Free',
    hours: 'Open 24 hours',
    tagline:
      'Unfinished cliffside concrete structure overlooking clear coastal waters',
    description:
      'Unfinished cliffside concrete structure along Santa Fe–Bantayan Tourist Road (between Ogtong Cave Resort and Kandugyap House by the Sea) overlooking clear turquoise coastal waters—popular for quick sightseeing and sunset photography.',
    tips: [
      'Sightseeing and photography only—swimming and cliff diving are strictly prohibited due to safety concerns.',
      'Quick 15-minute photo stop right along the Day 2 coastal route on the way to Sandira Beach.',
      'Watch your footing near uneven concrete edges and cliff drops, especially in breezy Amihan gusts.',
    ],
    warningBadge:
      'WARNING: Swimming and cliff diving are prohibited here due to safety concerns (sightseeing and photos only)',
    googleMapsUrl:
      'https://www.google.com/maps/place//data=!4m2!3m1!1s0x33a889a4b31ad157:0xb5d03391b9519a53?entry=gemini&utm_source=gemini&utm_campaign=gem-default',
    refFromKota: calcRefFromKota(11.149063, 123.793047),
    photos: [
      makePhoto(
        'the-ruins',
        'Nature & Culture',
        'The Ruins (German Ruins) — cliffside coastal lookout & photo stop in Brgy. Pooc'
      ),
    ],
  },

  // ======================== MADRIDEJOS (LAWIS — NORTH BANTAYAN) ========================
  {
    id: 'madridejos-kota-park',
    slug: 'madridejos-kota-park',
    name: 'Kota Park & Spanish Fort (Madridejos)',
    area: 'Madridejos',
    address: 'Mangubat St, Brgy. Mancilang / Talangnan, Madridejos, Cebu',
    category: 'Nature & Culture',
    lat: 11.299416,
    lng: 123.730004,
    rating: 4.5,
    reviewCount: '1,400+',
    fee: 'Free entry (small ₱20–₱30 parking / cottage fee)',
    feeShort: 'Free',
    hours: 'Open daily 5:00 AM–9:00 PM',
    tagline:
      '1790s Spanish stone fort ruins & iconic wooden sunset boardwalk over shallow turquoise waters',
    description:
      'The northern crown jewel of Bantayan Island in Madridejos (Lawis). Home to the historic coral-stone Presidio de Lawis fort ruins built in the 1790s and a long wooden boardwalk extending into the Visayan Sea—widely considered the best sunset viewpoint on the entire island.',
    tips: [
      'Arrive by 4:45 PM for golden hour along the wooden boardwalk—sunset faces directly over the water.',
      '~35–45 min scenic scooter ride north from Santa Fe along Bantayan–Madridejos Road.',
      'Bring small cash for snacks, parking, and Lawisanon Café right beside the park.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Kota+Park+Madridejos+Bantayan+Cebu',
    refFromKota: calcRefFromKota(11.299416, 123.730004),
    photos: [
      makePhoto(
        'madridejos-kota-park',
        'Nature & Culture',
        'Kota Park & Spanish Fort — iconic boardwalk & sunset landmark in Madridejos'
      ),
    ],
  },
  {
    id: 'lawisanon-cafe-madridejos',
    slug: 'lawisanon-cafe-madridejos',
    name: 'Lawisanon Café (Kota Park)',
    area: 'Madridejos',
    address: 'Kota Park Entrance, Mangubat St, Madridejos, Cebu',
    category: 'Cafes',
    lat: 11.29915,
    lng: 123.73035,
    fee: '₱80–₱220/order (coffee, cold drinks & snacks)',
    feeShort: '₱80–₱220',
    hours: 'Open daily 7:00 AM–8:00 PM',
    tagline:
      'Seaside café & refreshments right beside the Kota Park fort & boardwalk',
    description:
      'Municipal-run seaside café overlooking Kota Park in Madridejos—an easy pit stop for iced coffee, shakes, and light snacks while waiting for the famous Lawis sunset.',
    tips: [
      'Great rest stop right after the scooter or tricycle ride up from Santa Fe.',
      'Bring cash—digital payments can be unreliable in northern Bantayan.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Lawisanon+Cafe+Kota+Park+Madridejos+Cebu',
    refFromKota: calcRefFromKota(11.29915, 123.73035),
    photos: [
      makePhoto(
        'lawisanon-cafe-madridejos',
        'Cafes',
        'Lawisanon Café — coastal coffee & snacks at Kota Park, Madridejos'
      ),
    ],
  },
  {
    id: 'madridejos-fish-port',
    slug: 'madridejos-fish-port',
    name: 'Madridejos Public Market & Lawis Fish Port',
    area: 'Madridejos',
    address: 'Poblacion Coastal Rd, Madridejos, Cebu',
    category: 'Markets',
    lat: 11.295744,
    lng: 123.729154,
    fee: 'Free entry',
    feeShort: 'Free',
    hours: 'Open daily 4:30 AM–7:00 PM',
    tagline:
      'Bantayan’s northern fishing hub (“Little Alaska”) for wholesale dried fish & fresh morning catch',
    description:
      'Authentic coastal market and fish landing area in Madridejos (Lawis) supplying much of Cebu’s dried fish (danggit, pusit, tocino fish) and fresh morning seafood.',
    tips: [
      'Visit early morning (5:30–8:00 AM) to see boats unloading fresh catch and get the best dried-fish prices.',
      'Ask vendors to vacuum-pack or double-seal boxes if bringing dried fish home on the bus/van. Cash only.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Madridejos+Public+Market+Lawis+Fish+Port+Cebu',
    refFromKota: calcRefFromKota(11.295744, 123.729154),
    photos: [
      makePhoto(
        'madridejos-fish-port',
        'Markets',
        'Madridejos Public Market & Lawis Fish Port — fresh seafood & wholesale danggit'
      ),
    ],
  },
  {
    id: 'madridejos-parish-plaza',
    slug: 'madridejos-parish-plaza',
    name: 'Immaculate Conception Parish & Madridejos Plaza',
    area: 'Madridejos',
    address: 'J.D. Villacarlos St, Poblacion, Madridejos, Cebu',
    category: 'Nature & Culture',
    lat: 11.294504,
    lng: 123.731553,
    fee: 'Free entry',
    feeShort: 'Free',
    hours: 'Open daily 6:00 AM–8:00 PM',
    tagline:
      'Historic northern town parish church and breezy heritage plaza near Kota Park',
    description:
      'The peaceful civic and religious heart of Madridejos Poblacion, just a 5-minute walk south of Kota Park. Ideal for a quick heritage walk and local street snacks.',
    tips: [
      'Easy 2-minute scooter hop from Kota Park and Madridejos Public Market.',
      'Respect ongoing Masses and dress modestly when stepping inside the church grounds.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Immaculate+Conception+Parish+Church+Madridejos+Cebu',
    refFromKota: calcRefFromKota(11.294504, 123.731553),
    photos: [
      makePhoto(
        'madridejos-parish-plaza',
        'Nature & Culture',
        'Immaculate Conception Parish & Madridejos Town Plaza'
      ),
    ],
  },
  {
    id: 'maalat-baywalk',
    slug: 'maalat-baywalk',
    name: 'Maalat Baywalk',
    area: 'Madridejos',
    address: 'Brgy. Maalat, Madridejos, Cebu (West Coast)',
    category: 'Beaches',
    lat: 11.26847,
    lng: 123.724251,
    fee: 'Free entry',
    feeShort: 'Free',
    hours: 'Open 24 hours',
    tagline:
      'Quiet western shoreline baywalk in Madridejos for sea breezes & uncrowded sunset views',
    description:
      'Relaxed local coastal baywalk along Barangay Maalat on the west side of Madridejos—quiet, authentic fishing-village views and golden-hour ocean panoramas away from tourist crowds.',
    tips: [
      'Quick scenic detour off Bantayan–Madridejos Road on your way up to Kota Park.',
      'Best around 4:30–6:00 PM when the western sun drops toward the Visayan Sea.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Maalat+Baywalk+Madridejos+Cebu',
    refFromKota: calcRefFromKota(11.26847, 123.724251),
    photos: [
      makePhoto(
        'maalat-baywalk',
        'Beaches',
        'Maalat Baywalk — tranquil west-coast promenade in Madridejos'
      ),
    ],
  },
  {
    id: 'masters-inn-madridejos',
    slug: 'masters-inn-madridejos',
    name: "Master's Inn & Restaurant",
    area: 'Madridejos',
    address: 'Poblacion, Madridejos, Cebu (near Kota Park)',
    category: 'Resorts',
    lat: 11.292688,
    lng: 123.731262,
    fee: 'Rooms & casual dining (confirm rates directly)',
    feeShort: 'Inn & Dining',
    hours: 'Open 24 hours (Inn); dining daytime–evening',
    tagline:
      'Laid-back northern Bantayan guesthouse & restaurant close to Kota Park',
    description:
      'Convenient Madridejos Poblacion inn and casual restaurant—a quiet base for travelers who want to stay near Kota Park and explore northern Bantayan at sunrise.',
    tips: [
      'Walkable to Madridejos Town Plaza and ~3 min by scooter to Kota Park.',
      'Bring cash for meals and local incidentals.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Masters+Inn+and+Restaurant+Madridejos+Cebu',
    refFromKota: calcRefFromKota(11.292688, 123.731262),
    photos: [
      makePhoto(
        'masters-inn-madridejos',
        'Resorts',
        "Master's Inn & Restaurant — quiet northern stay in Madridejos"
      ),
    ],
  },

  // ======================== WIDER BANTAYAN & OFFSHORE ISLANDS ========================
  {
    id: 'hilantagaan-island',
    slug: 'hilantagaan-island',
    name: 'Hilantagaan Island',
    area: 'Offshore Santa Fe',
    address: 'Brgy. Hilantagaan, Santa Fe, Cebu (Offshore Island)',
    category: 'Beaches',
    lat: 11.2015,
    lng: 123.8199,
    rating: 4.5,
    reviewCount: '310',
    fee: 'Free island entry · add-on stop on private Virgin Island boat (~₱300–₱500 extra boat fee)',
    feeShort: 'Free + boat',
    hours: 'Daylight boat tours (8:00 AM–4:00 PM)',
    tagline:
      'Authentic offshore fishing island & snorkeling cove often paired with Virgin Island',
    description:
      'Inhabited offshore island barangay east of Santa Fe featuring clear snorkeling reefs, calm sandy coves, and a welcoming local fishing community—popular as a second stop on a half-day Virgin Island boat charter.',
    tips: [
      'Ask your Santa Fe boatman to bundle Hilantagaan Island + Virgin Island in one morning trip before the afternoon Amihan chop picks up.',
      'Unlike Virgin Island, there is usually no separate island entrance fee—bring cash for fresh buko or snacks from village stores.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Hilantagaan+Island+Santa+Fe+Cebu',
    refFromKota: {
      distanceKm: 6.1,
      label: '6.1 km by sea',
      mode: 'boat',
      durationText: '~25 min boat',
    },
    photos: [
      makePhoto(
        'hilantagaan-island',
        'Beaches',
        'Hilantagaan Island — clear snorkeling reefs & coastal village off Santa Fe'
      ),
    ],
  },
  {
    id: 'baigad-lagoon-beach',
    slug: 'baigad-lagoon-beach',
    name: 'Baigad Lagoon Beach',
    area: 'Bantayan Center',
    address: 'Brgy. Baigad, Bantayan, Cebu (Access via Baigad Health Center boat point)',
    category: 'Beaches',
    lat: 11.1829,
    lng: 123.7875,
    rating: 4.5,
    reviewCount: '420',
    fee: '₱250/pax entrance (₱150 Senior/PWD/Local) + ₱150/pax RT pumpboat ride',
    feeShort: '₱250 + boat',
    hours: 'Open daily 7:30 AM–5:00 PM',
    tagline:
      'Calm turquoise sand-spit lagoon tucked on Bantayan’s scenic northeast coast',
    description:
      'Sheltered emerald-and-turquoise lagoon beach in Barangay Baigad (also called Balidbid Lagoon) famous for glassy shallow water, hanging swings, and chill beachfront lounging—reached by a quick 5-minute pumpboat from the Baigad access point or low-tide walk.',
    tips: [
      'Head to the Brgy. Baigad Health Center boat jump-off (~15 min north of Santa Fe by scooter) for the ₱150 RT pumpboat crossing.',
      'Pair your visit with drinks or lunch right next door at Liquido by the C.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Baigad+Lagoon+Beach+Bantayan+Cebu',
    refFromKota: calcRefFromKota(11.1829, 123.7875),
    photos: [
      makePhoto(
        'baigad-lagoon-beach',
        'Beaches',
        'Baigad Lagoon Beach — calm turquoise sand-spit lagoon in Brgy. Baigad'
      ),
    ],
  },
  {
    id: 'liquido-by-the-c',
    slug: 'liquido-by-the-c',
    name: 'Liquido by the C',
    area: 'Bantayan Center',
    address: 'Baigad Lagoon Beachfront, Brgy. Baigad, Bantayan, Cebu',
    category: 'Bars & Nightlife',
    lat: 11.182537,
    lng: 123.787172,
    rating: 4.5,
    reviewCount: '115',
    fee: 'Pay per order (cocktails, shakes & beach bites; Baigad boat transfer may apply)',
    feeShort: 'Bar & Eats',
    hours: 'Open daily 7:30 AM–11:00 PM',
    tagline:
      'Daytime-to-sunset beachfront lagoon bar & restaurant (sister spot of Santa Fe’s Liquido)',
    description:
      'Breezy seaside sister bar of MJ Square’s Liquido, set directly on the sands of Baigad Lagoon—great for chilled cocktails, coffee, and sunset music right by the water.',
    tips: [
      'Accessible via the Baigad pumpboat crossing or beachfront walk during low tide.',
      'Bring cash for both drinks and the short boat shuttle back to the main road.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Liquido+by+the+C+Baigad+Bantayan+Cebu',
    refFromKota: calcRefFromKota(11.182537, 123.787172),
    photos: [
      makePhoto(
        'liquido-by-the-c',
        'Bars & Nightlife',
        'Liquido by the C — beachfront lagoon cocktails & dining in Brgy. Baigad'
      ),
    ],
  },
  {
    id: 'colina-isla-de-bantayan',
    slug: 'colina-isla-de-bantayan',
    name: 'Colina Isla de Bantayan',
    area: 'Bantayan Center',
    address: 'Vito–Tamiao Rd, Brgy. Vito / Tamiao, Bantayan, Cebu',
    category: 'Nature & Culture',
    lat: 11.221931,
    lng: 123.75117,
    rating: 4.4,
    reviewCount: '190',
    fee: '~₱50/pax entrance (confirm locally)',
    feeShort: '~₱50',
    hours: 'Open daily 7:00 AM–6:00 PM',
    tagline:
      'Scenic northern hillside viewpoint & garden overlooking Bantayan’s green interior',
    description:
      'Elevated hilltop viewpoint along Vito–Tamiao Road in northern Bantayan—a refreshing countryside photo stop with panoramic island breezes on the scenic scooter loop toward Madridejos.',
    tips: [
      'Easy detour when riding north from Santa Fe / Tamiao toward Madridejos Kota Park.',
      'Best visited in the morning or late afternoon when light is soft and cooler.',
    ],
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Colina+Isla+de+Bantayan+Cebu',
    refFromKota: calcRefFromKota(11.221931, 123.75117),
    photos: [
      makePhoto(
        'colina-isla-de-bantayan',
        'Nature & Culture',
        'Colina Isla de Bantayan — northern hilltop viewpoint along Vito–Tamiao Rd'
      ),
    ],
  },
];

export const PLACES_BY_ID: Record<string, Place> = Object.fromEntries(
  PLACES.map((p) => [p.id, p])
);

export const PLACE_AREAS = [
  { id: 'All', label: 'Whole Island' },
  { id: 'Santa Fe', label: 'Santa Fe' },
  { id: 'Bantayan Center', label: 'Bantayan' },
  { id: 'Madridejos', label: 'Madridejos' },
  { id: 'Offshore Santa Fe', label: 'Offshore' },
] as const;

export const PLACE_CATEGORIES = [
  'All',
  'Beaches',
  'Food & Eats',
  'Cafes',
  'Bars & Nightlife',
  'Resorts',
  'Nature & Culture',
  'Markets',
] as const;
