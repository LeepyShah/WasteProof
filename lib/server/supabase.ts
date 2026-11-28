import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase mode switches on only when all three variables are set. Otherwise the
 * app keeps using the local JSON store and the demo persona picker.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabaseEnabled = !!(URL && ANON && SERVICE);

if (!supabaseEnabled && (URL || ANON || SERVICE))
  console.warn("[WasteProof] Supabase is partly configured — set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY. Using the local JSON store for now.");

let admin: SupabaseClient | null = null;

/** Server-only client with the service_role key (bypasses RLS — never send it to the browser). */
export function sbAdmin(): SupabaseClient {
  if (!supabaseEnabled) throw new Error("Supabase is not configured");
  admin ??= createClient(URL!, SERVICE!, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}
