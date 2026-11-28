import { promises as fs } from "fs";
import path from "path";
import { DEMO_GIVERS, DEMO_TAKERS } from "../constants";
import type { AppNotification, ChatMessage, Giver, Taker, WasteItem } from "../types";
import { generateSeed } from "./seed";
import { sbLoad, sbPersist } from "./sbstore";
import { supabaseEnabled } from "./supabase";

// Simple JSON-file database. Fine for a single-instance demo / hackathon.
// Data lives in ./data/db.json — delete that file (even while the server runs) to re-seed.
//
// No in-memory cache, on purpose: Next.js bundles each API route separately, so a
// module-level cache gives each route its own stale copy, and file mtimes on Windows
// are too coarse to detect two writes a few ms apart. Reading the file per request
// (a few ms for a few hundred rows) is always correct.
// On Vercel (and other serverless hosts) the project folder is read-only, so demo
// mode keeps its file in /tmp. That copy is per server instance and can reset on a
// cold start — fine for a demo; use Supabase mode for data that must persist.
const DB_PATH = process.env.VERCEL
  ? path.join("/tmp", "wasteproof", "db.json")
  : path.join(process.cwd(), "data", "db.json");
if (process.env.VERCEL && !supabaseEnabled)
  console.warn("[WasteProof] Demo mode on Vercel: data lives in /tmp and can reset. Add the Supabase keys to keep data.");

export interface DB {
  version?: number;
  sites: Giver[]; // givers
  takers: Taker[];
  waste: WasteItem[];
  notifications: AppNotification[];
  messages: ChatMessage[];
}

// v2 = plan data model (pickup days, estimated flags, bag counts, ready compost).
// v3 = givers/takers stored in the DB (registration), prices, multi-item bookings.
// v4 = handover plan: taker comes (pickup) or site drops off, with time window; takers get an address.
// v5 = notifications, chat, map locations, UPI payment status.
// v6 = unknown weight (est_weight may be null), offer per kg or total, giver agreement at pickup.
const VERSION = 6;

/** Bring older records up to the current shape instead of throwing data away. */
function migrate(db: DB): DB {
  if (db.version === VERSION) return db;
  db.sites ??= DEMO_GIVERS.map((g) => ({ ...g }));
  db.takers ??= DEMO_TAKERS.map((t) => ({ ...t }));
  for (const i of db.waste) {
    i.is_estimated ??= true;
    i.bag_count ??= null;
    i.actual_is_estimated ??= false;
    i.expected_min ??= null;
    i.expected_max ??= null;
    i.offered_min ??= null;
    i.offered_max ??= null;
    i.booking_id ??= null;
    // Before v4 every handover was "taker comes to the site", with a date only.
    const had = i.status === "booked" || i.status === "collected";
    i.handover_mode ??= had ? "pickup" : null;
    i.pickup_time_from ??= null;
    i.pickup_time_to ??= null;
    i.schedule_status ??= i.status === "booked" ? "proposed" : i.status === "collected" ? "confirmed" : null;
    i.schedule_by ??= had ? "taker" : null;
    i.schedule_updated_at ??= had ? i.booked_at : null;
    i.schedule_note ??= null;
    // Before v5 an amount entered at pickup was the record of payment.
    i.payment_status ??= i.status === "collected" && i.amount ? "paid" : null;
    i.payment_method ??= null;
    i.payment_ref ??= null;
    i.paid_at ??= i.payment_status === "paid" ? i.collected_at : null;
    i.paid_marked_by ??= null;
    // Before v6 every offer was one total amount.
    i.offer_mode ??= i.offered_min != null || i.offered_max != null ? "total" : null;
    i.offer_rate ??= null;
    i.giver_agreed ??= null;
  }
  // Demo takers gain their drop-off address; registered ones default to "no drop-offs".
  for (const t of db.takers) {
    const demo = DEMO_TAKERS.find((d) => d.id === t.id);
    t.area ??= demo?.area ?? "";
    t.address ??= demo?.address ?? "";
    t.accepts_dropoff ??= demo?.accepts_dropoff ?? false;
  }
  db.notifications ??= [];
  db.messages ??= [];
  // Demo organisations get their map location.
  for (const s of db.sites) { const d = DEMO_GIVERS.find((x) => x.id === s.id); s.lat ??= d?.lat ?? null; s.lng ??= d?.lng ?? null; }
  for (const t of db.takers) { const d = DEMO_TAKERS.find((x) => x.id === t.id); t.lat ??= d?.lat ?? null; t.lng ??= d?.lng ?? null; }
  db.version = VERSION;
  return db;
}

async function load(): Promise<DB> {
  let raw: string | null = null;
  try {
    raw = await fs.readFile(DB_PATH, "utf8");
  } catch {
    /* missing → seed */
  }
  if (raw !== null) {
    try {
      return migrate(JSON.parse(raw) as DB);
    } catch (e) {
      console.error("data/db.json is unreadable — re-seeding", e);
    }
  }
  const sites = DEMO_GIVERS.map((g) => ({ ...g }));
  const takers = DEMO_TAKERS.map((t) => ({ ...t }));
  const db: DB = { version: VERSION, sites, takers, waste: generateSeed(sites, takers), notifications: [], messages: [] };
  await persist(db);
  return db;
}

async function persist(db: DB) {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  // Unique temp name so two writers never share a temp file; rename is atomic.
  const tmp = `${DB_PATH}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db));
  // On Windows, replacing a file another process (editor, second server) has open
  // fails briefly with EPERM/EBUSY/EACCES — retry for up to ~1s before giving up.
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(tmp, DB_PATH);
      return;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (attempt >= 10 || !["EPERM", "EBUSY", "EACCES"].includes(code ?? "")) {
        await fs.unlink(tmp).catch(() => {});
        throw e;
      }
      await new Promise((r) => setTimeout(r, 25 * (attempt + 1)));
    }
  }
}

// Writes are serialised per process (shared via globalThis across route bundles where possible).
const g = globalThis as unknown as { __wasteproofQueue?: Promise<unknown> };
g.__wasteproofQueue ??= Promise.resolve();

export async function read(): Promise<DB> {
  await g.__wasteproofQueue;
  if (supabaseEnabled) {
    const { db } = await sbLoad();
    // Empty project: fill it with the labelled demo data once (inside the write queue).
    return db.sites.length === 0 && process.env.WASTEPROOF_SEED_DEMO !== "false" ? write((d) => d) : migrate(db);
  }
  try {
    return migrate(JSON.parse(await fs.readFile(DB_PATH, "utf8")) as DB);
  } catch {
    // Missing/unreadable: seed inside the write queue so two concurrent first
    // requests can't each generate (and overwrite) a different seed.
    return write((db) => db);
  }
}

/** Serialised read-modify-write: always re-reads the store, so it sees every earlier write. */
export function write<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  const run = g.__wasteproofQueue!.then(async () => {
    if (supabaseEnabled) {
      const { db, snap } = await sbLoad();
      if (db.sites.length === 0 && process.env.WASTEPROOF_SEED_DEMO !== "false") {
        db.sites = DEMO_GIVERS.map((s) => ({ ...s }));
        db.takers = DEMO_TAKERS.map((t) => ({ ...t }));
        db.waste = generateSeed(db.sites, db.takers);
      }
      migrate(db);
      const out = await fn(db);
      await sbPersist(db, snap); // only changed rows are written
      return out;
    }
    const db = await load();
    const out = await fn(db);
    await persist(db);
    return out;
  });
  g.__wasteproofQueue = run.catch(() => undefined);
  return run;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
