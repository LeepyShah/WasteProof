"use client";

import { useState } from "react";
import Link from "next/link";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { Scale, PackageCheck, Hourglass, CalendarX, FileBarChart, Landmark, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryBadge, MonthPicker, PageHead, PickupLegend, PickupStrip, Skeleton, StatusBadge, WeightTag } from "@/components/bits";
import { BULK_KG_PER_DAY } from "@/lib/constants";
import { WEEKDAYS } from "@/lib/dates";
import { useActivePersona } from "@/components/PersonaContext";
import { useStats } from "@/lib/hooks";
import { CATEGORY } from "@/lib/wp";
import { fmtDateTime, inr, kg, thisMonth } from "@/lib/utils";
import type { Stats } from "@/lib/types";
import { useT } from "@/lib/i18n";
import { awaitingText } from "@/lib/weight";

const Metric = ({ icon: Icon, label, value, sub, tone }: { icon: LucideIcon; label: string; value: React.ReactNode; sub: string; tone: string }) => (
  <div className="rise rounded-2xl border border-[#E2EBE1] bg-white p-5 md:col-span-3">
    <div className="flex items-center justify-between">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#526D60]">{label}</p>
      <span className={`grid h-8 w-8 place-items-center rounded-lg ${tone}`}><Icon className="h-4 w-4" /></span>
    </div>
    <p className="mt-3 font-mono text-2xl font-black tracking-tight sm:text-3xl">{value}</p>
    <p className="mt-1 text-xs text-[#849B8F]">{sub}</p>
  </div>
);

// SWM Rules 2026: ≥100 kg/day is one of the bulk-generator criteria (plan §1).
const BulkCheck = ({ s }: { s: Stats }) => {
  const t = useT();
  const over = s.avg_daily_kg >= BULK_KG_PER_DAY;
  return (
    <div className={`rounded-2xl border p-5 md:col-span-12 ${over ? "border-amber-300 bg-amber-50" : "border-[#E2EBE1] bg-white"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${over ? "bg-amber-200 text-amber-900" : "bg-[#D8F3DC] text-[#1B4332]"}`}><Landmark className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold">
            Average {kg(s.avg_daily_kg)} per logged day {over ? "— at or above 100 kg/day" : "— below 100 kg/day"}
          </p>
          <p className="mt-1 text-sm text-[#526D60]">
            {over
              ? "Under India's Solid Waste Management Rules, 2026 (from 1 April 2026), 100 kg of solid waste a day is one of the criteria for a bulk waste generator. Check the rules on registered entities before choosing a taker."
              : "Under India's Solid Waste Management Rules, 2026, a site is a bulk waste generator if it meets any one criterion: floor area ≥ 20,000 m², water use ≥ 40,000 L/day, or solid waste ≥ 100 kg/day. Floor area and water use aren't tracked here."}
          </p>
          <p className="mt-1 text-xs text-[#849B8F]">{t("This is a reminder, not legal advice. WasteProof records don't make a site compliant.")}</p>
        </div>
      </div>
    </div>
  );
};

const kgFmt = (v: unknown) => kg(Number(v));

export default function Dashboard() {
  const t = useT();
  const persona = useActivePersona();
  const [month, setMonth] = useState(thisMonth());
  const s = useStats(persona.id, month);

  return (
    <>
      <PageHead eyebrow={persona.org} title={t("Dashboard")}>
        <MonthPicker value={month} onChange={setMonth} />
        <Button asChild variant="outline" className="rounded-full"><Link href="/giver/report"><FileBarChart className="mr-1 h-4 w-4" />{t("Monthly report")}</Link></Button>
      </PageHead>
      {!s ? <Skeleton h="h-96" /> : (
        <div className="grid gap-5 md:grid-cols-12">
          <Metric icon={Scale} label={t("Total waste")} value={kg(s.totals.total_weight)} sub={`${s.totals.total_items} entries${s.totals.awaiting_weight ? ` · ${awaitingText(s.totals.awaiting_weight)}` : ""}`} tone="bg-[#D8F3DC] text-[#1B4332]" />
          <Metric icon={PackageCheck} label={t("Collected")} value={s.totals.collected_items} sub={`${kg(s.totals.collected_weight)} verified · ${s.totals.diversion_rate}%`} tone="bg-teal-100 text-teal-800" />
          <Metric icon={Hourglass} label={t("Pending")} value={s.totals.pending_items} sub={`${s.totals.booked_items} booked for pickup`} tone="bg-blue-100 text-blue-800" />
          <Metric icon={CalendarX} label={t("Missed days")} value={s.totals.missed_days} sub={`of ${s.totals.scheduled_days} scheduled pickup days · ${s.totals.missed_items} items missed`} tone="bg-red-100 text-red-700" />

          <div className="rounded-2xl border border-[#E2EBE1] bg-white p-5 md:col-span-8">
            <h2 className="font-display text-lg font-bold">{t("Daily weight")}</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer>
                <BarChart data={s.daily}>
                  <CartesianGrid vertical={false} stroke="#E2EBE1" />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} fontSize={11} width={36} />
                  <Tooltip formatter={kgFmt} labelFormatter={(d) => `Day ${d}`} />
                  <Bar dataKey="collected" stackId="a" fill="#1B4332" name="Collected" />
                  <Bar dataKey="pending" stackId="a" fill="#95D5B2" name="Pending" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-2xl border border-[#E2EBE1] bg-white p-5 md:col-span-4">
            <h2 className="font-display text-lg font-bold">{t("By category")}</h2>
            {s.by_category.length === 0 ? <p className="mt-6 text-sm text-[#526D60]">{t("No entries this month.")}</p> : (
              <>
                <div className="h-44">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={s.by_category} dataKey="weight" nameKey="category" innerRadius={45} outerRadius={75} paddingAngle={2}>
                        {s.by_category.map((c) => <Cell key={c.category} fill={CATEGORY[c.category].color} />)}
                      </Pie>
                      <Tooltip formatter={kgFmt} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="space-y-1.5 text-sm">
                  {s.by_category.map((c) => (
                    <li key={c.category} className="flex items-center justify-between">
                      <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY[c.category].color }} />{c.category}</span>
                      <span className="font-mono text-xs">{kg(c.weight)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-[#E2EBE1] bg-white p-5 md:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">{t("Pickup days")}</h2>
                <p className="text-xs text-[#526D60]">
                  Scheduled: {s.pickup_days.length === 7 ? "every day" : s.pickup_days.map((d) => WEEKDAYS[d]).join(", ")}. A missed day is a scheduled pickup day with no pickup recorded.
                </p>
              </div>
              <PickupLegend />
            </div>
            <div className="mt-4"><PickupStrip daily={s.daily} /></div>
          </div>

          <BulkCheck s={s} />

          <div className="overflow-hidden rounded-2xl border border-[#E2EBE1] bg-white md:col-span-12">
            <h2 className="p-5 pb-3 font-display text-lg font-bold">{t("Pickup records")}</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-[#F1F5F0] text-left text-xs uppercase tracking-wider text-[#526D60]">
                  <tr>{["Date", "Category", "Weight", "Collected by", "When", "Amount", "Status"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-[#E2EBE1]">
                  {[...s.items].reverse().slice(0, 15).map((i) => (
                    <tr key={i.id} className="hover:bg-[#F8FAF7]">
                      <td className="px-5 py-3 font-mono text-xs">{i.date}</td>
                      <td className="px-5 py-3"><CategoryBadge category={i.category} /></td>
                      <td className="px-5 py-3"><WeightTag item={i} /></td>
                      <td className="px-5 py-3 text-xs">{i.collected_by || i.booked_by_name || "—"}</td>
                      <td className="px-5 py-3 font-mono text-xs">{fmtDateTime(i.collected_at)}</td>
                      <td className="px-5 py-3 font-mono text-xs">{i.amount != null ? inr(i.amount) : "—"}</td>
                      <td className="px-5 py-3"><StatusBadge status={i.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
