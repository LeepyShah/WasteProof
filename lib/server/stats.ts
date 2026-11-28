import { istDate } from "../dates";
import type { Giver, Stats, WasteItem } from "../types";
import { knownWeight } from "../weight";

const r1 = (n: number) => Math.round(n * 10) / 10;
// Known weight in kg, or 0 for "not known yet" — only used inside sums; unknowns are counted separately
// (awaiting_weight) so a missing weight is never shown as 0 kg.
const w = (i: WasteItem) => knownWeight(i) ?? 0;
const PENDING = new Set(["logged", "available", "booked"]);

/**
 * Monthly numbers for one site.
 * Plan §4: a *missed day* is a scheduled pickup day (site.pickup_days) that has
 * passed with no pickup recorded — not merely a day without a log entry.
 */
export function computeStats(all: WasteItem[], site: Giver, month: string): Stats {
  const siteId = site.id;
  const pickupDays = site.pickup_days;
  const siteItems = all.filter((i) => i.site_id === siteId);
  const items = siteItems.filter((i) => i.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at));
  // Don't count misses before the site started using WasteProof.
  const firstEver = siteItems.reduce((m, i) => (i.date < m ? i.date : m), "9999-12-31");

  // Days on which at least one pickup was recorded (by pickup time, India date).
  const pickupDates = new Set(siteItems.filter((i) => i.status === "collected" && i.collected_at).map((i) => istDate(i.collected_at!)));

  const today = istDate();
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();

  const daily: Stats["daily"] = [];
  const missed_dates: string[] = [];
  let scheduledSoFar = 0;
  let doneSoFar = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${month}-${String(d).padStart(2, "0")}`;
    const dayItems = items.filter((i) => i.date === date);
    const scheduled = pickupDays.includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay()) && date >= firstEver;
    const picked_up = pickupDates.has(date);
    const future = date > today;
    const missed = scheduled && date < today && !picked_up;
    if (scheduled && !future) {
      scheduledSoFar++;
      if (picked_up) doneSoFar++;
    }
    if (missed) missed_dates.push(date);
    daily.push({
      date, day: d, scheduled, picked_up, missed, future,
      collected: r1(dayItems.filter((i) => i.status === "collected").reduce((s, i) => s + w(i), 0)),
      pending: r1(dayItems.filter((i) => PENDING.has(i.status)).reduce((s, i) => s + w(i), 0)),
    });
  }

  const collectedItems = items.filter((i) => i.status === "collected");
  const total_weight = r1(items.reduce((s, i) => s + w(i), 0));
  const collected_weight = r1(collectedItems.reduce((s, i) => s + w(i), 0));
  // Estimate accuracy only makes sense when the pickup weight came from a real scale.
  const accs = collectedItems
    .filter((i) => i.actual_weight != null && !i.actual_is_estimated && i.est_weight != null && i.est_weight > 0)
    .map((i) => Math.max(0, 100 - (Math.abs(i.actual_weight! - i.est_weight!) / i.est_weight!) * 100));

  const loggedDays = new Set(items.map((i) => i.date)).size;

  const cats = new Map<string, { category: string; weight: number; count: number; collected: number }>();
  for (const i of items) {
    const c = cats.get(i.category) || { category: i.category, weight: 0, count: 0, collected: 0 };
    c.weight += w(i);
    c.count += 1;
    if (i.status === "collected") c.collected += w(i);
    cats.set(i.category, c);
  }

  return {
    month,
    pickup_days: pickupDays,
    totals: {
      total_weight,
      total_items: items.length,
      collected_items: collectedItems.length,
      collected_weight,
      pending_items: items.filter((i) => PENDING.has(i.status)).length,
      booked_items: items.filter((i) => i.status === "booked").length,
      missed_items: items.filter((i) => i.status === "missed").length,
      missed_days: missed_dates.length,
      scheduled_days: scheduledSoFar,
      pickup_days_done: doneSoFar,
      logged_days: loggedDays,
      awaiting_weight: items.filter((i) => i.status !== "missed" && knownWeight(i) == null).length,
      amount: items.reduce((s, i) => s + (i.amount || 0), 0),
      diversion_rate: total_weight ? r1((collected_weight / total_weight) * 100) : 0,
      weight_accuracy: accs.length ? r1(accs.reduce((a, b) => a + b, 0) / accs.length) : null,
    },
    missed_dates,
    daily,
    avg_daily_kg: loggedDays ? r1(total_weight / loggedDays) : 0,
    by_category: [...cats.values()].map((c) => ({ ...c, weight: r1(c.weight), collected: r1(c.collected) })).sort((a, b) => b.weight - a.weight),
    items,
  };
}
