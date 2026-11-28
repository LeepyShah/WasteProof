import { write } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { updateSite, type SiteInput } from "@/lib/server/registry";
import { getAuth, requireActor } from "@/lib/server/auth";

// Edit a site's details (e.g. pickup days changed). Missed days are recalculated from the new days.
export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const b = await body<Partial<SiteInput>>(req);
  requireActor(await getAuth(req), "giver", id);
  return write((db) => updateSite(db, id, b));
});
