import { HttpError, read, write } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { createSite, createTaker, validateSite, validateTaker, type SiteInput, type TakerInput } from "@/lib/server/registry";
import { sbAdmin, supabaseEnabled } from "@/lib/server/supabase";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * One-step sign-up (Supabase mode): creates the login, the site/taker profile and the link
 * between them on the server. The login is created already confirmed with the service key,
 * so no confirmation email is sent — that avoids Supabase's email rate limit entirely.
 * The browser then signs in with the same email and password.
 */
export const POST = route(async (req) => {
  if (!supabaseEnabled) throw new HttpError(400, "Sign-up needs Supabase. In demo mode, use “Join” instead.");
  const b = await body<{ email?: string; password?: string; role?: string; profile?: Record<string, unknown> }>(req);
  const email = String(b.email ?? "").trim().toLowerCase();
  const password = String(b.password ?? "");
  const role = b.role === "taker" ? "taker" : b.role === "giver" ? "giver" : null;
  if (!EMAIL_RE.test(email) || email.length > 254) throw new HttpError(422, "Please enter a valid email address");
  if (password.length < 8 || password.length > 72) throw new HttpError(422, "Password must be 8–72 characters");
  if (!role) throw new HttpError(422, "Choose whether you give or take waste");
  const profile = b.profile ?? {};

  // Check the details first, so a bad form doesn't leave a login behind.
  const db = await read();
  if (role === "giver") validateSite(db, profile as Partial<SiteInput>);
  else validateTaker(db, profile as Partial<TakerInput>);

  const admin = sbAdmin();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) {
    const msg = error?.message ?? "";
    if (/already|registered|exists/i.test(msg)) throw new HttpError(409, "An account with this email already exists. Please sign in.");
    throw new HttpError(400, msg || "Couldn't create the account");
  }
  const userId = data.user.id;

  try {
    const org = await write((d) => (role === "giver" ? createSite(d, profile as Partial<SiteInput>) : createTaker(d, profile as Partial<TakerInput>)));
    const { error: linkErr } = await admin.from("profiles").upsert({ user_id: userId, role, org_id: org.id, email });
    if (linkErr) throw new HttpError(500, `Couldn't link your login: ${linkErr.message}`);
    return { ok: true, role, org_id: org.id, org: org.org };
  } catch (e) {
    await admin.auth.admin.deleteUser(userId).catch(() => {}); // don't leave a half-made account
    throw e;
  }
});
