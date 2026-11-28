import type { WasteItem } from "./types";

type W = Pick<WasteItem, "actual_weight" | "est_weight">;

/**
 * The best weight we know: the one recorded at pickup, else the giver's figure.
 * null = nobody knows yet ("to be checked at pickup"). Never treat null as 0 kg.
 */
export const knownWeight = (i: W): number | null => i.actual_weight ?? i.est_weight ?? null;

/** Sum of known weights + how many items have no weight yet. */
export function sumWeights(items: W[]) {
  let kg = 0;
  let unknown = 0;
  for (const i of items) {
    const w = knownWeight(i);
    if (w == null) unknown++;
    else kg += w;
  }
  return { kg: Math.round(kg * 10) / 10, unknown };
}

export const awaitingText = (n: number) => (n ? `${n} item${n > 1 ? "s" : ""} awaiting weight` : "");
