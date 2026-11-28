import { randomUUID } from "crypto";
import { HttpError, read, write, type DB } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { notify, threadOf } from "@/lib/server/notify";
import type { Role } from "@/lib/types";
import { getAuth, requireActor } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

/** Find the booking an item belongs to and check the caller is one of its two parties. */
function access(db: DB, itemId: string | null, role: string | null, actorId: string | null) {
  const item = db.waste.find((i) => i.id === itemId);
  if (!item) throw new HttpError(404, "Waste entry not found");
  if (!item.booked_by_id) throw new HttpError(409, "Chat opens once a taker has booked this item");
  if (!(role === "giver" && actorId === item.site_id) && !(role === "taker" && actorId === item.booked_by_id))
    throw new HttpError(403, "Only the site and the taker of this booking can see its chat");
  return { item, thread: threadOf(item) };
}

/** Messages of the booking's conversation (all items requested together share one thread). */
export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams;
  requireActor(await getAuth(req), q.get("role"), q.get("actor_id"));
  const db = await read();
  const { item, thread } = access(db, q.get("item_id"), q.get("role"), q.get("actor_id"));
  return {
    thread,
    site: item.site_name,
    taker: item.booked_by_name,
    messages: db.messages.filter((m) => m.thread === thread).slice(-200),
  };
});

export const POST = route(async (req) => {
  const b = await body<{ item_id: string; role: Role; actor_id: string; text: string }>(req);
  requireActor(await getAuth(req), b.role, b.actor_id);
  const text = String(b.text ?? "").replace(/\s+/g, " ").trim().slice(0, 1000);
  if (!text) throw new HttpError(422, "Type a message");
  return write((db) => {
    const { item, thread } = access(db, b.item_id, b.role, b.actor_id);
    const fromName = b.role === "giver" ? item.site_name : item.booked_by_name ?? "Taker";
    const msg = { id: randomUUID(), thread, site_id: item.site_id, taker_id: item.booked_by_id!, from_role: b.role, from_name: fromName, text, created_at: new Date().toISOString() };
    db.messages.push(msg);
    if (db.messages.length > 5000) db.messages.splice(0, db.messages.length - 5000);
    const to: Role = b.role === "giver" ? "taker" : "giver";
    notify(db, to, to === "giver" ? item.site_id : item.booked_by_id, "message", `${fromName}: ${text.slice(0, 120)}`, to === "giver" ? "/giver/listings" : "/taker/pickups", item.id);
    return msg;
  });
});
