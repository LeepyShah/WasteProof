import { write } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import { updateTaker, type TakerInput } from "@/lib/server/registry";
import { getAuth, requireActor } from "@/lib/server/auth";

// Edit a taker's details (what they take, authorisation). Existing bookings are kept.
export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const b = await body<Partial<TakerInput>>(req);
  requireActor(await getAuth(req), "taker", id);
  return write((db) => updateTaker(db, id, b));
});
