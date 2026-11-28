// One-time Supabase setup for WasteProof.
//   1. In Supabase → SQL Editor, run supabase/schema.sql
//   2. Put NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY in .env.local
//   3. node scripts/supabase-setup.mjs            (add --force to re-upload data/db.json)
//
// It uploads data/db.json (your current entries + demo data) if the tables are empty,
// and creates one demo login per sample organisation (emails at example.com — a domain
// reserved for examples, so nobody real receives mail for them).
import fs from "fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  (fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8") : "")
    .split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const get = (k) => process.env[k] || env[k];
const URL = get("NEXT_PUBLIC_SUPABASE_URL"), SERVICE = get("SUPABASE_SERVICE_ROLE_KEY");
if (!URL || !SERVICE) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first."); process.exit(1); }
const sb = createClient(URL, SERVICE, { auth: { persistSession: false } });
const FORCE = process.argv.includes("--force");
// Must match the one-click demo sign-in on the home page (NEXT_PUBLIC_DEMO_PASSWORD).
const PASSWORD = get("NEXT_PUBLIC_DEMO_PASSWORD") || get("DEMO_PASSWORD") || "WasteProof@2026";

// 1) Schema present?
const probe = await sb.from("sites").select("id").limit(1);
if (probe.error) { console.error(`Tables not found (${probe.error.message}).\nRun supabase/schema.sql in the Supabase SQL Editor first.`); process.exit(1); }

// 2) Upload data
const { count } = await sb.from("sites").select("id", { count: "exact", head: true });
if (count && !FORCE) {
  console.log(`✓ Tables already have data (${count} sites) — skipping upload (use --force to re-upload data/db.json).`);
} else if (!fs.existsSync("data/db.json")) {
  console.log("• No data/db.json — the app will fill the empty tables with demo data on its first request.");
} else {
  const db = JSON.parse(fs.readFileSync("data/db.json", "utf8"));
  for (const [key, table] of [["sites", "sites"], ["takers", "takers"], ["waste", "waste_entries"], ["notifications", "notifications"], ["messages", "messages"]]) {
    const rows = db[key] ?? [];
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await sb.from(table).upsert(rows.slice(i, i + 500), { onConflict: "id" });
      if (error) { console.error(`✗ ${table}: ${error.message}`); process.exit(1); }
    }
    console.log(`✓ ${table}: ${rows.length} rows`);
  }
}

// 3) Demo logins for the sample organisations
const [{ data: sites }, { data: takers }] = await Promise.all([sb.from("sites").select("id, org, demo"), sb.from("takers").select("id, org, demo")]);
const orgs = [...(sites ?? []).filter((s) => s.demo).map((s) => ({ ...s, role: "giver" })), ...(takers ?? []).filter((t) => t.demo).map((t) => ({ ...t, role: "taker" }))];
const existing = new Map();
for (let page = 1; ; page++) {
  const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
  if (error) { console.error(error.message); process.exit(1); }
  data.users.forEach((u) => existing.set(u.email, u.id));
  if (data.users.length < 200) break;
}
const logins = [];
for (const o of orgs) {
  const email = `${o.id.replace(/^(site|tk)-/, "")}@example.com`;
  let id = existing.get(email);
  if (!id) {
    const { data, error } = await sb.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) { console.error(`✗ ${email}: ${error.message}`); continue; }
    id = data.user.id;
  }
  const { error } = await sb.from("profiles").upsert({ user_id: id, role: o.role, org_id: o.id, email });
  if (error) { console.error(`✗ profile ${email}: ${error.message}`); continue; }
  logins.push({ role: o.role, organisation: o.org, email });
}
console.log(`\nDemo logins (password: ${PASSWORD})`);
console.table(logins);
