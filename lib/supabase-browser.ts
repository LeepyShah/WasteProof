"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Public values only (URL + anon key). The service_role key never reaches the browser.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True when the app runs with Supabase login. Otherwise: demo persona picker. */
export const authEnabled = !!(URL && ANON);

export const supabase: SupabaseClient | null = authEnabled
  ? createClient(URL!, ANON!, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "wp_auth" } })
  : null;

export async function accessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
