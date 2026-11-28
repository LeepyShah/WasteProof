import { Apple, Recycle, Box, FileText, Wrench, Wine, Cpu, Shirt, Sparkles, Sprout, BatteryLow, type LucideIcon } from "lucide-react";
import type { Status } from "./types";

export const CATEGORY: Record<string, { icon: LucideIcon; badge: string; color: string; seekers: string }> = {
  "Wet / Organic": { icon: Apple, badge: "bg-emerald-100 text-emerald-900 border-emerald-300", color: "#10B981", seekers: "Composters, biogas units, farmers · collect the same day" },
  "Ready compost": { icon: Sprout, badge: "bg-stone-200 text-stone-900 border-stone-400", color: "#78350F", seekers: "Nurseries, farmers, gardeners" },
  "Dry Recyclable": { icon: Recycle, badge: "bg-sky-100 text-sky-900 border-sky-300", color: "#0284C7", seekers: "Recycling aggregators" },
  Plastic: { icon: Box, badge: "bg-amber-100 text-amber-900 border-amber-300", color: "#D97706", seekers: "Shredders, pelletizers" },
  "Paper & Cardboard": { icon: FileText, badge: "bg-orange-100 text-orange-900 border-orange-300", color: "#EA580C", seekers: "Pulp mills, scrap dealers" },
  "Metal & Scrap": { icon: Wrench, badge: "bg-zinc-200 text-zinc-900 border-zinc-400", color: "#52525B", seekers: "Scrap yards" },
  Glass: { icon: Wine, badge: "bg-teal-100 text-teal-900 border-teal-300", color: "#0D9488", seekers: "Bottlers, cullet processors" },
  "E-waste": { icon: Cpu, badge: "bg-purple-100 text-purple-900 border-purple-300", color: "#7C3AED", seekers: "Authorised e-waste recyclers only" },
  Batteries: { icon: BatteryLow, badge: "bg-yellow-100 text-yellow-900 border-yellow-400", color: "#CA8A04", seekers: "Authorised e-waste recyclers only" },
  "Textile & Fabric": { icon: Shirt, badge: "bg-rose-100 text-rose-900 border-rose-300", color: "#E11D48", seekers: "Upcyclers, NGOs" },
  "Reusable items": { icon: Sparkles, badge: "bg-lime-100 text-lime-900 border-lime-300", color: "#65A30D", seekers: "Reuse NGOs, people reusing furniture & books" },
};

export const STATUS: Record<Status, { label: string; badge: string }> = {
  logged: { label: "Logged", badge: "bg-slate-100 text-slate-700 border-slate-300" },
  available: { label: "Available", badge: "bg-emerald-100 text-emerald-800 border-emerald-400 font-semibold" },
  booked: { label: "Booked", badge: "bg-blue-100 text-blue-800 border-blue-400 font-semibold" },
  collected: { label: "Collected", badge: "bg-teal-800 text-emerald-50 border-teal-900 font-bold" },
  missed: { label: "Missed", badge: "bg-red-100 text-red-800 border-red-300" },
};
