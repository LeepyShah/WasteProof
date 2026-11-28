import { HttpError, read, write } from "@/lib/server/db";
import { body, route } from "@/lib/server/http";
import type { Role } from "@/lib/types";
import { getAuth, requireActor } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const who = (role: string | null, id: string | null) => {
  if ((role !== "giver" && role !== "taker") || !id) throw new HttpError(422, "role and id are required");
  return { role: role as Role, id };
};

/** Latest notifications for one giver/taker, plus the unread count. */
export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams;
  const { role, id } = who(q.get("role"), q.get("id"));
  requireActor(await getAuth(req), role, id);
  const db = await read();
  const mine = db.notifications.filter((n) => n.to_role === role && n.to_id === id);
  return {
    unread: mine.filter((n) => !n.read_at).length,
    items: mine.slice(-40).reverse(),
  };
});

/** Mark some (ids) or all notifications as read. */
export const POST = route(async (req) => {
  const b = await body<{ role: Role; id: string; ids?: string[] }>(req);
  const { role, id } = who(b.role, b.id);
  requireActor(await getAuth(req), role, id);
  const ids = Array.isArray(b.ids) ? new Set(b.ids) : null;
  return write((db) => {
    const now = new Date().toISOString();
    let n = 0;
    for (const x of db.notifications)
      if (x.to_role === role && x.to_id === id && !x.read_at && (!ids || ids.has(x.id))) { x.read_at = now; n++; }
    return { marked: n };
  });
});
