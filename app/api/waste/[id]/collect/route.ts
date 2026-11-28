import { HttpError } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { notifyOther } from "@/lib/server/notify";
import { mutate } from "@/lib/server/waste";
import { inr, kg } from "@/lib/utils";
import type { Role } from "@/lib/types";
import { getAuth, requireParty } from "@/lib/server/auth";

interface CollectBody {
  by?: Role; // who is recording it (for notifications)
  collected_by: string;
  actual_weight: number;
  actual_is_estimated?: boolean;
  collected_at?: string; // ISO instant; defaults to now
  amount?: number | null;
  // Payment of the final amount — recorded by users, not verified by a bank.
  paid?: boolean;
  payment_method?: "upi" | "cash" | null;
  payment_ref?: string | null;
  note?: string;
  giver_agreed?: boolean; // required: the giver agreed to this weight and amount
}

// Plan §3 step 5: the pickup record saves who took it, when, the weight and any money paid.
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const b = await body<CollectBody>(req);
  if (!b.collected_by?.trim()) throw new HttpError(422, "Who collected it?");
  // Weight: required for per-kg items (checked below); optional for one-total-amount items.
  const hasWeight = !(b.actual_weight === null || b.actual_weight === undefined || (b.actual_weight as unknown) === "");
  if (hasWeight && !(Number(b.actual_weight) > 0)) throw new HttpError(422, "Weight must be above 0");
  if (b.giver_agreed !== true) throw new HttpError(422, "Confirm that the giver agreed to this weight and amount");
  if (b.amount != null && !(Number(b.amount) >= 0)) throw new HttpError(422, "Amount can't be negative");
  if (b.payment_method != null && b.payment_method !== "upi" && b.payment_method !== "cash") throw new HttpError(422, "Payment method must be UPI or cash");

  const at = b.collected_at ? new Date(b.collected_at) : new Date();
  if (Number.isNaN(at.getTime())) throw new HttpError(422, "Invalid pickup date/time");
  if (at.getTime() > Date.now() + 5 * 60_000) throw new HttpError(422, "Pickup time can't be in the future");

  const a = await getAuth(req);
  return mutate(id, (item, db) => {
    requireParty(a, item);
    if (item.status !== "booked") throw new HttpError(409, "Only booked items can be marked collected");
    if (at.toISOString() < item.created_at.slice(0, 10)) throw new HttpError(422, "Pickup can't be before the entry was logged");
    item.status = "collected";
    item.collected_by = b.collected_by.trim();
    item.collected_at = at.toISOString();
    const perKg = item.offer_mode === "per_kg" && item.offer_rate != null;
    if (perKg && !hasWeight) throw new HttpError(422, "This item is sold per kg — enter the actual weight");
    item.actual_weight = hasWeight ? Math.round(Number(b.actual_weight) * 10) / 10 : null;
    item.actual_is_estimated = hasWeight && b.actual_is_estimated === true;
    // Per kg: the server calculates the final amount (rate × actual weight); otherwise it's what was entered.
    item.amount = perKg ? Math.round(item.offer_rate! * item.actual_weight!) : b.amount == null ? null : Number(b.amount);
    item.giver_agreed = true;
    item.collection_note = (b.note || "").slice(0, 500);
    // Nothing to pay → no payment status. Otherwise paid now, or "unpaid" to be settled later.
    if (!item.amount) {
      item.payment_status = null;
    } else if (b.paid) {
      item.payment_status = "paid";
      item.payment_method = b.payment_method ?? "cash";
      item.payment_ref = (b.payment_ref || "").trim().slice(0, 40) || null;
      item.paid_at = item.collected_at;
      item.paid_marked_by = b.by ?? null;
    } else {
      item.payment_status = "unpaid";
    }
    const money = item.amount ? ` · ${inr(item.amount)} ${item.payment_status === "paid" ? "paid" : "to pay"}` : "";
    notifyOther(db, item, b.by, "collected", () => `Pickup recorded: ${item.category} from ${item.site_name}${item.actual_weight != null ? `, ${kg(item.actual_weight)}` : ""}${money}.`);
  });
});
