import { HttpError, write, type DB } from "./db";
import type { WasteItem } from "../types";

/** Load one item by id inside a write transaction and apply a mutation. */
export function mutate(id: string, fn: (item: WasteItem, db: DB) => void) {
  return write((db) => {
    const item = db.waste.find((i) => i.id === id);
    if (!item) throw new HttpError(404, "Waste entry not found");
    fn(item, db);
    return item;
  });
}

export const clearBooking = (i: WasteItem) => {
  i.booked_by_id = null;
  i.booked_by_name = null;
  i.booked_at = null;
  i.pickup_date = null;
  i.booking_note = null;
  i.booking_id = null;
  i.offered_min = null;
  i.offered_max = null;
  i.offer_mode = null;
  i.offer_rate = null;
  i.handover_mode = null;
  i.pickup_time_from = null;
  i.pickup_time_to = null;
  i.schedule_status = null;
  i.schedule_by = null;
  i.schedule_updated_at = null;
  i.schedule_note = null;
};
