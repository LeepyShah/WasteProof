import { randomUUID } from "crypto";
import { read, write } from "@/lib/server/db";
import { parseEntry, type EntryInput } from "@/lib/server/entry";
import { body, route } from "@/lib/server/http";
import { canTake, requireSite, requireTaker } from "@/lib/server/registry";
import { notify } from "@/lib/server/notify";
import { kg } from "@/lib/utils";
import type { WasteItem } from "@/lib/types";
import { getAuth, requireActor, requireSignedIn } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const list = (v: string | null) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : null);

export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams;
  const id = q.get("id");
  const siteId = q.get("site_id");
  const bookedBy = q.get("booked_by_id");
  const statuses = list(q.get("status"));
  const cats = list(q.get("category"));
  requireSignedIn(await getAuth(req));
  const db = await read();

  // Plan §2: each taker sees only items of their type (and e-waste/batteries only if authorised).
  const takerId = q.get("taker_id");
  const taker = takerId ? requireTaker(db, takerId) : null;

  return db.waste
    .filter((i) => (!id || i.id === id) && (!siteId || i.site_id === siteId) && (!bookedBy || i.booked_by_id === bookedBy))
    .filter((i) => (!statuses || statuses.includes(i.status)) && (!cats || cats.includes(i.category)))
    .filter((i) => !taker || canTake(taker, i.category))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
});

export const POST = route(async (req) => {
  const b = await body<EntryInput & { site_id: string }>(req);
  requireActor(await getAuth(req), "giver", b.site_id);
  const fields = parseEntry(b);

  return write((db) => {
    const site = requireSite(db, b.site_id);
    const item: WasteItem = {
      id: randomUUID(),
      site_id: site.id,
      site_name: site.org,
      site_area: site.area,
      ...fields,
      // Plan §3: a new entry shows as Available (unless the giver holds it back).
      status: b.make_available === false ? "logged" : "available",
      offered_min: null, offered_max: null, booking_id: null,
      handover_mode: null, pickup_time_from: null, pickup_time_to: null, schedule_status: null, schedule_by: null, schedule_updated_at: null, schedule_note: null,
      booked_by_id: null, booked_by_name: null, booked_at: null, pickup_date: null, booking_note: null,
      collected_by: null, collected_at: null, actual_weight: null, actual_is_estimated: false, amount: null, collection_note: null,
      created_at: new Date().toISOString(),
    };
    db.waste.unshift(item);
    if (item.status === "available")
      for (const t of db.takers.filter((t) => canTake(t, item.category)))
        notify(db, "taker", t.id, "new_listing", `New: ${item.category}, ${item.est_weight != null ? `~${kg(item.est_weight)}` : "weight to be checked"} at ${site.org} (${site.area}).`, "/taker/market", item.id);
    return item;
  });
});
