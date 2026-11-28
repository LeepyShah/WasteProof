import { randomBytes } from "crypto";
import { RESTRICTED, SITE_TYPES, TAKER_TYPES } from "../constants";
import type { Giver, Taker, TakerType } from "../types";
import { HttpError, type DB } from "./db";

const clean = (v: unknown, max = 120) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 24) || "x";
const newId = (prefix: string, name: string) => `${prefix}-${slugify(name)}-${randomBytes(2).toString("hex")}`;

/** Optional map location: both numbers within range, or both null. */
function parseLoc(lat: unknown, lng: unknown) {
  if ((lat === null || lat === undefined || lat === "") && (lng === null || lng === undefined || lng === "")) return { lat: null, lng: null };
  const a = Number(lat), o = Number(lng);
  if (!Number.isFinite(a) || !Number.isFinite(o) || a < -90 || a > 90 || o < -180 || o > 180) throw new HttpError(422, "That map location isn't valid — tap the map again");
  return { lat: Math.round(a * 1e6) / 1e6, lng: Math.round(o * 1e6) / 1e6 };
}

// UPI virtual payment address, e.g. "name@okhdfcbank" (NPCI format).
const UPI_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export const findSite = (db: DB, id: string | null | undefined) => db.sites.find((s) => s.id === id);
export const findTaker = (db: DB, id: string | null | undefined) => db.takers.find((t) => t.id === id);

export function requireSite(db: DB, id: string | null | undefined) {
  const s = findSite(db, id);
  if (!s) throw new HttpError(404, "This site isn't registered (it may have been reset). Please choose it again.");
  return s;
}
export function requireTaker(db: DB, id: string | null | undefined) {
  const t = findTaker(db, id);
  if (!t) throw new HttpError(404, "This taker isn't registered (it may have been reset). Please choose it again.");
  return t;
}

/** Can this taker take this waste type? (type list + e-waste authorisation) */
export const canTake = (t: Taker, category: string) => t.accepts.includes(category) && (!RESTRICTED.includes(category) || t.ewaste_authorised);

function assertUniqueOrg(list: { id: string; org: string }[], org: string, selfId?: string) {
  if (list.some((x) => x.id !== selfId && x.org.toLowerCase() === org.toLowerCase()))
    throw new HttpError(409, `“${org}” is already registered. Pick it from the list on the home page instead.`);
}

/* ── Givers (sites) ─────────────────────────────────────────── */

export interface SiteInput {
  org: string;
  type: string;
  address: string;
  area: string;
  pickup_days: number[];
  name: string;
  title: string;
  lat: number | null;
  lng: number | null;
  upi_id: string;
  upi_name: string;
}

export function validateSite(db: DB, b: Partial<SiteInput>, selfId?: string): Omit<Giver, "id"> {
  const org = clean(b.org, 80);
  const name = clean(b.name, 60);
  const area = clean(b.area, 80);
  const address = clean(b.address, 200);
  const title = clean(b.title, 60) || "Site contact";
  const type = SITE_TYPES.includes(String(b.type)) ? String(b.type) : "";
  const days = Array.isArray(b.pickup_days) ? [...new Set(b.pickup_days.map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort() : [];

  if (org.length < 2) throw new HttpError(422, "Enter the name of your society, hostel, hotel or complex");
  if (!type) throw new HttpError(422, "Choose what kind of place it is");
  if (name.length < 2) throw new HttpError(422, "Enter the contact person's name");
  if (area.length < 2) throw new HttpError(422, "Enter the area and city (e.g. HSR Layout, Bengaluru)");
  if (days.length === 0) throw new HttpError(422, "Choose at least one pickup day — missed days are counted from these");
  const upi_id = clean(b.upi_id, 80).replace(/\s/g, "").toLowerCase();
  if (upi_id && !UPI_RE.test(upi_id)) throw new HttpError(422, "That UPI ID doesn't look right — it should look like name@bank");
  const upi_name = clean(b.upi_name, 60);
  assertUniqueOrg(db.sites, org, selfId);
  return { org, type, address, area, pickup_days: days, name, title, ...parseLoc(b.lat, b.lng), upi_id, upi_name };
}

export function createSite(db: DB, b: Partial<SiteInput>): Giver {
  const site: Giver = { id: newId("site", b.org ?? ""), ...validateSite(db, b), demo: false, created_at: new Date().toISOString() };
  db.sites.push(site);
  return site;
}

export function updateSite(db: DB, id: string, b: Partial<SiteInput>): Giver {
  const site = requireSite(db, id);
  Object.assign(site, validateSite(db, { ...site, ...b }, id));
  // Keep denormalised names on this site's entries in sync.
  for (const i of db.waste) if (i.site_id === id) { i.site_name = site.org; i.site_area = site.area; }
  return site;
}

/* ── Takers ─────────────────────────────────────────────────── */

export interface TakerInput {
  org: string;
  name: string;
  title: string;
  taker_type: TakerType;
  accepts: string[];
  ewaste_authorised: boolean;
  registration_no: string;
  area: string;
  address: string;
  accepts_dropoff: boolean;
  lat: number | null;
  lng: number | null;
}

export function validateTaker(db: DB, b: Partial<TakerInput>, selfId?: string): Omit<Taker, "id"> {
  const org = clean(b.org, 80);
  const name = clean(b.name, 60);
  const title = clean(b.title, 60) || "Collector";
  const tt = b.taker_type && b.taker_type in TAKER_TYPES ? b.taker_type : null;
  if (org.length < 2) throw new HttpError(422, "Enter your organisation or your own name");
  if (name.length < 2) throw new HttpError(422, "Enter the contact person's name");
  if (!tt) throw new HttpError(422, "Choose what kind of taker you are");

  const allowed = TAKER_TYPES[tt].allowed;
  const accepts = Array.isArray(b.accepts) ? [...new Set(b.accepts.map(String))] : [];
  const notAllowed = accepts.filter((c) => !allowed.includes(c));
  if (notAllowed.length) throw new HttpError(422, `The “${TAKER_TYPES[tt].label}” type can't take: ${notAllowed.join(", ")}`);

  // Plan: e-waste only if authorised; only scrap dealers/recyclers can be authorised.
  const authorised = tt === "scrap" && b.ewaste_authorised === true;
  const registration_no = clean(b.registration_no, 40);
  if (authorised && registration_no.length < 3) throw new HttpError(422, "Authorised e-waste recyclers must enter their registration number");
  const finalAccepts = accepts.filter((c) => !RESTRICTED.includes(c) || authorised);
  if (finalAccepts.length === 0) throw new HttpError(422, "Choose at least one waste type you'll take");

  // Drop-offs: the site brings waste to the taker, so the taker must say where.
  const area = clean(b.area, 80);
  const address = clean(b.address, 200);
  const accepts_dropoff = b.accepts_dropoff === true;
  if (accepts_dropoff && address.length < 5) throw new HttpError(422, "Add your address so sites know where to drop off");

  assertUniqueOrg(db.takers, org, selfId);
  return { org, name, title, taker_type: tt, type: TAKER_TYPES[tt].label, accepts: finalAccepts, ewaste_authorised: authorised, registration_no, area, address, accepts_dropoff, ...parseLoc(b.lat, b.lng) };
}

export function createTaker(db: DB, b: Partial<TakerInput>): Taker {
  const taker: Taker = { id: newId("tk", b.org ?? ""), ...validateTaker(db, b), demo: false, created_at: new Date().toISOString() };
  db.takers.push(taker);
  return taker;
}

export function updateTaker(db: DB, id: string, b: Partial<TakerInput>): Taker {
  const taker = requireTaker(db, id);
  Object.assign(taker, validateTaker(db, { ...taker, ...b }, id));
  for (const i of db.waste) if (i.booked_by_id === id) i.booked_by_name = taker.org;
  return taker;
}
