// "I don't know the weight": giver logs without a weight, taker offers per kg or a total,
// the real weight is recorded at pickup, and reports never treat an unknown weight as 0.
const B = process.argv[2] || "http://localhost:3000/api";
const j = async (m, p, b) => {
  const r = await fetch(B + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined });
  return { s: r.status, d: await r.json() };
};
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else fail++; console.log(`${c ? "PASS" : "FAIL"}  ${msg}`); };
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const S = "site-greenvalley";
const PHOTO = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z";
const stock = (await j("GET", "/meta")).d.photos["Metal & Scrap"];

// ── Logging without a weight ────────────────────────────────
let r = await j("POST", "/waste", { site_id: S, date: today, category: "Metal & Scrap", weight_unknown: true, est_weight: null, notes: "TEST uw no photo" });
ok(r.s === 422, `unknown weight without a photo → refused: "${r.d.detail}"`);
r = await j("POST", "/waste", { site_id: S, date: today, category: "Metal & Scrap", weight_unknown: true, est_weight: null, photo_url: stock, notes: "TEST uw stock photo" });
ok(r.s === 422, "unknown weight with only a stock photo → refused (a real photo is required)");
r = await j("POST", "/waste", { site_id: S, date: today, category: "Metal & Scrap", est_weight: 0, notes: "TEST uw zero" });
ok(r.s === 422, `weight 0 is not "unknown" → refused: "${r.d.detail}"`);
r = await j("POST", "/waste", { site_id: S, date: today, category: "Metal & Scrap", weight_unknown: true, est_weight: null, photo_url: PHOTO, bag_count: 2, notes: "TEST uw scrap" });
const scrap = r.d;
ok(r.s === 200 && scrap.est_weight === null && scrap.bag_count === 2 && scrap.expected_min === null, "logged with photo, no weight, 2 bags, no price (open to offers)");

const listed = (await j("GET", `/waste?id=${scrap.id}&site_id=${S}`)).d[0];
ok(listed.est_weight === null && !JSON.stringify(listed).includes('"est_weight":0'), "listing keeps the weight unknown (null, never 0)");

// ── Full flow: offer ₹10/kg → weigh 8 kg → final ₹80 ────────
r = await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, items: [{ id: scrap.id, offer_mode: "per_kg", offer_rate: 0 }] });
ok(r.s === 422, `rate per kg of ₹0 → refused: "${r.d.detail}"`);
r = await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, items: [{ id: scrap.id, offer_mode: "per_kg", offer_rate: 10 }] });
ok(r.s === 200 && r.d.items[0].offer_mode === "per_kg" && r.d.items[0].offer_rate === 10 && r.d.items[0].offered_min === null, "taker offers ₹10 per kg");

r = await j("POST", `/waste/${scrap.id}/collect`, { by: "taker", collected_by: "Priya", actual_weight: 8, giver_agreed: false });
ok(r.s === 422, `without "Giver agreed to this weight and amount" → refused: "${r.d.detail}"`);
r = await j("POST", `/waste/${scrap.id}/collect`, { by: "taker", collected_by: "Priya", giver_agreed: true });
ok(r.s === 422, `per-kg item without an actual weight → refused: "${r.d.detail}"`);
r = await j("POST", `/waste/${scrap.id}/collect`, { by: "taker", collected_by: "Priya", actual_weight: 8, actual_is_estimated: false, amount: 5, giver_agreed: true, paid: true, payment_method: "upi" });
ok(r.s === 200 && r.d.actual_weight === 8 && r.d.amount === 80, `weighed 8 kg → final amount ₹${r.d.amount} (server ignores a typed ₹5 and calculates 10 × 8)`);
ok(r.d.actual_is_estimated === false && r.d.giver_agreed === true && r.d.payment_status === "paid", "labelled Weighed, giver agreement stored, payment recorded");

const pur = (await j("GET", `/purchases?taker_id=tk-cleanearth&month=${today.slice(0, 7)}`)).d;
const row = pur.rows.find((x) => x.id === scrap.id);
ok(row && row.weight === 8 && row.paid === 80, "My purchases uses the actual weight after collection (8 kg, ₹80)");

// ── One total amount, not sold by weight (e.g. chairs) ──────
const chairs = (await j("POST", "/waste", { site_id: S, date: today, category: "Reusable items", weight_unknown: true, est_weight: null, photo_url: PHOTO, notes: "TEST uw 2 chairs" })).d;
r = await j("POST", "/bookings", { taker_id: "tk-seva", pickup_date: tomorrow, items: [{ id: chairs.id, offer_mode: "total", offered_min: 300, offered_max: 300 }] });
ok(r.s === 200 && r.d.items[0].offer_mode === "total" && r.d.items[0].offered_min === 300, "taker offers one total amount (₹300) for the chairs");
r = await j("POST", `/waste/${chairs.id}/collect`, { by: "giver", collected_by: "Meera", amount: 300, giver_agreed: true, paid: true, payment_method: "cash" });
ok(r.s === 200 && r.d.actual_weight === null && r.d.amount === 300, "collected without weighing — final ₹300 entered, weight stays unknown");

// ── Reports never show NaN or count unknown as 0 ────────────
const pending = (await j("POST", "/waste", { site_id: S, date: today, category: "Metal & Scrap", weight_unknown: true, est_weight: null, photo_url: PHOTO, notes: "TEST uw pending" })).d;
const st = (await j("GET", `/stats?site_id=${S}&month=${today.slice(0, 7)}`)).d;
const nums = JSON.stringify(st.totals) + JSON.stringify(st.daily) + JSON.stringify(st.by_category);
ok(!/NaN|null,"total_weight"/.test(nums) && Number.isFinite(st.totals.total_weight) && Number.isFinite(st.avg_daily_kg), "dashboard numbers have no NaN");
ok(st.totals.awaiting_weight === 2, `dashboard: ${st.totals.awaiting_weight} items awaiting weight (the pending one + the unweighed chairs)`);
ok(st.items.some((i) => i.id === scrap.id && i.actual_weight === 8), "dashboard/report use the actual 8 kg for the collected scrap");
const p2 = (await j("GET", `/purchases?taker_id=tk-seva&month=${today.slice(0, 7)}`)).d;
ok(Number.isFinite(p2.totals.weight) && p2.totals.awaiting_weight >= 1 && p2.rows.find((x) => x.id === chairs.id).weight === null, "purchases: chairs listed with no weight, counted as awaiting, totals finite");

// ── Existing data and edits keep working ────────────────────
const old = (await j("GET", `/waste?site_id=${S}&status=collected`)).d.find((i) => !i.notes.startsWith("TEST"));
ok(old && typeof old.est_weight === "number", "existing entries still have their weights");
r = await j("PATCH", `/waste/${pending.id}`, { site_id: S, date: today, category: "Metal & Scrap", est_weight: 14, weight_unknown: false, photo_url: PHOTO, notes: "TEST uw now weighed" });
ok(r.s === 200 && r.d.est_weight === 14, "giver can add the weight later by editing the entry");

console.log(`\n${pass} passed, ${fail} failed`);
