import { randomUUID } from "crypto";
import type { AppNotification, Role, WasteItem } from "../types";
import type { DB } from "./db";

const MAX_KEEP = 3000; // oldest notifications are dropped beyond this

/** Queue an in-app notification. Call inside a write() transaction so it's saved atomically with the change. */
export function notify(db: DB, to_role: Role, to_id: string | null | undefined, kind: AppNotification["kind"], text: string, link: string, item_id: string | null = null) {
  if (!to_id) return;
  db.notifications.push({ id: randomUUID(), to_role, to_id, kind, text: text.slice(0, 240), link, item_id, created_at: new Date().toISOString(), read_at: null });
  if (db.notifications.length > MAX_KEEP) db.notifications.splice(0, db.notifications.length - MAX_KEEP);
}

/** Notify "the other side" of a booking. `by` = who acted; if unknown, both sides are told. */
export function notifyOther(db: DB, item: WasteItem, by: Role | undefined, kind: AppNotification["kind"], text: (to: Role) => string) {
  if (by !== "giver") notify(db, "giver", item.site_id, kind, text("giver"), "/giver/listings", item.id);
  if (by !== "taker") notify(db, "taker", item.booked_by_id, kind, text("taker"), "/taker/pickups", item.id);
}

/** Thread key for a booking's chat: all items requested together share one conversation. */
export const threadOf = (i: WasteItem) => i.booking_id ?? i.id;
