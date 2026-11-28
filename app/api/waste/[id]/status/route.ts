import { WET } from "@/lib/constants";
import { istDate } from "@/lib/dates";
import { HttpError } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { mutate } from "@/lib/server/waste";
import type { Status } from "@/lib/types";
import { getAuth, requireActor } from "@/lib/server/auth";

// Giver-side transitions allowed through this endpoint.
const ALLOWED: Record<string, Status[]> = {
  logged: ["available", "missed"],
  available: ["logged", "missed"],
  // Restore: a missed entry can go back on the list (e.g. marked missed by mistake,
  // or dry waste a taker can still collect). Leaves an audit timestamp.
  missed: ["available", "logged"],
};

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const { status } = await body<{ status: Status }>(req);
  const a = await getAuth(req);
  return mutate(id, (item) => {
    requireActor(a, "giver", item.site_id);
    if (!ALLOWED[item.status]?.includes(status))
      throw new HttpError(409, `Can't change a ${item.status} entry to ${status}`);
    if (item.status === "missed") {
      // Plan §5: wet waste should be collected the same day — old wet waste has spoiled.
      if (item.category === WET && item.date !== istDate())
        throw new HttpError(422, "Wet waste from an earlier day can't be restored — it should have gone the same day");
      item.restored_at = new Date().toISOString();
    }
    item.status = status;
  });
});
