import { getAuth } from "@/lib/server/auth";
import { route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Who am I? { mode: "demo" } without Supabase; otherwise the login's email, role and organisation. */
export const GET = route(async (req) => {
  const a = await getAuth(req);
  return a.mode === "demo" ? { mode: "demo" } : { mode: "auth", email: a.email, role: a.role, org_id: a.orgId };
});
