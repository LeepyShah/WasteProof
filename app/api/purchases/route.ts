import { istDate } from "@/lib/dates";
import { HttpError, read } from "@/lib/server/db";
import { route } from "@/lib/server/http";
import { requireTaker } from "@/lib/server/registry";
import { knownWeight } from "@/lib/weight";
import type { Purchase, PurchasesResponse } from "@/lib/types";
import { getAuth, requireActor } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * "My purchases": what this taker collected, date-wise, with weights and the
 * amounts users entered (not proof of payment). No separate table — derived
 * from collected entries booked by this taker. Optional month = YYYY-MM.
 */
export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams;
  const month = q.get("month") || "";
  if (month && !/^\d{4}-\d{2}$/.test(month)) throw new HttpError(422, "month must be YYYY-MM");
  requireActor(await getAuth(req), "taker", q.get("taker_id"));
  const db = await read();
  const taker = requireTaker(db, q.get("taker_id"));

  const rows: Purchase[] = db.waste
    .filter((i) => i.status === "collected" && i.booked_by_id === taker.id && i.collected_at)
    .map((i) => ({
      id: i.id,
      date: istDate(i.collected_at!),
      collected_at: i.collected_at!,
      site_id: i.site_id,
      site_name: i.site_name,
      category: i.category,
      weight: knownWeight(i),
      weight_estimated: i.actual_weight == null ? i.is_estimated : i.actual_is_estimated,
      paid: i.amount,
      payment_status: i.payment_status ?? null,
      payment_method: i.payment_method ?? null,
    }))
    .filter((p) => !month || p.date.startsWith(month))
    .sort((a, b) => a.collected_at.localeCompare(b.collected_at));

  const cats = new Map<string, { category: string; weight: number; paid: number; count: number }>();
  for (const p of rows) {
    const c = cats.get(p.category) ?? { category: p.category, weight: 0, paid: 0, count: 0 };
    c.weight += p.weight ?? 0;
    c.paid += p.paid ?? 0;
    c.count++;
    cats.set(p.category, c);
  }

  const res: PurchasesResponse = {
    month,
    rows,
    by_category: [...cats.values()].map((c) => ({ ...c, weight: r1(c.weight) })).sort((a, b) => b.paid - a.paid || b.weight - a.weight),
    totals: {
      weight: r1(rows.reduce((s, p) => s + (p.weight ?? 0), 0)),
      awaiting_weight: rows.filter((p) => p.weight == null).length,
      paid: rows.reduce((s, p) => s + (p.paid ?? 0), 0),
      count: rows.length,
      unpaid_count: rows.filter((p) => p.paid == null).length,
    },
  };
  return res;
});
