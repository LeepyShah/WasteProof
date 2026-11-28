import { HttpError, write } from "@/lib/server/db";
import { parseEntry, type EntryInput } from "@/lib/server/entry";
import { body, route } from "@/lib/server/http";
import { getAuth, requireActor } from "@/lib/server/auth";

/**
 * Edit a waste entry (category, weight, price, photo, notes…).
 * Only the site that logged it, and only while nobody has claimed it yet
 * (Logged / Available) — once a taker books it, the details they agreed to are frozen.
 */
export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const b = await body<EntryInput & { site_id: string }>(req);
  requireActor(await getAuth(req), "giver", b.site_id);
  const fields = parseEntry(b);

  return write((db) => {
    const item = db.waste.find((i) => i.id === id);
    if (!item) throw new HttpError(404, "Waste entry not found");
    if (item.site_id !== b.site_id) throw new HttpError(403, "Only the site that logged this entry can edit it");
    if (item.status !== "logged" && item.status !== "available")
      throw new HttpError(409, item.status === "booked"
        ? "A taker has already booked this — cancel the booking first if the details are wrong"
        : `A ${item.status} entry can't be edited; it's part of the record`);
    Object.assign(item, fields);
    item.status = b.make_available === false ? "logged" : "available";
    item.edited_at = new Date().toISOString();
    return item;
  });
});
