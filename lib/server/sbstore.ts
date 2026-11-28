import type { DB } from "./db";
import { sbAdmin } from "./supabase";

/**
 * Supabase-backed version of the store. It loads the tables into the same DB shape
 * the business rules already use, and after a write it upserts only the rows that
 * changed (and deletes rows that were removed). All rules stay in lib/server.
 */
const TABLES = { sites: "sites", takers: "takers", waste: "waste_entries", notifications: "notifications", messages: "messages" } as const;
type Key = keyof typeof TABLES;
type Row = Record<string, unknown> & { id: string };
export type Snapshot = Record<Key, Map<string, string>>;

const PAGE = 1000;
const TIMESTAMPS = new Set(["created_at", "restored_at", "edited_at", "schedule_updated_at", "booked_at", "collected_at", "paid_at", "read_at"]);

/** Postgres returns "2026-11-27T08:44:42.8+00:00"; the app uses "2026-11-27T08:44:42.800Z". */
function normalise(row: Row): Row {
  for (const k of Object.keys(row)) {
    const v = row[k];
    if (TIMESTAMPS.has(k) && typeof v === "string") row[k] = new Date(v).toISOString();
  }
  return row;
}

async function fetchAll(table: string): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sbAdmin().from(table).select("*").range(from, from + PAGE - 1);
    if (error) throw new Error(`Supabase: reading ${table} failed — ${error.message}. Did you run supabase/schema.sql?`);
    out.push(...(data as Row[]).map(normalise));
    if (!data || data.length < PAGE) return out;
  }
}

export async function sbLoad(): Promise<{ db: DB; snap: Snapshot }> {
  const [sites, takers, waste, notifications, messages] = await Promise.all(
    (Object.values(TABLES) as string[]).map((t) => fetchAll(t)),
  );
  const db = { version: 6, sites, takers, waste, notifications, messages } as unknown as DB;
  db.notifications.sort((a, b) => a.created_at.localeCompare(b.created_at));
  db.messages.sort((a, b) => a.created_at.localeCompare(b.created_at));
  const snap = {} as Snapshot;
  for (const k of Object.keys(TABLES) as Key[]) snap[k] = new Map((db[k] as unknown as Row[]).map((r) => [r.id, JSON.stringify(r)]));
  return { db, snap };
}

/** Upsert changed/new rows and delete removed ones, table by table (parents first). */
export async function sbPersist(db: DB, snap: Snapshot) {
  for (const k of ["sites", "takers", "waste", "notifications", "messages"] as Key[]) {
    const rows = db[k] as unknown as Row[];
    const before = snap[k];
    const changed = rows.filter((r) => before.get(r.id) !== JSON.stringify(r));
    for (let i = 0; i < changed.length; i += 500) {
      const { error } = await sbAdmin().from(TABLES[k]).upsert(changed.slice(i, i + 500), { onConflict: "id" });
      if (error) throw new Error(`Supabase: saving ${TABLES[k]} failed — ${error.message}`);
    }
    const now = new Set(rows.map((r) => r.id));
    const removed = [...before.keys()].filter((id) => !now.has(id));
    for (let i = 0; i < removed.length; i += 500) {
      const { error } = await sbAdmin().from(TABLES[k]).delete().in("id", removed.slice(i, i + 500));
      if (error) throw new Error(`Supabase: deleting from ${TABLES[k]} failed — ${error.message}`);
    }
  }
}
