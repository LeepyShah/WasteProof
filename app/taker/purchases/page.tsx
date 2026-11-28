"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryBadge, Empty, MonthPicker, PageHead, Skeleton } from "@/components/bits";
import { useActivePersona } from "@/components/PersonaContext";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { fmtDate, fmtMonth, inr, kg, thisMonth } from "@/lib/utils";
import type { PurchasesResponse } from "@/lib/types";
import { useT } from "@/lib/i18n";

/** "My purchases": what this taker collected and paid, date-wise, by month. */
export default function Purchases() {
  const t = useT();
  const persona = useActivePersona();
  const [month, setMonth] = useState(thisMonth());
  const [allTime, setAllTime] = useState(false);
  const m = allTime ? "" : month;
  const { data } = useFetch(`${persona.id}|${m}`, () => api.get<PurchasesResponse>("/purchases", { taker_id: persona.id, month: m }));

  const csv = () => {
    if (!data) return;
    const head = ["Date", "Site", "Waste type", "Weight (kg)", "Weight estimated", "Paid (INR)"];
    const rows = data.rows.map((r) => [r.date, r.site_name, r.category, r.weight ?? "not recorded", r.weight == null ? "" : r.weight_estimated ? "yes" : "no", r.paid ?? ""]);
    const text = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = `WasteProof_purchases_${persona.org.replace(/\s+/g, "_")}_${m || "all"}.csv`;
    a.click();
  };

  return (
    <>
      <PageHead eyebrow={persona.org} title={t("My purchases")}>
        {!allTime && <MonthPicker value={month} onChange={setMonth} />}
        <Button variant="outline" className="rounded-full" onClick={() => setAllTime((v) => !v)}>{allTime ? "By month" : "All time"}</Button>
        <Button variant="outline" className="rounded-full" disabled={!data || data.rows.length === 0} onClick={csv}><Download className="h-4 w-4" />CSV</Button>
      </PageHead>

      {!data ? <Skeleton /> : data.rows.length === 0 ? (
        <Empty text={`No collections recorded ${allTime ? "yet" : `in ${fmtMonth(month)}`}.`} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="grid grid-cols-3 gap-4 rounded-2xl border border-[#E2EBE1] bg-white p-5 lg:col-span-12">
            <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">Pickups</p><p className="font-mono text-3xl font-black">{data.totals.count}</p></div>
            <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">{t("Weight")}</p><p className="font-mono text-3xl font-black">{kg(data.totals.weight)}</p></div>
            <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">{t("Paid")}</p><p className="font-mono text-3xl font-black">{inr(data.totals.paid)}</p></div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E2EBE1] bg-white lg:col-span-8">
            <h2 className="p-5 pb-3 font-display text-lg font-bold">{t("Date-wise")}</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-[#F1F5F0] text-left text-xs uppercase tracking-wider text-[#526D60]">
                  <tr>{["Date", "Site", "Waste type", "Weight", "Paid"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-[#E2EBE1]">
                  {data.rows.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAF7]">
                      <td className="px-5 py-2.5 font-mono text-xs">{fmtDate(r.date)}</td>
                      <td className="px-5 py-2.5 text-xs">{r.site_name}</td>
                      <td className="px-5 py-2.5"><CategoryBadge category={r.category} /></td>
                      <td className="px-5 py-2.5 font-mono text-xs">{r.weight == null ? <span className="font-sans text-slate-400">not recorded</span> : <>{r.weight_estimated ? "~" : ""}{kg(r.weight)}</>}</td>
                      <td className="px-5 py-2.5 font-mono text-xs">
                        {r.paid != null ? inr(r.paid) : <span className="text-slate-400">{t("no charge")}</span>}
                        {r.paid ? <span className={`ml-1.5 rounded-full px-1.5 py-px font-sans text-[9px] font-bold uppercase ${r.payment_status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{r.payment_status === "paid" ? (r.payment_method === "upi" ? "UPI" : r.payment_method === "cash" ? "cash" : "paid") : "to pay"}</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-[#1B4332] bg-[#F8FAF7] font-bold">
                  <tr>
                    <td className="px-5 py-2.5" colSpan={3}>{t("All waste total")}</td>
                    <td className="px-5 py-2.5 font-mono text-xs">{kg(data.totals.weight)}</td>
                    <td className="px-5 py-2.5 font-mono text-xs">{inr(data.totals.paid)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2EBE1] bg-white p-5 lg:col-span-4">
            <h2 className="font-display text-lg font-bold">{t("By waste type")}</h2>
            <ul className="mt-3 divide-y divide-[#E2EBE1]">
              {data.by_category.map((c) => (
                <li key={c.category} className="flex items-center justify-between gap-2 py-2.5">
                  <CategoryBadge category={c.category} />
                  <span className="text-right font-mono text-xs"><b>{inr(c.paid)}</b><br /><span className="text-[#526D60]">{kg(c.weight)} · {c.count}×</span></span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-[#526D60] lg:col-span-12">
            Amounts are what users entered at pickup, not proof of payment. Weights marked “~” were estimated (no scale).
            {data.totals.unpaid_count > 0 && ` ${data.totals.unpaid_count} pickup${data.totals.unpaid_count > 1 ? "s were" : " was"} free.`}
            {data.totals.awaiting_weight > 0 && ` ${data.totals.awaiting_weight} sold as one total amount without a weight — not included in the kg total.`}
          </p>
        </div>
      )}
    </>
  );
}
