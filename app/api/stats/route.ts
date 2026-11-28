import { HttpError, read } from "@/lib/server/db";
import { route } from "@/lib/server/http";
import { requireSite } from "@/lib/server/registry";
import { computeStats } from "@/lib/server/stats";
import { getAuth, requireActor } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams;
  const month = q.get("month");
  if (!month || !/^\d{4}-\d{2}$/.test(month)) throw new HttpError(422, "month must be YYYY-MM");
  requireActor(await getAuth(req), "giver", q.get("site_id"));
  const db = await read();
  return computeStats(db.waste, requireSite(db, q.get("site_id")), month);
});
