"use client";

import { Check, ChevronLeft, ChevronRight, Scale, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { CATEGORY, STATUS } from "@/lib/wp";
import { fmtMonth, kg, thisMonth } from "@/lib/utils";
import type { Status, WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

/* ── Badges ─────────────────────────────────────────────────── */

export const CategoryBadge = ({ category }: { category: string }) => {
  const t = useT();
  const c = CATEGORY[category];
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${c.badge}`}>
      <Icon className="h-3.5 w-3.5" />{t(category)}
    </span>
  );
};

export const StatusBadge = ({ status }: { status: Status }) => {
  const t = useT();
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs ${STATUS[status].badge}`}>{t(STATUS[status].label)}</span>;
};

/**
 * Plan §5: label any weight that didn't come off a scale as estimated.
 * After pickup the taker's weight wins; before it, the site's weight is shown.
 */
export const WeightTag = ({ item }: { item: Pick<WasteItem, "actual_weight" | "actual_is_estimated" | "est_weight" | "is_estimated" | "bag_count"> & { status?: WasteItem["status"] } }) => {
  const atPickup = item.actual_weight != null;
  const estimated = atPickup ? item.actual_is_estimated : item.is_estimated;
  const value = atPickup ? item.actual_weight : item.est_weight;
  const t = useT();
  // No weight known yet: say so — never show "0 kg".
  if (value == null)
    return (
      <span title="The giver didn't know the weight" className="inline-flex items-center gap-1 rounded-md border border-dashed border-sky-300 bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-900">
        <Scale className="h-3 w-3" />
        {item.status === "collected" ? t("Weight not recorded") : t("Weight: to be checked at pickup")}
        {item.bag_count ? <span className="text-[10px] font-normal opacity-80">· {item.bag_count} {t(item.bag_count === 1 ? "bag" : "bags")}</span> : null}
      </span>
    );
  const label = t(estimated ? "est." : atPickup ? "weighed at pickup" : "weighed");
  return (
    <span title={atPickup ? "Weight recorded at pickup" : "Weight recorded by the site"}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs ${!estimated && atPickup ? "border-emerald-300 bg-emerald-50 font-bold text-emerald-900" : estimated ? "border-dashed border-amber-300 bg-amber-50 text-amber-800" : "border-slate-300 bg-white text-slate-800"}`}>
      {!estimated && atPickup ? <ShieldCheck className="h-3 w-3" /> : <Scale className="h-3 w-3" />}
      {estimated ? "~" : ""}{kg(value)}
      {!atPickup && item.bag_count ? <span className="font-sans text-[10px] opacity-80">· {item.bag_count} {t(item.bag_count === 1 ? "bag" : "bags")}</span> : null}
      <span className="font-sans text-[10px] font-semibold uppercase tracking-wider opacity-70">{label}</span>
    </span>
  );
};

export const AiTag = ({ ai }: { ai: WasteItem["ai"] }) =>
  ai ? (
    <span title={`AI identified: ${ai.item}`} className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-800">
      <Sparkles className="h-3 w-3" />AI sorted · {ai.confidence}%
    </span>
  ) : null;

/* ── Status chain ───────────────────────────────────────────── */

const STEPS: Status[] = ["logged", "available", "booked", "collected"];

export const StatusChain = ({ status }: { status: Status }) => {
  const t = useT();
  if (status === "missed") return <p className="text-xs font-semibold text-red-700">{t("Not collected — marked missed")}</p>;
  const idx = STEPS.indexOf(status);
  return (
    <div className="flex items-center gap-1">
      {STEPS.map((s, i) => (
        <div key={s} className="flex flex-1 items-center gap-1" title={STATUS[s].label}>
          <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full ${i <= idx ? "bg-[#1B4332] text-white" : "border border-slate-300 bg-white"}`}>
            {i <= idx && <Check className="h-2.5 w-2.5" />}
          </span>
          {i < STEPS.length - 1 && <span className={`h-0.5 flex-1 rounded ${i < idx ? "bg-[#1B4332]" : "bg-slate-200"}`} />}
        </div>
      ))}
    </div>
  );
};

/* ── Page head ──────────────────────────────────────────────── */

export const PageHead = ({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) => (
  <div className="rise mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800/80">{eyebrow}</p>
      <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl lg:text-5xl">{title}</h1>
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

/* ── Safety note ────────────────────────────────────────────── */

// Plan §5 — safety and honesty rules.
const NOTES = {
  entry: {
    title: "Before you log",
    points: [
      "Separate at source: wet waste, ready compost and dry waste in different bins. Nobody should sort through mixed garbage.",
      "Never list sanitary or hazardous (special care) waste.",
      "Return valuables like jewellery or personal papers to their owner. Never list or sell them.",
      "No scale? Count bags or bins and keep the weight marked as estimated.",
    ],
  },
  booking: {
    title: "Before you book",
    points: [
      "Only book what you can actually collect on the chosen date. Wet waste goes the same day.",
      "E-waste only goes to an authorised recycler.",
      "Bring gloves, bags and a vehicle sized for the load.",
      "If plans change, cancel early so others can claim it.",
    ],
  },
  collection: {
    title: "At collection",
    points: [
      "Weigh in front of site staff. No scale? Tick “estimated” — don't guess silently.",
      "Record the real weight and amount paid, even if it differs.",
      "Hand any valuables you find back to the site.",
      "Report contamination instead of quietly accepting it.",
    ],
  },
};

export const SafetyNote = ({ kind, compact = false }: { kind: keyof typeof NOTES; compact?: boolean }) => {
  const n = NOTES[kind];
  const t = useT();
  return (
    <div className="rounded-xl border border-[#FEF08A] bg-[#FEFCE8] p-4 text-[#854D0E]">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]"><ShieldAlert className="h-4 w-4" />{t(n.title)}</div>
      <ul className={`mt-2 space-y-1 leading-relaxed ${compact ? "text-xs" : "text-sm"}`}>
        {n.points.map((p) => <li key={p} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#854D0E]" />{t(p)}</li>)}
      </ul>
    </div>
  );
};

/* ── Month picker ───────────────────────────────────────────── */

const shift = (m: string, n: number) => {
  const d = new Date(`${m}-01T00:00:00`);
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const MonthPicker = ({ value, onChange }: { value: string; onChange: (m: string) => void }) => (
  <div className="no-print inline-flex items-center gap-1 rounded-full border border-[#E2EBE1] bg-white p-1">
    <button onClick={() => onChange(shift(value, -1))} className="rounded-full p-2 hover:bg-emerald-50" aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
    <span className="min-w-[130px] text-center text-sm font-semibold">{fmtMonth(value)}</span>
    <button disabled={value >= thisMonth()} onClick={() => onChange(shift(value, 1))} className="rounded-full p-2 hover:bg-emerald-50 disabled:opacity-30" aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
  </div>
);

/* ── Tabs / empty / skeleton ────────────────────────────────── */

export const FilterTabs = ({ tabs, value, onChange }: { tabs: { id: string; label: string }[]; value: string; onChange: (id: string) => void }) => {
  const tr = useT();
  return (
  <div className="no-print -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
    {tabs.map((t) => (
      <button key={t.id} onClick={() => onChange(t.id)}
        className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${value === t.id ? "border-[#1B4332] bg-[#1B4332] text-emerald-50" : "border-[#E2EBE1] bg-white text-slate-600 hover:border-[#2D6A4F]"}`}>
        {tr(t.label)}
      </button>
    ))}
  </div>
  );
};

export const Empty = ({ text }: { text: string }) => (
  <div className="rounded-2xl border border-dashed border-[#E2EBE1] bg-white/60 p-12 text-center text-sm text-[#526D60]">{text}</div>
);

/* ── Pickup-day strip (plan §4 missed-day definition) ───────── */

export const PickupStrip = ({ daily }: { daily: { date: string; day: number; scheduled: boolean; picked_up: boolean; missed: boolean; future: boolean }[] }) => (
  <div className="flex flex-wrap gap-1">
    {daily.map((d) => {
      const cls = d.missed
        ? "bg-red-100 text-red-700 ring-1 ring-red-300"
        : d.picked_up
          ? "bg-[#1B4332] text-emerald-50"
          : d.scheduled && !d.future
            ? "bg-amber-50 text-amber-800 ring-1 ring-amber-300"
            : d.scheduled
              ? "bg-white text-slate-500 ring-1 ring-slate-300"
              : "bg-[#F1F5F0] text-slate-300";
      const title = d.missed ? "Missed — scheduled pickup, none recorded" : d.picked_up ? "Pickup recorded" : d.scheduled ? (d.future ? "Upcoming pickup day" : "Pickup day — today, none recorded yet") : "No pickup scheduled";
      return <span key={d.date} title={`${d.date}: ${title}`} className={`grid h-7 w-7 place-items-center rounded-md font-mono text-[10px] font-semibold ${cls}`}>{d.day}</span>;
    })}
  </div>
);

export const PickupLegend = () => {
  const t = useT();
  return (
  <div className="flex flex-wrap gap-3 text-xs text-[#526D60]">
    <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-[#1B4332]" />{t("Pickup recorded")}</span>
    <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-red-100 ring-1 ring-red-300" />{t("Missed")}</span>
    <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-white ring-1 ring-slate-300" />{t("Scheduled")}</span>
    <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-[#F1F5F0]" />{t("No pickup day")}</span>
  </div>
  );
};

export const Skeleton =({ h = "h-64" }: { h?: string }) => <div className={`${h} animate-pulse rounded-2xl bg-[#F1F5F0]`} />;
