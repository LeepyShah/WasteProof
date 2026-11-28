import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const pad = (n: number) => String(n).padStart(2, "0");
const localISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = () => localISO(new Date());
export const tomorrow = () => localISO(new Date(Date.now() + 864e5));
export const thisMonth = () => today().slice(0, 7);

export const fmtDate = (d?: string | null) =>
  d ? new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—";
export const fmtDateTime = (d?: string | null) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
export const fmtMonth = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
export const kg = (n?: number | null) => `${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 1 })} kg`;
export const inr = (n?: number | null) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/** ₹ range: null/null = open to offers, 0/0 = free, a–a = single price. */
export const priceRange = (min: number | null | undefined, max: number | null | undefined, open = "Open to offers") => {
  if (min == null && max == null) return open;
  const a = min ?? max ?? 0;
  const b = max ?? min ?? 0;
  if (a === 0 && b === 0) return "Free";
  return a === b ? inr(a) : `${inr(a)}–${inr(b).slice(1)}`;
};

/** "14:30" → "2:30 pm" */
export const to12 = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
};

/** Time window on the handover day: "9 am–11 am", "from 2 pm", "by 6 pm", or "any time". */
export const fmtWindow = (from?: string | null, to?: string | null) =>
  from && to ? `${to12(from)}–${to12(to)}` : from ? `from ${to12(from)}` : to ? `by ${to12(to)}` : "any time";

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
