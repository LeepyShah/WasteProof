import { HttpError } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { notifyOther } from "@/lib/server/notify";
import { clearBooking, mutate } from "@/lib/server/waste";
import type { Role } from "@/lib/types";
import { getAuth, requireParty } from "@/lib/server/auth";

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const b = await body<{ by?: Role }>(req).catch(() => ({}) as { by?: Role });
  const a = await getAuth(req);
  return mutate(id, (item, db) => {
    requireParty(a, item);
    if (item.status !== "booked") throw new HttpError(409, "This item isn't booked");
    // Tell the other side before the booking details are cleared.
    const who = b.by === "giver" ? item.site_name : b.by === "taker" ? item.booked_by_name : "The booking";
    notifyOther(db, item, b.by, "cancelled", () => `${who} cancelled the pickup of ${item.category} (${item.site_name}). It is available again.`);
    clearBooking(item);
    item.status = "available";
  });
});
