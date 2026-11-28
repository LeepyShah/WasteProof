import { HttpError, write } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { requireTaker } from "@/lib/server/registry";
import { applySchedule, validateSchedule, type ScheduleInput } from "@/lib/server/schedule";
import { notifyOther } from "@/lib/server/notify";
import { fmtDate, fmtWindow } from "@/lib/utils";
import type { Role } from "@/lib/types";
import { getAuth, requireActor } from "@/lib/server/auth";

interface Body extends ScheduleInput {
  by: Role; // who is setting it
  actor_id: string; // the site id (giver) or taker id
  note?: string | null;
}

/**
 * Set or change when and where a booked request is handed over.
 * - The site (giver) can confirm or change it → "confirmed".
 * - The taker can ask for a change → back to "proposed" until the site confirms.
 * Applies to every still-booked item in the same request (one request = one handover).
 */
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const b = await body<Body>(req);
  requireActor(await getAuth(req), b.by, b.actor_id);
  if (b.by !== "giver" && b.by !== "taker") throw new HttpError(422, "Who is setting the time?");

  return write((db) => {
    const item = db.waste.find((i) => i.id === id);
    if (!item) throw new HttpError(404, "Waste entry not found");
    if (item.status !== "booked") throw new HttpError(409, "Only booked items have a pickup to schedule");
    // Only the two parties of this booking may change it.
    if (b.by === "giver" && b.actor_id !== item.site_id) throw new HttpError(403, "Only the site that listed this can set its handover");
    if (b.by === "taker" && b.actor_id !== item.booked_by_id) throw new HttpError(403, "Only the taker who booked this can change its handover");

    const group = item.booking_id
      ? db.waste.filter((i) => i.booking_id === item.booking_id && i.status === "booked")
      : [item];
    const taker = requireTaker(db, item.booked_by_id);
    const plan = validateSchedule(b, group, taker);
    for (const i of group) applySchedule(i, plan, b.by, b.note);
    const when = `${plan.mode === "dropoff" ? "site drops off" : "taker comes to the site"}, ${fmtDate(plan.date)} ${fmtWindow(plan.from, plan.to)}`;
    notifyOther(db, item, b.by, "schedule", () => b.by === "giver"
      ? `${item.site_name} confirmed the pickup: ${when}.`
      : `${item.booked_by_name} asked to change the pickup: ${when}. Please confirm.`);
    return { count: group.length, items: group };
  });
});
