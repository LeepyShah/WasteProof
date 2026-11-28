// Project-plan rules: pickup days & missed days, wet waste same day, ready compost,
// e-waste only to authorised recyclers, estimated weights, pickup record.
const B = process.argv[2] || "http://localhost:3000/api";
let pass = 0, fail = 0;
const j = async (method, path, body) => {
  const r = await fetch(B + path, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json() };
};
const ok = (cond, msg) => { if (cond) pass++; else fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); };
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const all = (await j("GET", "/waste")).data;
const c = {};
all.forEach((x) => (c[x.status] = (c[x.status] || 0) + 1));
console.log("seed:", all.length, c, "newest", all[0].date, "| ready compost:", all.filter((x) => x.category === "Ready compost").length);
ok(all.every((x) => typeof x.is_estimated === "boolean"), "every entry has is_estimated");
ok(all.filter((x) => x.site_id === "site-lotus").every((x) => !x.is_estimated), "Lotus (has scale) entries are weighed");
// Seeded rows only: entries people add by hand may leave the (optional) bag count blank.
ok(all.filter((x) => x.site_id === "site-greenvalley" && /^d/.test(x.created_at) && !x.ai && !x.photo_url.startsWith("data:") && !x.notes.startsWith("TEST")).every((x) => x.is_estimated && x.bag_count > 0), "GreenValley (no scale) sample entries estimated with bag count");
ok(!all.some((x) => x.category === "E-waste" && x.booked_by_id && x.booked_by_id !== "tk-cleanearth"), "e-waste only ever booked by authorised recycler");
ok(all.filter((x) => x.category === "Wet / Organic" && x.status === "collected").every((x) => new Date(x.collected_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) === x.date), "all collected wet waste was picked up the same day");

// taker visibility
const seva = (await j("GET", "/waste?status=available&taker_id=tk-seva")).data;
ok(seva.every((x) => ["Reusable items", "Textile & Fabric"].includes(x.category)), `Seva sees only its types (${seva.length} items)`);
const sevaGlass = (await j("GET", "/waste?status=available&taker_id=tk-seva&category=Glass")).data;
ok(sevaGlass.length === 0, "Seva asking for Glass gets nothing");

// create entries
const mk = async (category, extra = {}) => (await j("POST", "/waste", { site_id: "site-sunrise", date: today, category, est_weight: 12, bag_count: 2, notes: "TEST rules", ...extra })).data;
const ew = await mk("E-waste");
ok(ew.status === "available" && ew.is_estimated === true && ew.bag_count === 2, "new entry → Available, estimated by default, bags saved");
let r = await j("POST", "/bookings", { taker_id: "tk-seva", pickup_date: tomorrow, items: [{ id: ew.id }] });
ok(r.status === 403, `NGO can't take e-waste → ${r.status} "${r.data.detail}"`);
r = await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, items: [{ id: ew.id }] });
ok(r.status === 200, "authorised recycler can book e-waste");

const wet = await mk("Wet / Organic");
r = await j("POST", "/bookings", { taker_id: "tk-mitti", pickup_date: tomorrow, items: [{ id: wet.id }] });
ok(r.status === 422, `wet waste booked for tomorrow rejected → "${r.data.detail}"`);
r = await j("POST", "/bookings", { taker_id: "tk-mitti", pickup_date: today, items: [{ id: wet.id }] });
ok(r.status === 200, "wet waste booked for today accepted");
r = await j("POST", `/waste/${wet.id}/collect`, { giver_agreed: true, collected_by: "Suresh", actual_weight: 11, actual_is_estimated: true, collected_at: new Date(Date.now() + 864e5).toISOString() });
ok(r.status === 422, "pickup time in the future rejected");
const at = new Date(Date.now() - 60_000).toISOString();
r = await j("POST", `/waste/${wet.id}/collect`, { giver_agreed: true, collected_by: "Suresh Gowda", actual_weight: 11, actual_is_estimated: true, collected_at: at, amount: null });
ok(r.status === 200 && r.data.actual_is_estimated === true && r.data.collected_at === at, "pickup record saves who, when (custom time), weight (estimated), amount");

const compost = await mk("Ready compost");
r = await j("POST", "/bookings", { taker_id: "tk-cleanearth", pickup_date: tomorrow, items: [{ id: compost.id }] });
ok(r.status === 403, "scrap dealer can't take ready compost");
r = await j("POST", "/bookings", { taker_id: "tk-mitti", pickup_date: tomorrow, items: [{ id: compost.id }] });
ok(r.status === 200, "compost user can take ready compost");

r = await j("POST", "/waste", { site_id: "site-sunrise", date: tomorrow, category: "Glass", est_weight: 3 });
ok(r.status === 422, "future-dated entry rejected");

// stats
const month = today.slice(0, 7);
for (const site of ["site-greenvalley", "site-lotus", "site-sunrise"]) {
  const s = (await j("GET", `/stats?site_id=${site}&month=${month}`)).data;
  const wrong = s.daily.filter((d) => d.missed && (!d.scheduled || d.picked_up || d.date >= today));
  ok(wrong.length === 0, `${site}: missed = scheduled & past & no pickup | missed ${s.totals.missed_days}/${s.totals.scheduled_days} [${s.missed_dates.map((d) => d.slice(8)).join(",")}] avg ${s.avg_daily_kg} kg/day`);
}
const gv = (await j("GET", `/stats?site_id=site-greenvalley&month=${month}`)).data;
ok(gv.daily.filter((d) => new Date(d.date + "T12:00:00Z").getUTCDay() === 0).every((d) => !d.scheduled), "GreenValley Sundays are not pickup days");

console.log(`
${pass} passed, ${fail} failed`);
