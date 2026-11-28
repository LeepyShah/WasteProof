export type Status = "logged" | "available" | "booked" | "collected" | "missed";
export type Role = "giver" | "taker";

export type TakerType = "scrap" | "compost" | "reuse";
export type HandoverMode = "pickup" | "dropoff";

/** A giver = one site (society, hostel, hotel, complex) and its contact person. */
export interface Giver {
  id: string;
  name: string;
  title: string;
  org: string;
  type: string;
  area: string;
  address: string;
  pickup_days: number[]; // 0 = Sun … 6 = Sat
  lat?: number | null; // map location (optional)
  lng?: number | null;
  upi_id?: string; // where takers pay the final amount (UPI VPA)
  upi_name?: string;
  demo?: boolean; // sample data shipped with the prototype
  created_at?: string;
}

export interface Taker {
  id: string;
  name: string;
  title: string;
  org: string;
  type: string; // human label of taker_type
  taker_type: TakerType;
  ewaste_authorised: boolean;
  registration_no: string; // self-declared, never verified
  accepts: string[];
  // Where a site can bring waste when the handover is a drop-off.
  area?: string;
  address?: string;
  accepts_dropoff?: boolean;
  lat?: number | null;
  lng?: number | null;
  demo?: boolean;
  created_at?: string;
}

// Each side of the union declares the other side's fields as optional-undefined,
// so shared code can read e.g. persona.address without narrowing first.
type Absent<T> = { [K in keyof T]?: undefined };
export type Persona =
  | (Giver & { role: "giver" } & Absent<Omit<Taker, keyof Giver>>)
  | (Taker & { role: "taker" } & Absent<Omit<Giver, keyof Taker>>);

/** In-app notification for one giver (site) or taker. */
export interface AppNotification {
  id: string;
  to_role: Role;
  to_id: string;
  kind: "request" | "schedule" | "collected" | "cancelled" | "message" | "new_listing" | "payment";
  text: string;
  link: string;
  item_id: string | null;
  created_at: string;
  read_at: string | null;
}

/** Chat message on one booking (thread = booking_id, or the item id for old bookings). */
export interface ChatMessage {
  id: string;
  thread: string;
  site_id: string;
  taker_id: string;
  from_role: Role;
  from_name: string;
  text: string;
  created_at: string;
}

export interface Meta {
  categories: string[];
  givers: Giver[];
  takers: Taker[];
  photos: Record<string, string>;
}

/** One row of a taker's "My purchases". */
export interface Purchase {
  id: string;
  date: string; // pickup date (India time)
  collected_at: string;
  site_id: string;
  site_name: string;
  category: string;
  weight: number | null;
  weight_estimated: boolean;
  paid: number | null;
  payment_status: "unpaid" | "paid" | null;
  payment_method: "upi" | "cash" | null;
}

export interface PurchasesResponse {
  month: string;
  rows: Purchase[];
  by_category: { category: string; weight: number; paid: number; count: number }[];
  totals: { weight: number; paid: number; count: number; unpaid_count: number; awaiting_weight: number };
}

export interface WasteItem {
  id: string;
  site_id: string;
  site_name: string;
  site_area: string;
  date: string; // YYYY-MM-DD
  category: string;
  est_weight: number | null; // null = the giver doesn't know the weight; it's checked at pickup
  is_estimated: boolean; // true = no scale, weight is a guess
  bag_count: number | null; // bags/bins, for sites without a scale
  notes: string;
  photo_url: string;
  status: Status;
  ai?: { item: string; confidence: number } | null;
  restored_at?: string | null; // set when a missed entry is put back on the list (audit trail)
  edited_at?: string | null; // last time the site edited the details (before anyone booked it)
  // Payment of the final amount (recorded by users — not verified by a bank).
  payment_status?: "unpaid" | "paid" | null; // null = free / nothing to pay
  payment_method?: "upi" | "cash" | null;
  payment_ref?: string | null; // UPI reference / UTR
  paid_at?: string | null;
  paid_marked_by?: Role | null;
  // Prices (₹). Expected = what the site hopes for, offered = taker's range at booking,
  // final = `amount` recorded at pickup. expected null/null = open to offers, 0/0 = free.
  expected_min: number | null;
  expected_max: number | null;
  offered_min: number | null;
  offered_max: number | null;
  // How the taker priced it: one total amount (offered_min/max) or a rate per kg (offer_rate).
  offer_mode?: "per_kg" | "total" | null;
  offer_rate?: number | null; // ₹ per kg — final amount = rate × actual weight
  giver_agreed?: boolean | null; // at pickup: the giver agreed to the weight and amount
  booking_id: string | null; // items requested together share one id
  // Handover plan for a booking. "pickup" = taker comes to the site; "dropoff" = site brings it to the taker.
  handover_mode: HandoverMode | null;
  pickup_time_from: string | null; // "HH:MM", optional window on pickup_date
  pickup_time_to: string | null;
  schedule_status: "proposed" | "confirmed" | null; // proposed by taker → confirmed/changed by site
  schedule_by: Role | null; // who last set it
  schedule_updated_at: string | null;
  schedule_note: string | null; // e.g. "Use the back gate", "Ask for Ramesh at security"
  booked_by_id: string | null;
  booked_by_name: string | null;
  booked_at: string | null;
  pickup_date: string | null;
  booking_note: string | null;
  collected_by: string | null;
  collected_at: string | null;
  actual_weight: number | null;
  actual_is_estimated: boolean; // no scale at pickup either
  amount: number | null;
  collection_note: string | null;
  created_at: string;
}

export interface Stats {
  month: string;
  totals: {
    total_weight: number;
    total_items: number;
    collected_items: number;
    collected_weight: number;
    pending_items: number;
    booked_items: number;
    missed_items: number;
    missed_days: number;
    scheduled_days: number; // past + today pickup days this month
    pickup_days_done: number;
    logged_days: number;
    awaiting_weight: number; // entries with no known weight yet (not counted as 0 kg)
    amount: number;
    diversion_rate: number;
    weight_accuracy: number | null;
  };
  pickup_days: number[];
  missed_dates: string[];
  daily: {
    date: string;
    day: number;
    collected: number;
    pending: number;
    scheduled: boolean; // a pickup day for this site
    picked_up: boolean; // at least one pickup recorded that day
    missed: boolean; // scheduled, in the past, and no pickup
    future: boolean;
  }[];
  avg_daily_kg: number;
  by_category: { category: string; weight: number; count: number; collected: number }[];
  items: WasteItem[];
}

export interface Classification {
  category: string;
  item: string;
  confidence: number;
  est_weight: number;
  notes: string;
  hazardous: boolean;
  hazard_reason: string;
  tips: string[];
}
