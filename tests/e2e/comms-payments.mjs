// Notifications, chat, UPI payment status, map locations and UPI ID validation.
const B = process.argv[2] || "http://localhost:3000/api";
const j = async (m, p, b) => {
  const r = await fetch(B + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined });
  return { s: r.status, d: await r.json() };
};
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else fail++; console.log(`${c ? "PASS" : "FAIL"}  ${msg}`); };
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const S = "site-sunrise";
const inbox = async (role, id) => (await j("GET", `/notifications?role=${role}&id=${id}`)).d;

// ── Registration: UPI + map location ────────────────────────
const stamp = Date.now().toString(36);
let r = await j("POST", "/sites", { org: `Pay Test ${stamp}`, type: "Society", area: "Pune", name: "Asha", pickup_days: [1], upi_id: "not a upi id" });
ok(r.s === 422, `bad UPI ID rejected → "${r.d.detail}"`);
r = await j("POST", "/sites", { org: `Pay Test ${stamp}`, type: "Society", area: "Pune", name: "Asha", pickup_days: [1], lat: 123, lng: 73 });
ok(r.s === 422, `latitude out of range rejected → "${r.d.detail}"`);
r = await j("POST", "/sites", { org: `Pay Test ${stamp}`, type: "Society", area: "Pune", name: "Asha", pickup_days: [1], upi_id: " Asha.Rao@OkHdfcBank ", upi_name: "Asha RWA", lat: 18.5204, lng: 73.8567 });
const site = r.d;
ok(r.s === 200 && site.upi_id === "asha.rao@okhdfcbank" && site.lat === 18.5204, "site saved with UPI ID (trimmed, lower-case) and map location");
r = await j("PATCH", `/sites/${site.id}`, { lat: null, lng: null });
ok(r.s === 200 && r.d.lat === null, "location can be cleared");
const meta = (await j("GET", "/meta")).d;
ok(typeof meta.givers.find((g) => g.id === "site-lotus").lat === "number", "demo sites have map locations");

// ── New listing → matching takers notified ──────────────────
const before = (await inbox("taker", "tk-seva")).unread;
const cleanBefore = (await inbox("taker", "tk-cleanearth")).items.length;
const textile = (await j("POST", "/waste", { site_id: S, date: today, category: "Textile & Fabric", est_weight: 6, notes: "TEST comms" })).d;
ok((await inbox("taker", "tk-seva")).unread === before + 1, "new Textile listing → Seva (reuse) notified");
ok((await inbox("taker", "tk-cleanearth")).items.length === cleanBefore, "…but not CleanEarth (can't take textiles)");

// ── Booking → site notified; schedule → taker notified ──────
const siteBefore = (await inbox("giver", S)).unread;
r = await j("POST", "/bookings", { taker_id: "tk-seva", pickup_date: tomorrow, items: [{ id: textile.id, offered_min: 0, offered_max: 0 }] });
ok(r.s === 200, "Seva books the textiles");
let sn = await inbox("giver", S);
ok(sn.unread === siteBefore + 1 && sn.items[0].kind === "request" && sn.items[0].text.includes("Seva"), `site notified: "${sn.items[0].text.slice(0, 70)}…"`);
await j("POST", `/waste/${textile.id}/schedule`, { by: "giver", actor_id: S, mode: "pickup", date: tomorrow, time_from: "10:00", time_to: "12:00" });
ok((await inbox("taker", "tk-seva")).items[0].kind === "schedule", "site confirms time → taker notified");

// ── Chat ────────────────────────────────────────────────────
r = await j("GET", `/chat?item_id=${textile.id}&role=taker&actor_id=tk-cleanearth`);
ok(r.s === 403, `outsider can't read the chat → "${r.d.detail}"`);
r = await j("POST", "/chat", { item_id: textile.id, role: "taker", actor_id: "tk-seva", text: "  Coming at 10:30 with a small van  " });
ok(r.s === 200 && r.d.text === "Coming at 10:30 with a small van" && r.d.from_name === "Seva Reuse Foundation", "taker sends a message (trimmed, named)");
r = await j("POST", "/chat", { item_id: textile.id, role: "taker", actor_id: "tk-seva", text: "   " });
ok(r.s === 422, "empty message rejected");
await j("POST", "/chat", { item_id: textile.id, role: "giver", actor_id: S, text: "Ok, use the service gate" });
r = await j("GET", `/chat?item_id=${textile.id}&role=giver&actor_id=${S}`);
ok(r.s === 200 && r.d.messages.length === 2 && r.d.messages[1].from_role === "giver", "both sides see the same 2-message thread");
ok((await inbox("giver", S)).items[0].kind === "message", "message → other side notified");
const fresh = (await j("POST", "/waste", { site_id: S, date: today, category: "Glass", est_weight: 5, notes: "TEST comms" })).d;
r = await j("GET", `/chat?item_id=${fresh.id}&role=giver&actor_id=${S}`);
ok(r.s === 409, `no chat before anyone books → "${r.d.detail}"`);

// ── Payments ────────────────────────────────────────────────
const glass = (await j("POST", "/waste", { site_id: site.id, date: today, category: "Glass", est_weight: 10, expected_min: 20, expected_max: 30, notes: "TEST pay" })).d;
await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, items: [{ id: glass.id }] });
r = await j("POST", `/waste/${glass.id}/collect`, { giver_agreed: true, by: "taker", collected_by: "Priya", actual_weight: 10, amount: 25, paid: false });
ok(r.s === 200 && r.d.payment_status === "unpaid", "collected with ₹25 to pay later → 'unpaid'");
r = await j("POST", `/waste/${glass.id}/payment`, { by: "taker", actor_id: "tk-seva", method: "upi" });
ok(r.s === 403, "another taker can't mark it paid");
r = await j("POST", `/waste/${glass.id}/payment`, { by: "taker", actor_id: "tk-cleanearth", method: "upi", ref: "  4321 8765  " });
ok(r.s === 200 && r.d.payment_status === "paid" && r.d.payment_method === "upi" && r.d.payment_ref === "4321 8765", "taker marks paid by UPI with reference");
ok((await inbox("giver", site.id)).items[0].kind === "payment", "site notified of the payment");
r = await j("POST", `/waste/${glass.id}/payment`, { by: "giver", actor_id: site.id, method: "cash" });
ok(r.s === 409, `can't pay twice → "${r.d.detail}"`);
const p2 = (await j("POST", "/waste", { site_id: site.id, date: today, category: "Plastic", est_weight: 4, notes: "TEST pay" })).d;
await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, items: [{ id: p2.id }] });
r = await j("POST", `/waste/${p2.id}/collect`, { giver_agreed: true, by: "giver", collected_by: "Priya", actual_weight: 4, amount: 48, paid: true, payment_method: "cash" });
ok(r.s === 200 && r.d.payment_status === "paid" && r.d.payment_method === "cash" && r.d.paid_marked_by === "giver", "paid in cash at pickup");
const p3 = (await j("POST", "/waste", { site_id: site.id, date: today, category: "Plastic", est_weight: 4, notes: "TEST pay" })).d;
await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, items: [{ id: p3.id }] });
r = await j("POST", `/waste/${p3.id}/collect`, { giver_agreed: true, by: "taker", collected_by: "Priya", actual_weight: 4, amount: 0 });
ok(r.s === 200 && r.d.payment_status === null, "free pickup → no payment status");
r = await j("POST", `/waste/${p3.id}/payment`, { by: "taker", actor_id: "tk-cleanearth", method: "cash" });
ok(r.s === 409, "nothing to pay for a free item");
const pur = (await j("GET", `/purchases?taker_id=tk-cleanearth&month=${today.slice(0, 7)}`)).d;
ok(pur.rows.some((x) => x.id === glass.id && x.payment_status === "paid" && x.payment_method === "upi"), "My purchases shows payment method");

// ── Cancel → other side notified; mark read ─────────────────
const c = (await j("POST", "/waste", { site_id: S, date: today, category: "Reusable items", est_weight: 12, notes: "TEST comms" })).d;
await j("POST", "/bookings", { taker_id: "tk-seva", pickup_date: tomorrow, items: [{ id: c.id }] });
await j("POST", `/waste/${c.id}/cancel-booking`, { by: "giver" });
ok((await inbox("taker", "tk-seva")).items[0].kind === "cancelled", "site cancels → taker notified");
await j("POST", "/notifications", { role: "taker", id: "tk-seva" });
ok((await inbox("taker", "tk-seva")).unread === 0, "mark all read → 0 unread");
r = await j("GET", "/notifications?role=nobody&id=x");
ok(r.s === 422, "notifications need a valid role");

console.log(`\n${pass} passed, ${fail} failed`);
