import { write } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { createSite, type SiteInput } from "@/lib/server/registry";
import { getAuth, linkProfile, requireCanJoin } from "@/lib/server/auth";

// Register a new giver (site + contact person).
export const POST = route(async (req) => {
  const b = await body<Partial<SiteInput>>(req);
  const a = await getAuth(req);
  requireCanJoin(a);
  const site = await write((db) => createSite(db, b));
  await linkProfile(a, "giver", site.id);
  return site;
});
