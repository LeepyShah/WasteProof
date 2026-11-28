import { randomUUID } from "crypto";
import { RESTRICTED } from "@/lib/constants";
import { istDate } from "@/lib/dates";
import { HttpError, write } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { parseRange } from "@/lib/server/price";
import { canTake, requireTaker } from "@/lib/server/registry";
import { applySchedule, validateSchedule } from "@/lib/server/schedule";
import { notify } from "@/lib/server/notify";
import { fmtDate, fmtWindow } from "@/lib/utils";
import type { HandoverMode } from "@/lib/types";
import { getAuth, requireActor } from "@/lib/server/auth";

interface BookingBody {
  taker_id: string;
  pickup_date: string;
  note?: string;
  // Taker's proposal: come to the site (pickup) or have the site drop it off; optional time window.
  handover_mode?: HandoverMode;
  time_from?: string | null;
  time_to?: string | null;
  // Per item: one total amount (offered_min/max) OR a rate per kg (offer_mode "per_kg" + offer_rate).
  items: { id: string; offer_mode?: "per_kg" | "total" | null; offer_rate?: number | null; offered_min?: number | null; offered_max?: number | null }[];
}

/**
 * "Select all": a taker requests several items from ONE site in one go.
 * Each item keeps its own expected / offered / final price. All-or-nothing:
 * if any item can't be booked, nothing is booked and the error says which.
 * Items not selected stay Available.
 */
export const POST = route(async (req) => {
  const b = await body<BookingBody>(req);
  requireActor(await getAuth(req), "taker", b.taker_id);
  if (!Array.isArray(b.items) || b.items.length === 0) throw new HttpError(422, "Select at least one item");
  if (b.items.length > 50) throw new HttpError(422, "That's too many items for one request");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.pickup_date || "")) throw new HttpError(422, "Choose a pickup date");
  const today = istDate();
  if (b.pickup_date < today) throw new HttpError(422, "Pickup date can't be in the past");
  const ids = new Set(b.items.map((x) => x.id));
  if (ids.size !== b.items.length) throw new HttpError(422, "The same item was selected twice");
  // Validate offers before touching the database.
  type Offer = { mode: "per_kg" | "total"; rate: number | null; range: [number | null, number | null] };
  const offers = new Map<string, Offer>(b.items.map((x): [string, Offer] => {
    if (x.offer_mode === "per_kg") {
      const rate = Number(x.offer_rate);
      if (!(rate > 0) || rate > 100_000) throw new HttpError(422, "Your offer: enter a rate per kg above ₹0");
      return [x.id, { mode: "per_kg", rate: Math.round(rate * 100) / 100, range: [null, null] }];
    }
    return [x.id, { mode: "total", rate: null, range: parseRange(x.offered_min, x.offered_max, "Your offer") }];
  }));

  return write((db) => {
    const taker = requireTaker(db, b.taker_id);
    const items = b.items.map((x) => db.waste.find((w) => w.id === x.id));
    if (items.some((i) => !i)) throw new HttpError(404, "Some items no longer exist. Refresh the list.");
    const list = items as NonNullable<(typeof items)[number]>[];

    const sites = new Set(list.map((i) => i.site_id));
    if (sites.size > 1) throw new HttpError(422, "One request can only include items from one site");

    const taken = list.filter((i) => i.status !== "available");
    if (taken.length)
      throw new HttpError(409, `${taken.length === list.length ? "These items are" : `${taken.length} of ${list.length} items are`} no longer available (${taken.map((i) => i.category).join(", ")}). The list has been refreshed — nothing was booked.`);

    const refused = list.filter((i) => !canTake(taker, i.category));
    if (refused.length) {
      const restricted = refused.some((i) => RESTRICTED.includes(i.category));
      throw new HttpError(403, restricted
        ? "E-waste and batteries can only go to an authorised recycler"
        : `${taker.org} doesn't take: ${[...new Set(refused.map((i) => i.category))].join(", ")}`);
    }
    // Handover plan (mode, date, window) — wet waste forces today (plan §5).
    const plan = validateSchedule({ mode: b.handover_mode, date: b.pickup_date, time_from: b.time_from, time_to: b.time_to }, list, taker);

    const booking_id = randomUUID();
    const now = new Date().toISOString();
    for (const i of list) {
      const o = offers.get(i.id)!;
      let [omin, omax] = o.range;
      // No offer typed: accept the site's expected range (or free).
      if (o.mode === "total" && omin == null && i.expected_min != null) [omin, omax] = [i.expected_min, i.expected_max];
      i.status = "booked";
      i.booking_id = booking_id;
      i.booked_by_id = taker.id;
      i.booked_by_name = taker.org;
      i.booked_at = now;
      i.booking_note = (b.note || "").slice(0, 500);
      i.offered_min = omin;
      i.offered_max = omax;
      i.offer_mode = o.mode === "per_kg" ? "per_kg" : omin != null ? "total" : null;
      i.offer_rate = o.rate;
      applySchedule(i, plan, "taker"); // proposed until the site confirms
    }
    const where = plan.mode === "dropoff" ? "site drops off" : "taker comes to you";
    notify(db, "giver", list[0].site_id, "request",
      `${taker.org} requested ${list.length} item${list.length > 1 ? "s" : ""} (${[...new Set(list.map((i) => i.category))].join(", ")}) — ${where}, ${fmtDate(plan.date)} ${fmtWindow(plan.from, plan.to)}. Please confirm the time.`,
      "/giver/listings", list[0].id);
    return { booking_id, count: list.length, items: list };
  });
});
