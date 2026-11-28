"use client";

import { useState } from "react";
import { Printer, Download, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonthPicker, Skeleton } from "@/components/bits";
import { useActivePersona } from "@/components/PersonaContext";
import { useStats } from "@/lib/hooks";
import { CATEGORY, STATUS } from "@/lib/wp";
import { fmtDateTime, fmtMonth, inr, kg, priceRange, thisMonth } from "@/lib/utils";
import { WEEKDAYS } from "@/lib/dates";
import type { Stats } from "@/lib/types";
import { awaitingText } from "@/lib/weight";

const downloadCsv = (s: Stats, org: string) => {
  const head = ["Date", "Waste type", "Site kg", "Site kg estimated", "Bags/bins", "Pickup kg", "Pickup kg estimated", "Status", "Booked by", "Collected by", "Collected at", "Expected (INR)", "Offered (INR)", "Final (INR)", "Notes", "AI identified", "Restored after missed at"];
  const rows = s.items.map((i) => [
    i.date, i.category, i.est_weight ?? "unknown", i.est_weight == null ? "" : i.is_estimated ? "yes" : "no", i.bag_count ?? "",
    i.actual_weight ?? "", i.actual_weight == null ? "" : i.actual_is_estimated ? "yes" : "no",
    STATUS[i.status].label, i.booked_by_name || "", i.collected_by || "", i.collected_at || "", priceRange(i.expected_min, i.expected_max), i.booked_by_id ? (i.offer_mode === "per_kg" && i.offer_rate != null ? `₹${i.offer_rate}/kg` : priceRange(i.offered_min, i.offered_max, "")) : "", i.amount ?? "", i.notes,
    i.ai ? `${i.ai.item} (${i.ai.confidence}%)` : "",
    i.restored_at || "",
  ]);
  const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `WasteProof_${org.replace(/\s+/g, "_")}_${s.month}.csv`;
  a.click();
};

const Stat = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="border-l-2 border-[#1B4332] pl-3">
    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#526D60]">{label}</p>
    <p className="font-mono text-xl font-black">{value}</p>
  </div>
);

export default function Report() {
  const persona = useActivePersona();
  const [month, setMonth] = useState(thisMonth());
  const s = useStats(persona.id, month);

  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <MonthPicker value={month} onChange={setMonth} />
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-full" disabled={!s} onClick={() => s && downloadCsv(s, persona.org)}><Download className="mr-1 h-4 w-4" />CSV</Button>
          <Button className="rounded-full bg-[#1B4332] hover:bg-[#2D6A4F]" disabled={!s} onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" />Print / Save PDF</Button>
        </div>
      </div>
      {!s ? <Skeleton h="h-96" /> : (
        <article className="print-page rise mx-auto max-w-4xl rounded-2xl border border-[#E2EBE1] bg-white p-6 shadow-sm sm:p-10">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#1B4332] pb-5">
            <div>
              <p className="flex items-center gap-1.5 font-display text-sm font-extrabold text-[#1B4332]"><Leaf className="h-4 w-4" />WasteProof · Monthly activity report</p>
              <h1 className="mt-2 font-display text-3xl font-black tracking-tight sm:text-4xl">{persona.org}</h1>
              <p className="text-sm text-[#526D60]">{persona.address} · {persona.type}</p>
              <p className="text-xs text-[#526D60]">Pickup days: {s.pickup_days.length === 7 ? "every day" : s.pickup_days.map((d) => WEEKDAYS[d]).join(", ")}</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-extrabold">{fmtMonth(month)}</p>
              <p className="text-xs text-[#526D60]">Prepared by {persona.name}, {persona.title}</p>
            </div>
          </header>

          <section className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
            <Stat label="Total recorded" value={<>{kg(s.totals.total_weight)}{s.totals.awaiting_weight > 0 && <span className="block font-sans text-[11px] font-semibold text-sky-800">+ {awaitingText(s.totals.awaiting_weight)}</span>}</>} />
            <Stat label="Collected (verified)" value={kg(s.totals.collected_weight)} />
            <Stat label="Diversion rate" value={`${s.totals.diversion_rate}%`} />
            <Stat label="Missed pickup days" value={`${s.totals.missed_days} / ${s.totals.scheduled_days}`} />
            <Stat label="Entries" value={s.totals.total_items} />
            <Stat label="Pending" value={s.totals.pending_items} />
            <Stat label="Estimate accuracy" value={s.totals.weight_accuracy != null ? `${s.totals.weight_accuracy}%` : "—"} />
            <Stat label="Amount received" value={inr(s.totals.amount)} />
          </section>

          <section className="mt-8">
            <h2 className="font-display text-lg font-bold">Waste stream breakdown</h2>
            <div className="mt-3 space-y-2">
              {s.by_category.map((c) => (
                <div key={c.category} className="grid grid-cols-[140px_1fr_80px] items-center gap-3 text-sm sm:grid-cols-[180px_1fr_100px]">
                  <span className="truncate">{c.category}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-[#F1F5F0]">
                    <span className="block h-full rounded-full" style={{ width: `${s.totals.total_weight ? (c.weight / s.totals.total_weight) * 100 : 0}%`, background: CATEGORY[c.category].color }} />
                  </span>
                  <span className="text-right font-mono text-xs">{kg(c.weight)}</span>
                </div>
              ))}
              {s.by_category.length === 0 && <p className="text-sm text-[#526D60]">No entries this month.</p>}
            </div>
          </section>

          {s.missed_dates.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-lg font-bold">Missed pickup days</h2>
              <p className="text-xs text-[#526D60]">Scheduled pickup days with no pickup recorded.</p>
              <p className="mt-2 font-mono text-xs text-red-700">{s.missed_dates.map((d) => d.slice(8)).join(", ")}</p>
            </section>
          )}

          <section className="mt-8">
            <h2 className="font-display text-lg font-bold">Collection log</h2>
            <div className="overflow-x-auto">
              <table className="mt-3 w-full text-xs">
                <thead className="border-b text-left uppercase tracking-wider text-[#526D60]">
                  <tr>{["Date", "Type", "Site kg", "Pickup kg", "Collected by", "When", "₹", "Status"].map((h) => <th key={h} className="py-2 pr-2 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-[#E2EBE1]">
                  {s.items.map((i) => (
                    <tr key={i.id}>
                      <td className="py-1.5 pr-2 font-mono">{i.date.slice(5)}</td>
                      <td className="py-1.5 pr-2">{i.category}</td>
                      <td className="py-1.5 pr-2 font-mono">{i.est_weight == null ? "to be checked" : `${i.est_weight}${i.is_estimated ? " est." : ""}`}{i.bag_count ? ` (${i.bag_count} bags)` : ""}</td>
                      <td className="py-1.5 pr-2 font-mono font-bold">{i.actual_weight ?? "—"}{i.actual_weight != null && i.actual_is_estimated ? " est." : ""}</td>
                      <td className="py-1.5 pr-2">{i.collected_by || "—"}</td>
                      <td className="py-1.5 pr-2 font-mono">{fmtDateTime(i.collected_at)}</td>
                      <td className="py-1.5 pr-2 font-mono">{i.amount ?? "—"}</td>
                      <td className="py-1.5">{STATUS[i.status].label}{i.restored_at ? " (restored)" : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="mt-10 grid gap-8 border-t pt-6 text-xs text-[#526D60] sm:grid-cols-2">
            <div className="space-y-2">
              <p>Weights marked &quot;est.&quot; were not taken on a scale (e.g. counted by bags or bins). Pickup weights were recorded by the collector at pickup.</p>
              <p><b>Collected does not mean recycled or composted.</b> This report reflects entries as typed into WasteProof and does not make the site legally compliant. Taker registration numbers are self-declared and not verified.</p>
              <p>Prototype report generated from demo data.</p>
            </div>
            <div className="flex items-end gap-6"><span className="flex-1 border-b border-slate-400 pb-6">Site signature</span><span className="flex-1 border-b border-slate-400 pb-6">Date</span></div>
          </footer>
        </article>
      )}
    </>
  );
}
