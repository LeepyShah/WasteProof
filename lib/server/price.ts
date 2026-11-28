import { HttpError } from "./db";

const MAX = 1_000_000;

/**
 * Validate a ₹ price range. Both null = "open to offers"; 0–0 = free.
 * A single value is treated as from = to.
 */
export function parseRange(minIn: unknown, maxIn: unknown, label: string): [number | null, number | null] {
  const blank = (v: unknown) => v === null || v === undefined || v === "";
  if (blank(minIn) && blank(maxIn)) return [null, null];
  const min = Number(blank(minIn) ? maxIn : minIn);
  const max = Number(blank(maxIn) ? minIn : maxIn);
  if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < 0) throw new HttpError(422, `${label}: enter amounts of ₹0 or more`);
  if (min > max) throw new HttpError(422, `${label}: “from” can't be more than “to”`);
  if (max > MAX) throw new HttpError(422, `${label}: that amount looks too large`);
  return [Math.round(min), Math.round(max)];
}
