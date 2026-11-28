// Tiny fetch wrapper for the app's own /api routes.
import { accessToken } from "./supabase-browser";
type Params = Record<string, string | number | undefined | null>;

export class ApiError extends Error {}

async function request<T>(method: string, path: string, opts: { params?: Params; body?: unknown } = {}): Promise<T> {
  const qs = new URLSearchParams();
  Object.entries(opts.params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  });
  const url = `/api${path}${qs.toString() ? `?${qs}` : ""}`;
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  // Supabase mode: prove who we are on every call (the server re-checks ownership).
  const token = await accessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.detail?.toString?.() || "Something went wrong");
  return data as T;
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>("GET", path, { params }),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, { body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, { body: body ?? {} }),
};

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
