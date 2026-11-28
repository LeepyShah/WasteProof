// End-to-end checks for registration, multi-item requests, prices and purchases.
const B = process.argv[2] || "http://localhost:3000/api";
const j = async (m, p, b) => {
  const r = await fetch(B + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined });
  return { s: r.status, d: await r.json() };
};
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else fail++; console.log(`${c ? "PASS" : "FAIL"}  ${msg}`); };
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const stamp = Date.now().toString(36);

// ── Register a giver ────────────────────────────────────────
let r = await j("POST", "/sites", { org: "x", type: "Hostel", area: "Pune", name: "A B", pickup_days: [1] });
ok(r.s === 422, `giver: too-short name rejected → "${r.d.detail}"`);
r = await j("POST", "/sites", { org: `Test Hostel ${stamp}`, type: "Hostel", area: "Pune", name: "Asha Rao", pickup_days: [] });
ok(r.s === 422, `giver: no pickup days rejected → "${r.d.detail}"`);
r = await j("POST", "/sites", { org: "lotus bay hotel", type: "Hotel", area: "Bengaluru", name: "Dup", pickup_days: [1] });
ok(r.s === 409, `giver: duplicate org (case-insensitive) rejected → "${r.d.detail}"`);
r = await j("POST", "/sites", { org: `Test Hostel ${stamp}`, type: "Hostel", area: "Kothrud, Pune", address: "", name: "Asha Rao", title: "Warden", pickup_days: [1, 3, 5, 5, 9] });
const site = r.d;
ok(r.s === 200 && site.id.startsWith("site-") && JSON.stringify(site.pickup_days) === "[1,3,5]" && site.demo === false, `giver registered: ${site.id}, pickup days cleaned to ${JSON.stringify(site.pickup_days)}`);
let meta = (await j("GET", "/meta")).d;
ok(meta.givers.some((g) => g.id === site.id), "new giver appears in /meta immediately");

// ── Register takers ─────────────────────────────────────────
r = await j("POST", "/takers", { org: `Test NGO ${stamp}`, name: "Ravi", taker_type: "reuse", accepts: ["Textile & Fabric", "Glass"] });
ok(r.s === 422, `taker: reuse NGO can't accept Glass → "${r.d.detail}"`);
r = await j("POST", "/takers", { org: `Test Scrap ${stamp}`, name: "Raju", taker_type: "scrap", accepts: ["Plastic", "Glass", "E-waste"], ewaste_authorised: true, registration_no: "" });
ok(r.s === 422, `taker: authorised without reg. no. rejected → "${r.d.detail}"`);
r = await j("POST", "/takers", { org: `Test Kabadi ${stamp}`, name: "Raju", taker_type: "scrap", accepts: ["Plastic", "Glass", "E-waste", "Batteries"], ewaste_authorised: false });
const kabadi = r.d;
ok(r.s === 200 && !kabadi.accepts.includes("E-waste") && !kabadi.accepts.includes("Batteries"), `unauthorised scrap dealer: e-waste/batteries silently dropped → accepts ${JSON.stringify(kabadi.accepts)}`);
r = await j("POST", "/takers", { org: `Test Recycler ${stamp}`, name: "Neha", taker_type: "scrap", accepts: ["Plastic", "Glass", "E-waste", "Batteries", "Reusable items"], ewaste_authorised: true, registration_no: "MH-EW-777" });
ok(r.s === 422, `scrap dealer can't take Reusable items → "${r.d.detail}"`);
r = await j("POST", "/takers", { org: `Test Recycler ${stamp}`, name: "Neha", taker_type: "scrap", accepts: ["Plastic", "Glass", "E-waste", "Batteries"], ewaste_authorised: true, registration_no: "MH-EW-777" });
const recycler = r.d;
ok(r.s === 200 && recycler.accepts.includes("Batteries"), "authorised recycler registered with E-waste + Batteries");

// ── Giver logs items with prices ────────────────────────────
const log = (category, extra = {}) => j("POST", "/waste", { site_id: site.id, date: today, category, est_weight: 10, ...extra });
r = await log("Plastic", { expected_min: 120, expected_max: 80 });
ok(r.s === 422, `expected price from > to rejected → "${r.d.detail}"`);
const plastic = (await log("Plastic", { expected_min: 80, expected_max: 120, notes: "TEST bottles" })).d;
const glass = (await log("Glass", { expected_min: 30, expected_max: 50, notes: "TEST glass" })).d;
const chairs = (await log("Reusable items", { expected_min: 200, expected_max: 300, notes: "TEST 2 chairs" })).d;
const batt = (await log("Batteries", { expected_min: null, expected_max: null, notes: "TEST cells" })).d;
const wet = (await log("Wet / Organic", { expected_min: 0, expected_max: 0, notes: "TEST wet" })).d;
ok(plastic.expected_min === 80 && batt.expected_min === null && wet.expected_max === 0, "prices stored: range / open to offers / free");

// ── Visibility ──────────────────────────────────────────────
const seeK = (await j("GET", `/waste?status=available&taker_id=${kabadi.id}&site_id=${site.id}`)).d.map((x) => x.category).sort();
ok(JSON.stringify(seeK) === JSON.stringify(["Glass", "Plastic"]), `unauthorised kabadi sees only ${JSON.stringify(seeK)} (no batteries, chairs, wet)`);
const seeR = (await j("GET", `/waste?status=available&taker_id=${recycler.id}&site_id=${site.id}`)).d.map((x) => x.category).sort();
ok(seeR.includes("Batteries"), `authorised recycler sees batteries: ${JSON.stringify(seeR)}`);

// ── Multi-item requests ─────────────────────────────────────
r = await j("POST", "/bookings", { taker_id: kabadi.id, pickup_date: tomorrow, items: [{ id: plastic.id }, { id: batt.id }] });
ok(r.s === 403, `kabadi can't request batteries → "${r.d.detail}"`);
const otherSite = (await j("GET", `/waste?status=available&taker_id=${kabadi.id}`)).d.find((x) => x.site_id !== site.id);
if (otherSite) {
  r = await j("POST", "/bookings", { taker_id: kabadi.id, pickup_date: tomorrow, items: [{ id: plastic.id }, { id: otherSite.id }] });
  ok(r.s === 422, `items from two sites in one request rejected → "${r.d.detail}"`);
}
r = await j("POST", "/bookings", { taker_id: kabadi.id, pickup_date: tomorrow, items: [{ id: plastic.id, offered_min: 100, offered_max: 70 }] });
ok(r.s === 422, `offer from > to rejected → "${r.d.detail}"`);
r = await j("POST", "/bookings", { taker_id: kabadi.id, pickup_date: tomorrow, items: [{ id: plastic.id, offered_min: 70, offered_max: 100 }, { id: glass.id }] });
ok(r.s === 200 && r.d.count === 2, "kabadi requests plastic + glass in ONE request");
const [p2, g2] = [r.d.items.find((x) => x.id === plastic.id), r.d.items.find((x) => x.id === glass.id)];
ok(p2.offered_min === 70 && p2.offered_max === 100 && g2.offered_min === 30 && g2.offered_max === 50 && p2.booking_id === g2.booking_id,
  "each item keeps its own offer (blank offer = expected), both share one booking id");
// Someone else now tries to grab plastic + chairs: all-or-nothing.
const seva = meta.takers.find((t) => t.id === "tk-seva");
r = await j("POST", "/bookings", { taker_id: recycler.id, pickup_date: tomorrow, items: [{ id: plastic.id }, { id: batt.id }] });
ok(r.s === 409, `request including an already-booked item fails → "${r.d.detail}"`);
const battNow = (await j("GET", `/waste?site_id=${site.id}`)).d.find((x) => x.id === batt.id);
ok(battNow.status === "available", "…and nothing was booked (batteries still Available)");
r = await j("POST", "/bookings", { taker_id: "tk-mitti", pickup_date: tomorrow, items: [{ id: wet.id }] });
ok(r.s === 422, `wet waste in a request forces pickup today → "${r.d.detail}"`);
r = await j("POST", "/bookings", { taker_id: seva.id, pickup_date: tomorrow, items: [{ id: chairs.id, offered_min: 100, offered_max: 300 }] });
ok(r.s === 200, "Seva requests the chairs (₹100–300 offer)");

// ── Collect + final price → purchases ───────────────────────
r = await j("POST", `/waste/${plastic.id}/collect`, { giver_agreed: true, collected_by: "Raju", actual_weight: 9.5, amount: 90 });
ok(r.s === 200 && r.d.amount === 90, "plastic collected, final ₹90");
r = await j("POST", `/waste/${glass.id}/collect`, { giver_agreed: true, collected_by: "Raju", actual_weight: 10.2, amount: 30, actual_is_estimated: true });
ok(r.s === 200, "glass collected, final ₹30 (weight estimated)");
const pur = (await j("GET", `/purchases?taker_id=${kabadi.id}&month=${today.slice(0, 7)}`)).d;
ok(pur.totals.count === 2 && pur.totals.paid === 120 && pur.by_category.find((c) => c.category === "Plastic").paid === 90,
  `My purchases: ${pur.totals.count} rows, total ₹${pur.totals.paid}, by type ${JSON.stringify(pur.by_category.map((c) => [c.category, c.paid]))}`);
ok(pur.rows.find((x) => x.category === "Glass").weight_estimated === true, "purchases mark estimated weights");
r = await j("GET", `/purchases?taker_id=nope`);
ok(r.s === 404, "purchases for unknown taker → 404");

// ── Cancel clears the offer ─────────────────────────────────
r = await j("POST", `/waste/${chairs.id}/cancel-booking`);
ok(r.s === 200 && r.d.status === "available" && r.d.offered_min === null && r.d.booking_id === null, "cancel → Available, offer cleared");

// ── Edit profiles ───────────────────────────────────────────
r = await j("PATCH", `/sites/${site.id}`, { pickup_days: [0, 1, 2, 3, 4, 5, 6], org: `Test Hostel ${stamp} Renamed` });
ok(r.s === 200 && r.d.pickup_days.length === 7, "giver edits pickup days + name");
const renamed = (await j("GET", `/waste?site_id=${site.id}`)).d.every((x) => x.site_name.endsWith("Renamed"));
ok(renamed, "renaming the site updates its entries' site name");
r = await j("PATCH", `/takers/${kabadi.id}`, { ewaste_authorised: true, registration_no: "" });
ok(r.s === 422, `taker can't become authorised without reg. no. → "${r.d.detail}"`);
const st = (await j("GET", `/stats?site_id=${site.id}&month=${today.slice(0, 7)}`)).d;
ok(st.totals.total_items === 5 && st.pickup_days.length === 7, `stats work for the new site (${st.totals.total_items} entries, ₹${st.totals.amount} received)`);

console.log(`\n${pass} passed, ${fail} failed`);
