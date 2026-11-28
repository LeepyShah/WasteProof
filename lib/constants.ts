import type { Giver, Taker, TakerType } from "./types";

// Plan §5: wet waste and ready compost are separate types.
// Addendum: old phones/radios (E-waste) and batteries are separate types, authorised recyclers only.
export const CATEGORIES = [
  "Wet / Organic",
  "Ready compost",
  "Dry Recyclable",
  "Plastic",
  "Paper & Cardboard",
  "Metal & Scrap",
  "Glass",
  "E-waste",
  "Batteries",
  "Textile & Fabric",
  "Reusable items",
] as const;

export const WET = "Wet / Organic";
/** Only takers marked as authorised e-waste recyclers may see or take these. */
export const RESTRICTED = ["E-waste", "Batteries"];

// Plan §2: one Taker role with a type chosen at registration; the type limits what they can take.
export const TAKER_TYPES: Record<TakerType, { label: string; who: string; allowed: string[] }> = {
  scrap: {
    label: "Scrap dealer / recycler",
    who: "Kabadiwala, recycler",
    allowed: ["Dry Recyclable", "Plastic", "Paper & Cardboard", "Metal & Scrap", "Glass", "E-waste", "Batteries"],
  },
  compost: { label: "Compost user", who: "Composting unit, nursery, farmer", allowed: ["Wet / Organic", "Ready compost"] },
  reuse: { label: "Reuse", who: "NGO or person who reuses old items", allowed: ["Textile & Fabric", "Reusable items"] },
};

export const SITE_TYPES = ["Society", "Hostel", "Hotel", "Complex", "Community", "Other"];

// Sample data shipped with the prototype. At runtime givers/takers live in the database;
// these only seed it. A missed day is a *scheduled pickup day* with no pickup (plan §4).
export const DEMO_GIVERS: Giver[] = [
  { id: "site-greenvalley", name: "Ramesh Iyer", title: "Facility Lead", org: "GreenValley Boys Hostel", type: "Hostel", area: "Koramangala, Bengaluru", address: "14, 5th Cross, Koramangala 4th Block, Bengaluru", pickup_days: [1, 2, 3, 4, 5, 6], lat: 12.9352, lng: 77.6245, demo: true },
  { id: "site-lotus", name: "Anita Desai", title: "Housekeeping Manager", org: "Lotus Bay Hotel", type: "Hotel", area: "Indiranagar, Bengaluru", address: "220, 100 Feet Road, Indiranagar, Bengaluru", pickup_days: [0, 1, 2, 3, 4, 5, 6], lat: 12.9719, lng: 77.6412, demo: true },
  { id: "site-sunrise", name: "Farhan Ali", title: "RWA Green Officer", org: "Sunrise Residency Society", type: "Society", area: "HSR Layout, Bengaluru", address: "Sector 2, 27th Main, HSR Layout, Bengaluru", pickup_days: [0, 1, 2, 3, 4, 5, 6], lat: 12.9116, lng: 77.6474, demo: true },
];

export const DEMO_TAKERS: Taker[] = [
  { id: "tk-cleanearth", name: "Priya Nair", title: "Operations Head", org: "CleanEarth Scrap Aggregators", type: TAKER_TYPES.scrap.label, taker_type: "scrap", ewaste_authorised: true, registration_no: "KA-EW-2291 (demo)", accepts: TAKER_TYPES.scrap.allowed, area: "Bommanahalli, Bengaluru", address: "Plot 7, Hosur Road Industrial Area, Bommanahalli", accepts_dropoff: true, lat: 12.9006, lng: 77.6185, demo: true },
  { id: "tk-mitti", name: "Suresh Gowda", title: "Farm Coordinator", org: "Mitti Compost Collective", type: TAKER_TYPES.compost.label, taker_type: "compost", ewaste_authorised: false, registration_no: "", accepts: TAKER_TYPES.compost.allowed, area: "Hoskote, Bengaluru Rural", address: "Mitti farm, Hoskote", accepts_dropoff: false, lat: 13.0707, lng: 77.7982, demo: true },
  { id: "tk-seva", name: "Meera Joseph", title: "Program Lead", org: "Seva Reuse Foundation", type: TAKER_TYPES.reuse.label, taker_type: "reuse", ewaste_authorised: false, registration_no: "NGO-BLR-0417 (demo)", accepts: TAKER_TYPES.reuse.allowed, area: "Jayanagar, Bengaluru", address: "Seva collection centre, 9th Block, Jayanagar", accepts_dropoff: true, lat: 12.923, lng: 77.5933, demo: true },
];

const u = (id: string) => `https://images.unsplash.com/${id}?crop=entropy&cs=srgb&fm=jpg&q=85&w=900`;

export const PHOTOS: Record<string, string> = {
  "Wet / Organic": u("photo-1760009449712-09befce78964"),
  "Ready compost": u("photo-1621460248083-6271cc4437a8"),
  "Dry Recyclable": u("photo-1595278069441-2cf29f8005a4"),
  Plastic: u("photo-1571727153934-b9e0059b7ab2"),
  "Paper & Cardboard": u("photo-1764529310915-f73129d29c22"),
  "Metal & Scrap": u("photo-1606337321936-02d1b1a4d5ef"),
  Glass: u("photo-1481761289552-381112059e05"),
  "E-waste": u("photo-1612965110667-4175024b0dcc"),
  Batteries: u("photo-1612965110667-4175024b0dcc"),
  "Textile & Fabric": u("photo-1604072374690-0e7d7bddd54e"),
  "Reusable items": u("photo-1730373451883-45a448eb9bfc"),
};

export const HERO = "https://images.unsplash.com/photo-1763315156830-07870b159121?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400";

// SWM Rules 2026: one bulk-generator criterion is ≥ 100 kg solid waste per day.
export const BULK_KG_PER_DAY = 100;
