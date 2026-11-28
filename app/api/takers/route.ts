import { write } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { createTaker, type TakerInput } from "@/lib/server/registry";
import { getAuth, linkProfile, requireCanJoin } from "@/lib/server/auth";

// Register a new taker (type chosen at registration, plan §2).
export const POST = route(async (req) => {
  const b = await body<Partial<TakerInput>>(req);
  const a = await getAuth(req);
  requireCanJoin(a);
  const taker = await write((db) => createTaker(db, b));
  await linkProfile(a, "taker", taker.id);
  return taker;
});
