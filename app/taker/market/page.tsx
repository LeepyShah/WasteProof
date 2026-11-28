"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, List as ListIcon, Map as MapIcon, MapPin, Search, Send, X } from "lucide-react";
import { useFetch } from "@/lib/hooks";
import { Checkbox, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { AiTag, CategoryBadge, Empty, FilterTabs, PageHead, SafetyNote, Skeleton, WeightTag } from "@/components/bits";
import { RequestDialog, offerTotals, type Offer } from "@/components/RequestDialog";
import { useActivePersona, useMeta } from "@/components/PersonaContext";
import { DirectionsLink, WasteMap } from "@/components/Maps";
import { fmtKm, hasLoc, km } from "@/lib/geo";
import { useT } from "@/lib/i18n";
import { awaitingText, sumWeights } from "@/lib/weight";
import { api } from "@/lib/api";
import { WET } from "@/lib/constants";
import { fmtDate, inr, kg, priceRange, slug, today } from "@/lib/utils";
import type { WasteItem } from "@/lib/types";

/** Prefill an offer with what the site expects (blank when open to offers). */
const initialOffer = (i: WasteItem): Offer => ({
  mode: i.est_weight == null && i.expected_min == null ? "per_kg" : "total",
  rate: "",
  min: i.expected_min == null ? "" : String(i.expected_min),
  max: i.expected_max == null ? "" : String(i.expected_max),
});

/** "~45 kg" or "~45 kg + 2 to be weighed" — unknown weights are never counted as 0. */
const weightSummary = (w: { kg: number; unknown: number }) =>
  [w.kg > 0 || !w.unknown ? `~${kg(w.kg)}` : "", w.unknown ? `${w.unknown} to be weighed` : ""].filter(Boolean).join(" + ");

export default function Marketplace() {
  const persona = useActivePersona();
  const accepts = persona.accepts ?? [];
  const [filter, setFilter] = useState("suits");
  const [q, setQ] = useState("");
  // Selection: one site at a time (one request = one site), each item with its own offer.
  const [siteId, setSiteId] = useState<string | null>(null);
  const [offers, setOffers] = useState<Record<string, Offer>>({});
  const [requesting, setRequesting] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const meta = useMeta();
  const t = useT();

  // Plan §2: each taker sees only items of their type — tabs are built from what they accept,
  // and the server filters by taker_id too (incl. e-waste/batteries only if authorised).
  const tabs: { id: string; label: string; cat?: string }[] = [{ id: "suits", label: "All my types" }, ...accepts.map((c) => ({ id: slug(c), label: c, cat: c }))];
  const category = tabs.find((x) => x.id === filter)?.cat ?? "";
  const { data: items, reload } = useFetch(`${persona.id}|${filter}`, () =>
    api.get<WasteItem[]>("/waste", { status: "available", taker_id: persona.id, category }));

  const shown = useMemo(
    () => (items || []).filter((i) => `${i.site_name} ${i.site_area} ${i.notes} ${i.category}`.toLowerCase().includes(q.toLowerCase())),
    [items, q],
  );
  const me = hasLoc(persona) ? { lat: persona.lat!, lng: persona.lng! } : null;
  const siteOf = (id: string) => meta.givers.find((g) => g.id === id);
  const distTo = (siteId: string) => { const s = siteOf(siteId); return me && hasLoc(s) ? km(me, s) : null; };
  const groups = useMemo(() => {
    const m = new Map<string, WasteItem[]>();
    for (const i of shown) m.set(i.site_id, [...(m.get(i.site_id) ?? []), i]);
    // Nearest sites first when the taker has set their location.
    const list = [...m.values()];
    return me ? list.sort((a, b) => (distTo(a[0].site_id) ?? 1e9) - (distTo(b[0].site_id) ?? 1e9)) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, meta, me?.lat, me?.lng]);

  // Drop selections for items that disappeared (booked by someone else, filtered out).
  const visibleIds = new Set((items || []).map((i) => i.id));
  const selectedItems = (items || []).filter((i) => offers[i.id] && visibleIds.has(i.id));
  const totals = offerTotals(selectedItems, offers);

  const startSite = (sid: string, name: string) => {
    if (siteId && siteId !== sid && selectedItems.length) toast.info(`Started a new request for ${name}`, { description: "One request covers one site. Your other selection was cleared." });
    if (siteId !== sid) setOffers({});
    setSiteId(sid);
  };
  const toggle = (i: WasteItem) => {
    startSite(i.site_id, i.site_name);
    setOffers((o) => {
      const next = siteId === i.site_id ? { ...o } : {};
      if (next[i.id]) delete next[i.id];
      else next[i.id] = initialOffer(i);
      return next;
    });
  };
  const toggleAll = (group: WasteItem[]) => {
    const sid = group[0].site_id;
    const all = group.every((i) => offers[i.id]) && siteId === sid;
    startSite(sid, group[0].site_name);
    setOffers(all ? {} : Object.fromEntries(group.map((i) => [i.id, offers[i.id] ?? initialOffer(i)])));
  };
  const setOffer = (id: string, k: keyof Offer, v: string) => setOffers((o) => ({ ...o, [id]: { ...o[id], [k]: v } }));
  const clear = () => { setOffers({}); setSiteId(null); };

  const shownW = sumWeights(shown);

  return (
    <>
      <PageHead eyebrow={`${persona.org} · ${persona.type}`} title={t("Available near you")}>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input placeholder={t("Search site, area or type")} value={q} onChange={(e) => setQ(e.target.value)} className="h-11 rounded-full bg-white pl-9" />
        </div>
      </PageHead>
      <p className="-mt-4 mb-5 text-xs text-[#526D60]">
        You take: {accepts.join(", ")}.
        {persona.registration_no && <> Reg. no. {persona.registration_no} — self-declared, not verified by WasteProof.</>}
      </p>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1"><FilterTabs tabs={tabs.map((x) => ({ ...x, label: t(x.label) }))} value={filter} onChange={setFilter} /></div>
        <div className="mb-6 inline-flex shrink-0 rounded-full border border-[#E2EBE1] bg-white p-1 text-sm font-semibold">
          {([["list", t("List"), ListIcon], ["map", t("Map"), MapIcon]] as const).map(([v, label, Icon]) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 ${view === v ? "bg-[#1B4332] text-emerald-50" : "text-slate-600"}`}><Icon className="h-4 w-4" />{label}</button>
          ))}
        </div>
      </div>
      {!me && <p className="-mt-4 mb-4 text-xs text-[#526D60]">{t("Tip: set your location in your profile to see the nearest sites first.")}</p>}
      <div className="mb-6 grid gap-4 lg:grid-cols-12">
        <div className="flex items-center gap-6 rounded-2xl border border-[#E2EBE1] bg-white p-5 lg:col-span-5">
          <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">{t("Sites")}</p><p className="font-mono text-3xl font-black">{groups.length}</p></div>
          <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">{t("Items")}</p><p className="font-mono text-3xl font-black">{shown.length}</p></div>
          <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">{t("Est. total")}</p><p className="font-mono text-3xl font-black">{kg(shownW.kg)}</p>{shownW.unknown > 0 && <p className="text-[11px] text-sky-800">+ {awaitingText(shownW.unknown)}</p>}</div>
        </div>
        <div className="lg:col-span-7"><SafetyNote kind="booking" compact /></div>
      </div>

      {items !== null && shown.length > 0 && view === "map" && (
        <div className="mb-6">
          <WasteMap height={440} points={[
            ...(me ? [{ id: "me", ...me, label: persona.org, sub: "You", kind: "taker" as const }] : []),
            ...groups.flatMap((g) => {
              const s = siteOf(g[0].site_id);
              if (!hasLoc(s)) return [];
              const d = distTo(s.id);
              return [{ id: s.id, lat: s.lat!, lng: s.lng!, label: s.org, badge: g.length, kind: "site" as const,
                sub: `${g.length} item${g.length > 1 ? "s" : ""} · ${weightSummary(sumWeights(g))}${d != null ? ` · ${fmtKm(d)} km` : ""}`,
                openLabel: "Show items", onOpen: () => { setQ(s.org); setView("list"); } }];
            }),
          ]} />
          <p className="mt-2 text-xs text-[#526D60]">{groups.filter((g) => !hasLoc(siteOf(g[0].site_id))).length > 0 && "Some sites haven't set their location yet and aren't on the map. "}Tap a pin to see that site&apos;s items.</p>
        </div>
      )}
      {items === null ? <Skeleton /> : shown.length === 0 ? <Empty text={t("No available waste matches this filter right now.")} /> : view === "map" ? null : (
        <div className="space-y-5 pb-24">
          {groups.map((group) => {
            const sid = group[0].site_id;
            const active = siteId === sid;
            const nSel = active ? group.filter((i) => offers[i.id]).length : 0;
            const allOn = nSel === group.length;
            return (
              <section key={sid} className={`rise overflow-hidden rounded-2xl border bg-white transition-colors ${active && nSel ? "border-[#1B4332] shadow-[0_12px_32px_-20px_rgba(27,67,50,0.6)]" : "border-[#E2EBE1]"}`}>
                <header className="flex flex-wrap items-center gap-3 border-b border-[#E2EBE1] bg-[#F8FAF7] px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg font-bold leading-tight">{group[0].site_name}</p>
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[#526D60]"><MapPin className="h-3 w-3" />{group[0].site_area} · {group.length} item{group.length > 1 ? "s" : ""} available
                      {distTo(sid) != null && <b className="text-[#1B4332]">· {t("{km} km away", { km: fmtKm(distTo(sid)!) })}</b>}
                      <DirectionsLink to={siteOf(sid)} /></p>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 rounded-full border border-[#E2EBE1] bg-white px-3 py-1.5 text-sm font-semibold">
                    <Checkbox checked={allOn ? true : nSel > 0 ? "indeterminate" : false} onCheckedChange={() => toggleAll(group)} aria-label={`Select all from ${group[0].site_name}`} />
                    {t("Select all")}
                  </label>
                </header>
                <ul className="divide-y divide-[#E2EBE1]">
                  {group.map((i) => {
                    const on = active && !!offers[i.id];
                    const o = offers[i.id];
                    const bad = on && o && o.mode === "total" && o.min !== "" && o.max !== "" && Number(o.min) > Number(o.max);
                    return (
                      <li key={i.id} className={`flex flex-wrap items-start gap-3 px-4 py-3 ${on ? "bg-[#F1F8F2]" : ""}`}>
                        <Checkbox checked={on} onCheckedChange={() => toggle(i)} className="mt-1" aria-label={`Select ${i.category}`} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={i.photo_url} alt="" className="h-14 w-16 shrink-0 cursor-pointer rounded-lg object-cover" onClick={() => toggle(i)} />
                        <div className="min-w-0 flex-1 cursor-pointer" onClick={() => toggle(i)}>
                          <div className="flex flex-wrap items-center gap-1.5"><CategoryBadge category={i.category} /><WeightTag item={i} /><AiTag ai={i.ai} /></div>
                          <p className="mt-1 flex items-center gap-1 text-xs text-[#526D60]"><CalendarDays className="h-3 w-3" />{fmtDate(i.date)}{i.notes ? ` · ${i.notes}` : ""}</p>
                          {i.category === WET && i.date < today() && <p className="mt-0.5 text-xs font-semibold text-amber-800">{t("Wet waste from an earlier day")}</p>}
                        </div>
                        <div className="w-full text-right sm:w-auto">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t("Expected")}</p>
                          <p className="font-mono text-sm font-bold">{priceRange(i.expected_min, i.expected_max)}</p>
                        </div>
                        {on && o && (
                          <div className="flex w-full flex-wrap items-center justify-end gap-2 pl-7 sm:pl-0">
                            {/* Offer either one total amount, or a rate per kg (paid on the weight at pickup). */}
                            <div className="inline-flex rounded-full border border-[#E2EBE1] bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Offer type">
                              {([["total", "Total ₹"], ["per_kg", "₹ per kg"]] as const).map(([m, label]) => (
                                <button key={m} type="button" onClick={() => setOffer(i.id, "mode", m)} aria-pressed={o.mode === m}
                                  className={`rounded-full px-2.5 py-1 ${o.mode === m ? "bg-[#1B4332] text-emerald-50" : "text-slate-600"}`}>{label}</button>
                              ))}
                            </div>
                            {o.mode === "per_kg" ? (
                              <>
                                <span className="text-xs font-semibold text-[#1B4332]">₹</span>
                                <Input type="number" min="0" step="0.5" inputMode="decimal" placeholder="rate" value={o.rate} onChange={(e) => setOffer(i.id, "rate", e.target.value)}
                                  className={`h-9 w-20 font-mono ${o.rate !== "" && !(Number(o.rate) > 0) ? "border-red-400" : ""}`} aria-label="Rate per kg" />
                                <span className="text-xs text-slate-500">/kg{i.est_weight != null && Number(o.rate) > 0 ? ` ≈ ${inr(Number(o.rate) * i.est_weight)}` : " × weight at pickup"}</span>
                              </>
                            ) : (
                              <>
                                <span className="text-xs font-semibold text-[#1B4332]">{t("Your offer ₹")}</span>
                                <Input type="number" min="0" inputMode="numeric" placeholder={t("from")} value={o.min} onChange={(e) => setOffer(i.id, "min", e.target.value)} className={`h-9 w-24 font-mono ${bad ? "border-red-400" : ""}`} aria-label="Offer from" />
                                <span className="text-xs text-slate-400">{t("to")}</span>
                                <Input type="number" min="0" inputMode="numeric" placeholder={t("to")} value={o.max} onChange={(e) => setOffer(i.id, "max", e.target.value)} className={`h-9 w-24 font-mono ${bad ? "border-red-400" : ""}`} aria-label="Offer to" />
                              </>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {selectedItems.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 px-3 md:bottom-4">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#1B4332] bg-white/95 p-3 pl-5 shadow-xl backdrop-blur">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{selectedItems.length} item{selectedItems.length > 1 ? "s" : ""} from {selectedItems[0].site_name}</p>
              <p className="font-mono text-xs text-[#526D60]">
                {weightSummary({ kg: totals.kg, unknown: totals.unknownKg })} · expected {totals.expected} · your offer <b className="text-[#1B4332]">{totals.offered}</b>
              </p>
            </div>
            <Button variant="ghost" onClick={clear} className="rounded-full" aria-label={t("Clear selection")}><X className="h-4 w-4" />{t("Clear")}</Button>
            <Button onClick={() => setRequesting(true)} disabled={totals.invalid} className="rounded-full bg-[#1B4332] hover:bg-[#2D6A4F]">
              <Send className="h-4 w-4" />{t("Send request")}
            </Button>
          </div>
        </div>
      )}

      <RequestDialog open={requesting} items={selectedItems} offers={offers} onClose={() => setRequesting(false)}
        onDone={(ok) => { setRequesting(false); if (ok) clear(); reload(); }} />
    </>
  );
}
