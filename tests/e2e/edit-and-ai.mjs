// Editing saved entries + AI hint re-check.
import fs from "fs";
const B = process.argv[2] || "http://localhost:3000/api";
const IMG = process.argv[3];
const j = async (m, p, b) => {
  const r = await fetch(B + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined });
  return { s: r.status, d: await r.json() };
};
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else fail++; console.log(`${c ? "PASS" : "FAIL"}  ${msg}`); };
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const S = "site-sunrise";

const base = { site_id: S, date: today, category: "Glass", est_weight: 12, expected_min: 20, expected_max: 40, notes: "TEST edit", ai: { item: "Glass bottles", confidence: 88 } };
const e = (await j("POST", "/waste", base)).d;

// Edit: AI was wrong — it's plastic; hold back from takers for now
let r = await j("PATCH", `/waste/${e.id}`, { ...base, category: "Plastic", est_weight: 9.5, expected_min: 80, expected_max: 120, bag_count: 2, notes: "TEST edit — actually PET bottles", ai: null, make_available: false });
ok(r.s === 200 && r.d.category === "Plastic" && r.d.est_weight === 9.5 && r.d.expected_max === 120 && r.d.bag_count === 2 && r.d.ai === null, "giver edits category/weight/price/bags/notes; AI tag dropped");
ok(r.d.status === "logged" && !!r.d.edited_at && r.d.photo_url.includes("unsplash"), "switch off 'available' → Logged; edited_at stamped; stock photo follows the new category");
ok(r.d.id === e.id && r.d.created_at === e.created_at && r.d.site_id === S, "id, created_at and site can't be changed by an edit");

r = await j("PATCH", `/waste/${e.id}`, { ...base, site_id: "site-lotus" });
ok(r.s === 403, `another site can't edit it → "${r.d.detail}"`);
r = await j("PATCH", `/waste/${e.id}`, { ...base, est_weight: 0 });
ok(r.s === 422, `same validation as adding (weight 0) → "${r.d.detail}"`);
r = await j("PATCH", `/waste/${e.id}`, { ...base, category: "Sharps" });
ok(r.s === 422, `unknown type rejected → "${r.d.detail}"`);

// Make it available again, then a taker books it → frozen
r = await j("PATCH", `/waste/${e.id}`, { ...base, category: "Plastic", expected_min: 80, expected_max: 120 });
ok(r.s === 200 && r.d.status === "available", "edit back to Available");
await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: today, items: [{ id: e.id }] });
r = await j("PATCH", `/waste/${e.id}`, { ...base, category: "Plastic", est_weight: 50 });
ok(r.s === 409, `booked entry can't be edited → "${r.d.detail}"`);
await j("POST", `/waste/${e.id}/collect`, { giver_agreed: true, collected_by: "Priya", actual_weight: 9, amount: 100 });
r = await j("PATCH", `/waste/${e.id}`, { ...base, category: "Plastic" });
ok(r.s === 409, `collected entry can't be edited → "${r.d.detail}"`);

// Lookup by id (used by the edit page)
r = await j("GET", `/waste?id=${e.id}&site_id=${S}`);
ok(r.s === 200 && r.d.length === 1 && r.d[0].id === e.id, "GET /waste?id= returns the one entry for the edit page");
r = await j("GET", `/waste?id=${e.id}&site_id=site-lotus`);
ok(r.d.length === 0, "…but not to another site");

// AI hint
if (IMG) {
  const imageBase64 = fs.readFileSync(IMG).toString("base64");
  const t0 = Date.now();
  const plain = await j("POST", "/classify", { imageBase64, mimeType: "image/jpeg" });
  const t1 = Date.now();
  const hinted = await j("POST", "/classify", { imageBase64, mimeType: "image/jpeg", hint: "It's a green plastic toy block with a sticker, not a battery" });
  const t2 = Date.now();
  console.log(`      plain : ${plain.s} ${plain.d.result?.category} | ${plain.d.result?.item} (${((t1 - t0) / 1000).toFixed(1)}s, ${plain.d.model})`);
  console.log(`      hinted: ${hinted.s} ${hinted.d.result?.category} | ${hinted.d.result?.item} (${((t2 - t1) / 1000).toFixed(1)}s, ${hinted.d.model})`);
  ok(plain.s === 200 && plain.d.result.category === "Batteries", "AA battery photo → Batteries (new separate type)");
  ok(hinted.s === 200 && hinted.d.result.category !== "Batteries", "with a correction hint, the AI re-sorts it");
  const long = await j("POST", "/classify", { imageBase64, mimeType: "image/jpeg", hint: "x".repeat(5000) });
  ok(long.s === 200, "very long hint is trimmed, not an error");
}

console.log(`\n${pass} passed, ${fail} failed`);
