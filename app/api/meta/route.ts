import { CATEGORIES, PHOTOS } from "@/lib/constants";
import { read } from "@/lib/server/db";
import { route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

// Givers and takers come from the database, so newly registered ones show up immediately.
export const GET = route(async () => {
  const db = await read();
  return { categories: CATEGORIES, givers: db.sites, takers: db.takers, photos: PHOTOS };
});
