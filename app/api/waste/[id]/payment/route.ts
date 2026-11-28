import { HttpError } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { notifyOther } from "@/lib/server/notify";
import { mutate } from "@/lib/server/waste";
import { inr } from "@/lib/utils";
import type { Role } from "@/lib/types";
import { getAuth, requireActor } from "@/lib/server/auth";

interface Body {
  by: Role;
  actor_id: string;
  method: "upi" | "cash";
  ref?: string | null;
}

/**
 * Mark the final amount of a collected item as paid (after pickup).
 * Either party may record it; it's what users say, not a bank confirmation.
 */
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const b = await body<Body>(req);
  requireActor(await getAuth(req), b.by, b.actor_id);
  if (b.method !== "upi" && b.method !== "cash") throw new HttpError(422, "Payment method must be UPI or cash");
  return mutate(id, (item, db) => {
    if (b.by === "giver" && b.actor_id !== item.site_id) throw new HttpError(403, "Only this site or its taker can record the payment");
    if (b.by === "taker" && b.actor_id !== item.booked_by_id) throw new HttpError(403, "Only this site or its taker can record the payment");
    if (b.by !== "giver" && b.by !== "taker") throw new HttpError(422, "Who is recording the payment?");
    if (item.status !== "collected") throw new HttpError(409, "Payment can be recorded after the pickup");
    if (!item.amount) throw new HttpError(409, "There is nothing to pay for this item");
    if (item.payment_status === "paid") throw new HttpError(409, "Already marked as paid");
    item.payment_status = "paid";
    item.payment_method = b.method;
    item.payment_ref = (b.ref || "").trim().slice(0, 40) || null;
    item.paid_at = new Date().toISOString();
    item.paid_marked_by = b.by;
    notifyOther(db, item, b.by, "payment", () =>
      `${inr(item.amount)} for ${item.category} (${item.site_name}) marked as paid by ${b.method === "upi" ? "UPI" : "cash"}${item.payment_ref ? ` · ref ${item.payment_ref}` : ""}.`);
  });
});
