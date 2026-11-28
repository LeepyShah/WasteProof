"use client";

import { MapPin, CalendarDays, Clock, RotateCcw } from "lucide-react";
import { HandoverInfo } from "@/components/Handover";
import { PaymentBadge } from "@/components/Payment";
import { AiTag, CategoryBadge, StatusBadge, StatusChain, WeightTag } from "@/components/bits";
import { usePersona } from "@/components/PersonaContext";
import { WET } from "@/lib/constants";
import { CATEGORY } from "@/lib/wp";
import { fmtDate, fmtDateTime, inr, priceRange, today } from "@/lib/utils";
import type { WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

export function WasteCard({ item, actions, index = 0 }: { item: WasteItem; actions?: React.ReactNode; index?: number }) {
  const t = useT();
  const { meta } = usePersona();
  const reg = meta?.takers.find((t) => t.id === item.booked_by_id)?.registration_no;
  const booked = item.status === "booked" || item.status === "collected";
  return (
    <article style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
      className="rise group flex flex-col overflow-hidden rounded-2xl border border-[#E2EBE1] bg-white transition-shadow hover:shadow-[0_12px_32px_-16px_rgba(27,67,50,0.35)]">
      <div className="relative h-36 overflow-hidden bg-[#F1F5F0]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.photo_url} alt={item.category} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute inset-x-0 top-0 h-1" style={{ background: CATEGORY[item.category].color }} />
        <div className="absolute left-3 top-3"><StatusBadge status={item.status} /></div>
        {item.ai && <div className="absolute right-3 top-3"><AiTag ai={item.ai} /></div>}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CategoryBadge category={item.category} />
          <WeightTag item={item} />
        </div>
        <div>
          <p className="font-display text-lg font-bold leading-tight">{item.site_name}</p>
          <p className="mt-1 flex items-center gap-3 text-xs text-[#526D60]">
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{item.site_area}</span>
            <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{fmtDate(item.date)}</span>
          </p>
        </div>
        {item.notes && <p className="line-clamp-2 text-sm text-slate-600">{item.notes}</p>}
        <p className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-xs text-slate-600">
          <span><span className="font-sans text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t("Expected")} </span>{priceRange(item.expected_min, item.expected_max)}</span>
          {booked && <span><span className="font-sans text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t("Offered")} </span>{item.offer_mode === "per_kg" && item.offer_rate != null ? `₹${item.offer_rate}/kg` : priceRange(item.offered_min, item.offered_max, "—")}</span>}
        </p>
        {item.category === WET && item.date < today() && (item.status === "available" || item.status === "logged") && (
          <p className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            <Clock className="h-3.5 w-3.5" />Wet waste from {fmtDate(item.date)} — should have gone the same day
          </p>
        )}
        <StatusChain status={item.status} />
        {item.edited_at && (item.status === "logged" || item.status === "available") && (
          <p className="text-[11px] text-slate-500">Edited {fmtDateTime(item.edited_at)}</p>
        )}
        {item.restored_at && (
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500" title="Audit trail: this entry was marked missed earlier">
            <RotateCcw className="h-3 w-3" />Restored after being marked missed · {fmtDateTime(item.restored_at)}
          </p>
        )}
        {item.status === "booked" && (
          <>
            <HandoverInfo item={item} />
            {reg && <p className="text-[10px] text-slate-500">Taker reg. no. {reg} · self-declared, not verified</p>}
          </>
        )}
        {item.status === "collected" && (
          <div className="rounded-lg bg-[#F1F5F0] px-3 py-2 text-xs text-slate-700">
            <p><b>{item.handover_mode === "dropoff" ? "Dropped off at" : "Collected by"}</b> {item.handover_mode === "dropoff" ? item.booked_by_name : item.collected_by}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 font-mono">{fmtDateTime(item.collected_at)} · final {item.amount != null ? inr(item.amount) : "no charge"} <PaymentBadge item={item} /></p>
          </div>
        )}
        {actions && <div className="mt-auto flex flex-wrap gap-2 pt-1">{actions}</div>}
      </div>
    </article>
  );
}
