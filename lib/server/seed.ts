import { PHOTOS, RESTRICTED, WET } from "../constants";
import { addDays, istDate, istInstant, weekday } from "../dates";
import type { Giver, Taker, WasteItem } from "../types";

// Deterministic RNG so the demo data looks the same on every fresh seed.
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOTES: Record<string, string[]> = {
  "Wet / Organic": ["Kitchen peels and leftover cooked rice, drained. Kept in green bins.", "Vegetable trimmings and tea leaves from the mess.", ""],
  "Ready compost": ["Matured compost from the society pit, sieved and bagged."],
  "Dry Recyclable": ["Mixed dry waste, rinsed. Sorted from the floor bins."],
  Plastic: ["PET bottles and milk pouches, flattened and bagged."],
  "Paper & Cardboard": ["Delivery cartons flattened, old newspapers tied."],
  "Metal & Scrap": ["Old bed frames and aluminium cans."],
  Glass: ["Beverage bottles, unbroken, in crates."],
  "E-waste": ["Two old CRT monitors, keyboards and cables.", "Old phones (data erased) and a radio, boxed."],
  Batteries: ["Used AA/AAA cells and two UPS batteries, terminals taped, in a dry box."],
  "Textile & Fabric": ["Used bedsheets and towels, washed."],
  "Reusable items": ["Two wooden chairs and a study table in usable condition.", "Two cartons of old textbooks and novels."],
};

// ₹ per kg paid by takers (null = given free)
const RATE: Record<string, number | null> = {
  "Paper & Cardboard": 9, Plastic: 12, "E-waste": 20, Batteries: 50, "Dry Recyclable": 6, Glass: 2, "Metal & Scrap": 28, "Ready compost": 3,
  "Reusable items": 10, "Wet / Organic": null, "Textile & Fabric": null,
};
const round10 = (n: number) => Math.max(10, Math.round(n / 10) * 10);

// [category, probability per day, min kg, max kg]
const PROFILE: Record<string, [string, number, number, number][]> = {
  "site-greenvalley": [[WET, 0.97, 10, 51], ["Textile & Fabric", 0.2, 3.7, 8.3], ["Metal & Scrap", 0.15, 12, 24.3], ["Paper & Cardboard", 0.25, 9.6, 19.5], ["Plastic", 0.2, 5.8, 12.1], ["Reusable items", 0.04, 10, 25]],
  "site-lotus": [[WET, 0.98, 60, 120], ["Glass", 0.3, 14.1, 29.5], ["Plastic", 0.25, 6.2, 11.3], ["Paper & Cardboard", 0.3, 8.8, 18.3], ["Reusable items", 0.08, 16.5, 33.1], ["Textile & Fabric", 0.1, 5, 12]],
  "site-sunrise": [[WET, 0.95, 25.9, 53.1], ["Ready compost", 0.08, 20, 45], ["Dry Recyclable", 0.28, 7.5, 16.6], ["Paper & Cardboard", 0.17, 9, 18.6], ["Glass", 0.15, 14.3, 30.6], ["E-waste", 0.12, 9, 20.1], ["Batteries", 0.06, 1, 4]],
};

// Lotus Bay has a platform scale; the hostel and the society estimate by bags.
const HAS_SCALE: Record<string, boolean> = { "site-greenvalley": false, "site-lotus": true, "site-sunrise": false };
const KG_PER_BAG: Record<string, number> = { [WET]: 9, "Ready compost": 15 };

const SLOTS: [string, string][] = [["09:00", "11:00"], ["11:00", "13:00"], ["14:00", "16:00"], ["16:00", "18:00"]];
const REUSE = new Set(["Textile & Fabric", "Reusable items"]);
const r1 = (n: number) => Math.round(n * 10) / 10;

export function generateSeed(sites: Giver[], takers: Taker[], days = 58): WasteItem[] {
  const rnd = mulberry32(20261128);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const today = istDate();
  const items: WasteItem[] = [];
  const bookingIds = new Map<string, string>(); // site|taker|day → one request
  const plans = new Map<string, { mode: "pickup" | "dropoff"; from: string; to: string; note: string }>();

  // Deterministic ids (not random UUIDs): every server instance that seeds on the same day
  // produces identical data, so an id listed by one instance exists on the others too.
  let seq = 0;
  const seedId = (prefix: string) => `${prefix}-${today}-${(++seq).toString(36).padStart(4, "0")}`;

  for (const site of sites) {
    if (!PROFILE[site.id]) continue;
    // Scheduled pickup days in the window, with ~6% where the collector never came.
    const isPickupDay = (d: string) => site.pickup_days.includes(weekday(d));
    const skipped = new Set<string>();
    for (let ago = days; ago >= 3; ago--) {
      const d = addDays(today, -ago);
      if (isPickupDay(d) && rnd() < 0.06) skipped.add(d);
    }
    const nextPickup = (from: string) => {
      let d = from;
      for (let i = 0; i < 14; i++, d = addDays(d, 1)) if (isPickupDay(d) && !skipped.has(d)) return d;
      return d;
    };

    for (let ago = days; ago >= 0; ago--) {
      const date = addDays(today, -ago);
      for (const [category, p, min, max] of PROFILE[site.id]) {
        // No wet waste on days without a pickup (it can't wait), and today only wet waste so far.
        if (category === WET && !isPickupDay(date)) continue;
        if (ago === 0 && category !== WET) continue;
        if (rnd() > p) continue;

        const scale = HAS_SCALE[site.id];
        const raw = min + rnd() * (max - min);
        const bags = scale ? null : Math.max(1, Math.round(raw / (KG_PER_BAG[category] ?? 6)));
        const est = r1(raw);
        const taker = pick(takers.filter((t) => t.accepts.includes(category) && (!RESTRICTED.includes(category) || t.ewaste_authorised)));

        // Expected price: free for wet waste/clothes, a range for sellable waste,
        // and sometimes "open to offers" (null) when the site has no idea.
        const rate = RATE[category];
        const open = rate != null && rnd() < 0.15;
        const expected_min = rate == null ? 0 : open ? null : round10(rate * est * 0.8);
        const expected_max = rate == null ? 0 : open ? null : round10(rate * est * 1.2);

        const item: WasteItem = {
          id: seedId("seed"), site_id: site.id, site_name: site.org, site_area: site.area, date, category,
          est_weight: est, is_estimated: !scale, bag_count: bags, notes: pick(NOTES[category]), photo_url: PHOTOS[category],
          status: "available", ai: null,
          expected_min, expected_max, offered_min: null, offered_max: null, booking_id: null,
          handover_mode: null, pickup_time_from: null, pickup_time_to: null, schedule_status: null, schedule_by: null, schedule_updated_at: null, schedule_note: null,
          booked_by_id: null, booked_by_name: null, booked_at: null, pickup_date: null, booking_note: null,
          collected_by: null, collected_at: null, actual_weight: null, actual_is_estimated: false, amount: null, collection_note: null,
          created_at: istInstant(date, 7.5 + rnd() * 2),
        };

        // Wet waste must go the same day. Dry waste waits 1–4 days until a taker has
        // a load worth the trip, then goes on the next pickup day after that.
        // Reuse NGOs do a weekly round, so clothes/furniture wait longer.
        const lag = category === WET ? 0 : REUSE.has(category) ? 3 + Math.floor(rnd() * 5) : 1 + Math.floor(rnd() * 4);
        const pickupDay = category === WET ? date : nextPickup(addDays(date, lag));
        const book = (day: string) => {
          item.booked_by_id = taker.id;
          item.booked_by_name = taker.org;
          item.booked_at = istInstant(date, 10 + rnd() * 3);
          item.pickup_date = day;
          item.booking_note = pick(["Will come with van between 9-11 AM.", "Tempo arriving after lunch.", ""]);
          // Items one taker books from one site for the same day were requested together.
          const key = `${site.id}|${taker.id}|${day}`;
          if (!bookingIds.has(key)) bookingIds.set(key, seedId("bk"));
          item.booking_id = bookingIds.get(key)!;
          // One request = one handover plan. Some takers ask sites to drop off at their yard/centre.
          if (!plans.has(key)) {
            const [from, to] = pick(SLOTS);
            const dropoff = category !== WET && taker.accepts_dropoff === true && rnd() < 0.25;
            plans.set(key, { mode: dropoff ? "dropoff" : "pickup", from, to, note: dropoff ? "Please bring it to our centre; ask at the front desk." : pick(["Use the service gate.", "", ""]) });
          }
          const plan = plans.get(key)!;
          item.handover_mode = plan.mode;
          item.pickup_time_from = plan.from;
          item.pickup_time_to = plan.to;
          item.schedule_note = plan.note || null;
          item.schedule_status = "confirmed"; // past pickups were agreed; current ones adjusted below
          item.schedule_by = "giver";
          item.schedule_updated_at = istInstant(date, 13 + rnd() * 3);
          if (rate == null) {
            item.offered_min = item.offered_max = 0;
          } else {
            const base = rate * est;
            item.offered_min = round10(base * 0.75);
            item.offered_max = round10(base * 1.05);
          }
        };

        if (category === WET && skipped.has(date)) {
          item.status = "missed"; // collector didn't come; wet waste can't wait
        } else if (pickupDay < today && rnd() < 0.03) {
          item.status = "missed";
        } else if (pickupDay < today) {
          book(pickupDay);
          item.status = "collected";
          // Takers weigh at pickup with a hanging scale ~80% of the time.
          item.actual_is_estimated = rnd() < 0.2;
          item.actual_weight = r1(est * (0.88 + rnd() * 0.2));
          // Final price: agreed at pickup, inside the offered range when there was one.
          if (rate && rnd() < 0.9) {
            const raw = Math.round(rate * item.actual_weight);
            item.amount = Math.min(item.offered_max ?? raw, Math.max(item.offered_min ?? raw, raw));
            // Most paid on the spot (UPI or cash); a few still to settle.
            item.payment_status = rnd() < 0.9 ? "paid" : "unpaid";
            item.payment_method = item.payment_status === "paid" ? (rnd() < 0.6 ? "upi" : "cash") : null;
          }
          item.collected_by = `${taker.name} (${taker.org})`;
          item.collected_at = istInstant(pickupDay, category === WET ? 15 + rnd() * 4 : 10 + rnd() * 7);
          item.collection_note = "";
          if (item.payment_status === "paid") item.paid_at = item.collected_at;
        } else if (ago > 0 && rnd() < 0.55) {
          book(pickupDay);
          item.status = "booked";
        } else if (ago > 0 && rnd() < 0.1) {
          item.status = "logged";
        }
        items.push(item);
      }
    }
  }
  // Every other open request is still waiting for the site to confirm the time,
  // so a demo always shows both "waiting for site" and "confirmed by site".
  const openRequests = [...new Set(items.filter((i) => i.status === "booked").map((i) => i.booking_id))];
  openRequests.forEach((id, n) => {
    if (n % 2 === 0) for (const i of items) if (i.booking_id === id) { i.schedule_status = "proposed"; i.schedule_by = "taker"; }
  });
  return items.sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
}
