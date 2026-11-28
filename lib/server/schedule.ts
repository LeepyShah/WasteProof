import { WET } from "../constants";
import { istDate } from "../dates";
import type { HandoverMode, Role, Taker, WasteItem } from "../types";
import { HttpError } from "./db";

export interface ScheduleInput {
  mode?: HandoverMode | null;
  date?: string;
  time_from?: string | null;
  time_to?: string | null;
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const blank = (v: unknown) => v === null || v === undefined || v === "";

/**
 * Validate a handover plan for a group of items booked together.
 * - pickup  = taker comes to the site; dropoff = site brings the waste to the taker
 * - a drop-off needs a taker who accepts drop-offs and has given an address
 * - wet waste must be handed over today (plan §5)
 * - the time window is optional; if given, "from" must be before "to"
 */
export function validateSchedule(b: ScheduleInput, items: WasteItem[], taker: Taker) {
  const mode: HandoverMode = b.mode === "dropoff" ? "dropoff" : "pickup";
  if (mode === "dropoff" && !taker.accepts_dropoff)
    throw new HttpError(422, `${taker.org} doesn't accept drop-offs — they'll need to come to the site`);
  if (mode === "dropoff" && !(taker.address || taker.area))
    throw new HttpError(422, `${taker.org} hasn't added a drop-off address yet`);

  const date = String(b.date ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(422, "Choose a date for the handover");
  const today = istDate();
  if (date < today) throw new HttpError(422, "The handover date can't be in the past");
  if (items.some((i) => i.category === WET) && date !== today)
    throw new HttpError(422, "This includes wet waste, so the handover must be today");

  let from: string | null = null;
  let to: string | null = null;
  if (!blank(b.time_from) || !blank(b.time_to)) {
    from = blank(b.time_from) ? null : String(b.time_from);
    to = blank(b.time_to) ? null : String(b.time_to);
    if ((from && !HHMM.test(from)) || (to && !HHMM.test(to))) throw new HttpError(422, "Times must look like 09:30");
    if (from && to && from >= to) throw new HttpError(422, "The time window must end after it starts");
  }
  return { mode, date, from, to };
}

export function applySchedule(i: WasteItem, s: ReturnType<typeof validateSchedule>, by: Role, note?: string | null) {
  if (note !== undefined) i.schedule_note = note ? String(note).replace(/\s+/g, " ").trim().slice(0, 300) || null : null;
  i.handover_mode = s.mode;
  i.pickup_date = s.date;
  i.pickup_time_from = s.from;
  i.pickup_time_to = s.to;
  // A site setting the plan confirms it; a taker changing it makes it a proposal again.
  i.schedule_status = by === "giver" ? "confirmed" : "proposed";
  i.schedule_by = by;
  i.schedule_updated_at = new Date().toISOString();
}
