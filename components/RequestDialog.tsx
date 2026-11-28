"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ShieldAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox, Label, Textarea } from "@/components/ui/form";
import { CategoryBadge, SafetyNote } from "@/components/bits";
import { useActivePersona } from "@/components/PersonaContext";
import { api, errMsg } from "@/lib/api";
import { RESTRICTED, WET } from "@/lib/constants";
import { inr, kg, priceRange, today, tomorrow } from "@/lib/utils";
import { sumWeights } from "@/lib/weight";
import { HandoverFields, handoverInvalid, type HandoverValue } from "@/components/Handover";
import type { Taker, WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

/** A taker's offer for one item: one total amount (min–max) or a rate per kg. */
export type Offer = { mode: "total" | "per_kg"; min: string; max: string; rate: string };

const num = (s: string) => (s.trim() === "" ? null : Number(s));

/** The total-amount offer that will actually be sent: blank → the site's expected range (as the server does). */
export function effectiveOffer(i: WasteItem, o?: Offer): [number | null, number | null] {
  if (o?.mode === "per_kg") return [null, null];
  const a = o ? num(o.min) : null;
  const b = o ? num(o.max) : null;
  if (a == null && b == null) return [i.expected_min, i.expected_max];
  return [a ?? b, b ?? a];
}

/** Human text of an offer, e.g. "₹10/kg ≈ ₹80" or "₹10/kg × weight at pickup". */
export function offerText(i: WasteItem, o: Offer | undefined, open = "Discuss at pickup") {
  if (o?.mode === "per_kg") {
    const r = num(o.rate);
    if (r == null) return "₹ —/kg";
    return i.est_weight != null ? `₹${r}/kg ≈ ${inr(r * i.est_weight)}` : `₹${r}/kg × weight at pickup`;
  }
  const [a, b] = effectiveOffer(i, o);
  return priceRange(a, b, open);
}

/** Sum a list of ranges; ranges that are null ("open to offers") are counted separately. */
function sumRanges(ranges: [number | null, number | null][]) {
  let lo = 0, hi = 0, open = 0;
  for (const [a, b] of ranges) {
    if (a == null && b == null) open++;
    else { lo += a ?? 0; hi += b ?? 0; }
  }
  const priced = ranges.length - open;
  const base = priced === 0 ? "" : priceRange(lo, hi);
  return open ? `${base}${base ? " + " : ""}${open} open to offers` : base || "Free";
}

export function offerTotals(items: WasteItem[], offers: Record<string, Offer>) {
  const invalid = items.some((i) => {
    const o = offers[i.id];
    if (o?.mode === "per_kg") { const r = num(o.rate); return r == null || !(r > 0) || !Number.isFinite(r); }
    const [a, b] = effectiveOffer(i, o);
    return (a != null && (a < 0 || !Number.isFinite(a))) || (b != null && (b < 0 || !Number.isFinite(b))) || (a != null && b != null && a > b);
  });
  const perKg = items.filter((i) => offers[i.id]?.mode === "per_kg");
  const totalItems = items.filter((i) => offers[i.id]?.mode !== "per_kg");
  const w = sumWeights(items);
  const base = totalItems.length ? sumRanges(totalItems.map((i) => effectiveOffer(i, offers[i.id]))) : "";
  const perKgText = perKg.length ? `${perKg.length} per kg (paid on actual weight)` : "";
  return {
    kg: w.kg,
    unknownKg: w.unknown, // items whose weight is checked at pickup — not counted as 0
    expected: sumRanges(items.map((i) => [i.expected_min, i.expected_max])),
    offered: [base, perKgText].filter(Boolean).join(" + ") || "Free",
    invalid,
  };
}

export function RequestDialog({ open, items, offers, onClose, onDone }: {
  open: boolean;
  items: WasteItem[];
  offers: Record<string, Offer>;
  onClose: () => void;
  onDone: (booked: boolean) => void;
}) {
  const t = useT();
  return (
    <Dialog open={open && items.length > 0} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t("Send pickup request")}</DialogTitle>
          <DialogDescription>{items[0]?.site_name} · {items[0]?.site_area}</DialogDescription>
        </DialogHeader>
        {open && items.length > 0 && <RequestForm items={items} offers={offers} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}

function RequestForm({ items, offers, onDone }: { items: WasteItem[]; offers: Record<string, Offer>; onDone: (booked: boolean) => void }) {
  const persona = useActivePersona();
  // Plan §5: wet waste goes the same day — if any is included, the whole request is for today.
  const sameDay = items.some((i) => i.category === WET);
  const restricted = items.some((i) => RESTRICTED.includes(i.category));
  // Taker proposes where/when; the site confirms or changes it afterwards.
  const [ho, setHo] = useState<HandoverValue>({ mode: "pickup", date: sameDay ? today() : tomorrow(), from: "", to: "" });
  const [note, setNote] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const tot = offerTotals(items, offers);
  const t = useT();

  const submit = async () => {
    setBusy(true);
    try {
      await api.post("/bookings", {
        taker_id: persona.id,
        pickup_date: ho.date,
        handover_mode: ho.mode,
        time_from: ho.from || null,
        time_to: ho.to || null,
        note,
        items: items.map((i) => {
          const o = offers[i.id];
          if (o?.mode === "per_kg") return { id: i.id, offer_mode: "per_kg", offer_rate: num(o.rate) };
          return { id: i.id, offer_mode: "total", offered_min: o ? num(o.min) : null, offered_max: o ? num(o.max) : null };
        }),
      });
      toast.success(`Requested ${items.length} item${items.length > 1 ? "s" : ""}. The site can see your offer.`);
      onDone(true);
    } catch (e) {
      toast.error(errMsg(e));
      onDone(false); // list reloads; whatever is still available stays selected
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="overflow-x-auto rounded-xl border border-[#E2EBE1]">
        <table className="w-full min-w-[480px] text-sm">
          <thead className="bg-[#F1F5F0] text-left text-xs uppercase tracking-wider text-[#526D60]">
            <tr><th className="px-3 py-2 font-semibold">{t("Item")}</th><th className="px-3 py-2 font-semibold">{t("Weight")}</th><th className="px-3 py-2 font-semibold">{t("Expected")}</th><th className="px-3 py-2 font-semibold">{t("Your offer")}</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E2EBE1]">
            {items.map((i) => {
              return (
                <tr key={i.id}>
                  <td className="px-3 py-2"><CategoryBadge category={i.category} /></td>
                  <td className="px-3 py-2 font-mono text-xs">{i.est_weight == null ? <span className="font-sans text-sky-800">to be checked</span> : `${i.is_estimated ? "~" : ""}${kg(i.est_weight)}`}</td>
                  <td className="px-3 py-2 font-mono text-xs">{priceRange(i.expected_min, i.expected_max)}</td>
                  <td className="px-3 py-2 font-mono text-xs font-bold">{offerText(i, offers[i.id])}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-[#1B4332] bg-[#F8FAF7] font-bold">
            <tr>
              <td className="px-3 py-2">Total ({items.length})</td>
              <td className="px-3 py-2 font-mono text-xs">~{kg(tot.kg)}</td>
              <td className="px-3 py-2 font-mono text-xs">{tot.expected}</td>
              <td className="px-3 py-2 font-mono text-xs text-[#1B4332]">{tot.offered}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs text-[#526D60]">The final price is agreed and recorded at pickup. Items you didn&apos;t select stay available for others.</p>

      <HandoverFields value={ho} onChange={setHo} taker={persona as Taker} sameDay={sameDay} siteName={items[0].site_name} />
      <p className="-mt-2 text-xs text-[#526D60]">{t("This is your proposal — the site can confirm it or suggest another time.")}</p>
      <div className="grid gap-1.5">
        <Label htmlFor="book-note">{t("Note for the site (optional)")}</Label>
        <Textarea id="book-note" rows={2} placeholder="e.g. Coming with a tempo" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      {restricted && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <p className="flex items-center gap-1.5 font-bold"><ShieldAlert className="h-4 w-4" />{t("E-waste & batteries")}</p>
          <p className="mt-1">Do not open, break or burn them. Make sure phones have personal data erased before you take them.</p>
        </div>
      )}
      <SafetyNote kind="booking" compact />
      <label className="flex items-start gap-2 text-sm">
        <Checkbox checked={agree} onCheckedChange={(v) => setAgree(!!v)} className="mt-0.5" />
        {t("I will be there on the agreed date and record the real weight and amount paid at handover.")}
      </label>
      <Button disabled={!agree || handoverInvalid(ho) || busy || tot.invalid} onClick={submit} className="h-12 rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">
        {busy ? "Sending…" : `I will take ${items.length > 1 ? `these ${items.length} items` : "it"}`}
      </Button>
    </div>
  );
}
