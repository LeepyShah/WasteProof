// Handover scheduling: taker proposes (pickup / drop-off + time), site confirms or changes.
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

// Migration v3 → v4
const meta = (await j("GET", "/meta")).d;
const all = (await j("GET", "/waste")).d;
ok(all.every((i) => "handover_mode" in i && "schedule_status" in i), "v3 → v4 migration: every entry has handover fields");
ok(all.filter((i) => i.status === "collected").every((i) => i.handover_mode === "pickup" || i.handover_mode === "dropoff"), "every collection records how it was handed over");
ok(meta.takers.find((t) => t.id === "tk-cleanearth").accepts_dropoff === true && meta.takers.find((t) => t.id === "tk-mitti").accepts_dropoff === false, "demo takers got drop-off settings (CleanEarth yes, Mitti no)");

// Fresh items for the test
const log = async (category) => (await j("POST", "/waste", { site_id: S, date: today, category, est_weight: 8, expected_min: 50, expected_max: 80, notes: "TEST handover" })).d;
const paper = await log("Paper & Cardboard");
const glass = await log("Glass");
const wet = await log("Wet / Organic");

// Taker proposes a drop-off + time
let r = await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, handover_mode: "dropoff", time_from: "11:00", time_to: "10:00", items: [{ id: paper.id }, { id: glass.id }] });
ok(r.s === 422, `window ending before it starts rejected → "${r.d.detail}"`);
r = await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, handover_mode: "dropoff", time_from: "9:5", items: [{ id: paper.id }] });
ok(r.s === 422, `bad time format rejected → "${r.d.detail}"`);
r = await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, handover_mode: "dropoff", time_from: "10:00", time_to: "12:00", items: [{ id: paper.id }, { id: glass.id }] });
ok(r.s === 200 && r.d.items.every((i) => i.handover_mode === "dropoff" && i.schedule_status === "proposed" && i.schedule_by === "taker" && i.pickup_time_from === "10:00"),
  "taker proposes drop-off 10–12 tomorrow → both items 'proposed'");

r = await j("POST", "/bookings", { taker_id: "tk-mitti", pickup_date: today, handover_mode: "dropoff", items: [{ id: wet.id }] });
ok(r.s === 422, `drop-off to a taker who doesn't accept them rejected → "${r.d.detail}"`);
r = await j("POST", "/bookings", { taker_id: "tk-mitti", pickup_date: today, time_from: "17:00", time_to: "18:30", items: [{ id: wet.id }] });
ok(r.s === 200 && r.d.items[0].handover_mode === "pickup", "default handover = taker comes to the site");

// Who may change it
r = await j("POST", `/waste/${paper.id}/schedule`, { by: "giver", actor_id: "site-lotus", mode: "pickup", date: tomorrow });
ok(r.s === 403, `another site can't change it → "${r.d.detail}"`);
r = await j("POST", `/waste/${paper.id}/schedule`, { by: "taker", actor_id: "tk-seva", mode: "pickup", date: tomorrow });
ok(r.s === 403, `another taker can't change it → "${r.d.detail}"`);

// Site confirms/changes: taker should come instead, 3–4 pm, with instructions
r = await j("POST", `/waste/${paper.id}/schedule`, { by: "giver", actor_id: S, mode: "pickup", date: tomorrow, time_from: "15:00", time_to: "16:00", note: "Use the service gate" });
ok(r.s === 200 && r.d.count === 2, "site changes it → applied to BOTH items in the request");
let g = (await j("GET", `/waste?site_id=${S}&status=booked`)).d.filter((i) => [paper.id, glass.id].includes(i.id));
ok(g.every((i) => i.schedule_status === "confirmed" && i.schedule_by === "giver" && i.handover_mode === "pickup" && i.pickup_time_from === "15:00" && i.schedule_note === "Use the service gate"),
  "both now 'confirmed by site', taker comes 3–4 pm, note saved");

// Taker asks for a change → back to proposed
r = await j("POST", `/waste/${glass.id}/schedule`, { by: "taker", actor_id: "tk-cleanearth", mode: "dropoff", date: tomorrow, time_from: "09:00", time_to: "10:00", note: "Can you drop it at our yard?" });
g = (await j("GET", `/waste?site_id=${S}&status=booked`)).d.filter((i) => [paper.id, glass.id].includes(i.id));
ok(r.s === 200 && g.every((i) => i.schedule_status === "proposed" && i.schedule_by === "taker" && i.handover_mode === "dropoff"), "taker asks for a change → back to 'waiting for site'");

// Wet waste: handover must be today
r = await j("POST", `/waste/${wet.id}/schedule`, { by: "giver", actor_id: S, mode: "pickup", date: tomorrow });
ok(r.s === 422, `moving wet waste to tomorrow rejected → "${r.d.detail}"`);
r = await j("POST", `/waste/${wet.id}/schedule`, { by: "giver", actor_id: S, mode: "pickup", date: today, time_from: "18:00", time_to: "19:00" });
ok(r.s === 200, "wet waste confirmed for today 6–7 pm");

// Past date + unbooked item
r = await j("POST", `/waste/${paper.id}/schedule`, { by: "giver", actor_id: S, mode: "pickup", date: "2020-01-01" });
ok(r.s === 422, `past date rejected → "${r.d.detail}"`);

// Cancel clears the plan; collecting keeps the mode
r = await j("POST", `/waste/${wet.id}/cancel-booking`);
ok(r.s === 200 && r.d.handover_mode === null && r.d.schedule_status === null && r.d.pickup_time_from === null, "cancel clears the handover plan");
r = await j("POST", `/waste/${paper.id}/collect`, { giver_agreed: true, collected_by: "Site staff (dropped off)", actual_weight: 7.8, amount: 60 });
ok(r.s === 200 && r.d.handover_mode === "dropoff", "collection keeps how it was handed over (drop-off)");
r = await j("POST", `/waste/${wet.id}/schedule`, { by: "giver", actor_id: S, mode: "pickup", date: today });
ok(r.s === 409, "can't schedule an item that isn't booked");

// Taker profile: drop-off needs an address
const t = (await j("POST", "/takers", { org: `Test Yard ${Date.now().toString(36)}`, name: "Imran", taker_type: "scrap", accepts: ["Plastic"], accepts_dropoff: true, address: "" }));
ok(t.s === 422, `accepting drop-offs without an address rejected → "${t.d.detail}"`);

console.log(`\n${pass} passed, ${fail} failed`);
