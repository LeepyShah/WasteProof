import { HttpError } from "./db";
import { sbAdmin, supabaseEnabled } from "./supabase";
import type { Role, WasteItem } from "../types";

/**
 * Who is calling?
 *  - demo mode (no Supabase keys): no login — every check below is a no-op.
 *  - Supabase mode: the browser sends its session token; we verify it with Supabase
 *    and look up which site/taker the user belongs to (profiles table).
 */
export type Auth =
  | { mode: "demo" }
  | { mode: "auth"; userId: string; email: string | null; role: Role | null; orgId: string | null };

export async function getAuth(req: Request): Promise<Auth> {
  if (!supabaseEnabled) return { mode: "demo" };
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Please sign in");
  const { data, error } = await sbAdmin().auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Your session has expired — please sign in again");
  const { data: prof } = await sbAdmin().from("profiles").select("role, org_id").eq("user_id", data.user.id).maybeSingle();
  return { mode: "auth", userId: data.user.id, email: data.user.email ?? null, role: (prof?.role as Role) ?? null, orgId: prof?.org_id ?? null };
}

/** The caller must be signed in (any role). */
export function requireSignedIn(a: Auth) {
  if (a.mode === "auth" && !a.orgId) throw new HttpError(403, "Finish joining (create your site or taker profile) first");
}

/** The caller must BE this giver/taker — you can only act for your own organisation. */
export function requireActor(a: Auth, role: Role | string | null | undefined, id: string | null | undefined) {
  if (a.mode === "demo") return;
  if (a.role !== role || !id || a.orgId !== id) throw new HttpError(403, "You can only do this for your own account");
}

/** The caller must be one of the two parties of this booking (the site or its taker). */
export function requireParty(a: Auth, item: WasteItem) {
  if (a.mode === "demo") return;
  const ok = (a.role === "giver" && a.orgId === item.site_id) || (a.role === "taker" && !!item.booked_by_id && a.orgId === item.booked_by_id);
  if (!ok) throw new HttpError(403, "Only the site and the taker of this booking can do this");
}

/** After registering a site/taker, link the logged-in user to it. */
export async function linkProfile(a: Auth, role: Role, orgId: string) {
  if (a.mode === "demo") return;
  const { error } = await sbAdmin().from("profiles").upsert({ user_id: a.userId, role, org_id: orgId, email: a.email });
  if (error) throw new HttpError(500, `Couldn't link your login: ${error.message}`);
}

/** Registering: in Supabase mode you must be signed in and not linked to an organisation yet. */
export function requireCanJoin(a: Auth) {
  if (a.mode === "auth" && a.orgId) throw new HttpError(409, "This login is already linked to an organisation");
}
