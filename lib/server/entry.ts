import { CATEGORIES, PHOTOS } from "../constants";
import { istDate } from "../dates";
import { HttpError } from "./db";
import { parseRange } from "./price";

/** What a giver can type when adding or editing a waste entry. */
export interface EntryInput {
  date: string;
  category: string;
  est_weight: number | null;
  weight_unknown?: boolean; // "I don't know the weight" — checked at pickup instead
  is_estimated?: boolean;
  bag_count?: number | null;
  expected_min?: number | null;
  expected_max?: number | null;
  notes?: string;
  photo_url?: string;
  make_available?: boolean;
  ai?: { item: string; confidence: number } | null;
}

const STOCK = new Set(Object.values(PHOTOS));

/** Validate and clean an entry. Shared by "add" (POST) and "edit" (PATCH) so the rules can't drift. */
export function parseEntry(b: Partial<EntryInput>) {
  if (!(CATEGORIES as readonly string[]).includes(String(b.category))) throw new HttpError(422, "Unknown waste type");
  const blank = b.est_weight === null || b.est_weight === undefined || (b.est_weight as unknown) === "";
  const unknown = b.weight_unknown === true || (blank && b.weight_unknown !== false);
  if (!unknown && !(Number(b.est_weight) > 0)) throw new HttpError(422, "Weight must be above 0 — or tick “I don't know the weight”");
  if (!unknown && Number(b.est_weight) > 100_000) throw new HttpError(422, "That weight looks too large");
  // Without a weight, the taker decides from the photo — so a real photo (not a stock picture) is required.
  if (unknown && (!b.photo_url || STOCK.has(b.photo_url)))
    throw new HttpError(422, "Add a photo of the waste — takers need to see it when the weight isn't known");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || "")) throw new HttpError(422, "Invalid date");
  if (b.date! > istDate()) throw new HttpError(422, "Date can't be in the future");
  if (b.bag_count != null && !(Number.isInteger(Number(b.bag_count)) && Number(b.bag_count) > 0)) throw new HttpError(422, "Bags/bins must be a whole number");
  if (b.photo_url && b.photo_url.length > 1_500_000) throw new HttpError(413, "Photo too large");
  const [expected_min, expected_max] = parseRange(b.expected_min, b.expected_max, "Expected price");
  const category = String(b.category);
  const ai = b.ai && typeof b.ai.item === "string"
    ? { item: b.ai.item.slice(0, 120), confidence: Math.max(0, Math.min(100, Math.round(Number(b.ai.confidence) || 0))) }
    : null;
  return {
    date: b.date!,
    category,
    est_weight: unknown ? null : Math.round(Number(b.est_weight) * 10) / 10,
    // Plan §5: without a scale, weight must be labelled as estimated. Default to estimated.
    is_estimated: unknown ? true : b.is_estimated !== false,
    bag_count: b.bag_count == null ? null : Number(b.bag_count),
    expected_min,
    expected_max,
    notes: (b.notes || "").slice(0, 1000),
    photo_url: b.photo_url || PHOTOS[category],
    ai,
  };
}
