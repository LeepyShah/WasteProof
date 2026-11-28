"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, Textarea } from "@/components/ui/form";
import { CategoryBadge, SafetyNote, WeightTag } from "@/components/bits";
import { useActivePersona, useMeta } from "@/components/PersonaContext";
import { api, errMsg } from "@/lib/api";
import { inr, kg, priceRange } from "@/lib/utils";
import { PaymentMethodPicker, UpiPay } from "@/components/Payment";
import type { WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

interface Props {
  item: WasteItem | null;
  onClose: () => void;
  onDone: () => void;
}
type FormProps = { item: WasteItem; onDone: () => void };

/** Current local time as a datetime-local input value (YYYY-MM-DDTHH:mm). */
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

/* Forms are keyed by item id, so each dialog opening starts from fresh state. */

export function CollectDialog({ item, onClose, onDone }: Props) {
  const t = useT();
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t("Confirm collection")}</DialogTitle>
          <DialogDescription>{item?.category} from {item?.site_name}{item?.est_weight != null ? ` · estimated ${kg(item.est_weight)}` : " · weight to be checked"}</DialogDescription>
        </DialogHeader>
        {item && <CollectForm key={item.id} item={item} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}

function CollectForm({ item, onDone }: FormProps) {
  const t = useT();
  const persona = useActivePersona();
  const meta = useMeta();
  // Sold per kg → the final amount is rate × actual weight, so the weight is required.
  const perKg = item.offer_mode === "per_kg" && item.offer_rate != null;
  const [form, setForm] = useState(() => {
    const taker = meta.takers.find((t) => t.id === item.booked_by_id);
    const who = persona.role === "taker" ? `${persona.name} (${persona.org})` : taker ? `${taker.name} (${taker.org})` : item.booked_by_name || "";
    return { collected_by: who, actual_weight: item.est_weight != null ? String(item.est_weight) : "", amount: "", note: "", at: nowLocal() };
  });
  const [estimated, setEstimated] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [pay, setPay] = useState<"upi" | "cash" | "later">("upi");
  const [payRef, setPayRef] = useState("");
  const [busy, setBusy] = useState(false);

  const weightBlank = form.actual_weight.trim() === "";
  const weight = weightBlank ? null : Number(form.actual_weight);
  const weightBad = !weightBlank && !(weight! > 0);
  const weightMissing = perKg && weightBlank;
  // Final amount: calculated for per-kg items, typed in for one-total-amount items.
  const amountNum = perKg ? (weight && weight > 0 ? Math.round(item.offer_rate! * weight) : 0) : form.amount === "" ? 0 : Number(form.amount);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });
  const diff = weight != null && item.est_weight != null ? weight - item.est_weight : 0;

  const submit = async () => {
    setBusy(true);
    try {
      await api.post(`/waste/${item.id}/collect`, {
        collected_by: form.collected_by,
        actual_weight: weight,
        actual_is_estimated: weight != null && estimated,
        collected_at: new Date(form.at).toISOString(),
        amount: perKg ? null : form.amount === "" ? null : Number(form.amount), // per kg: the server calculates it
        giver_agreed: agreed,
        by: persona.role,
        paid: amountNum > 0 && pay !== "later",
        payment_method: amountNum > 0 && pay !== "later" ? pay : null,
        payment_ref: pay === "upi" ? payRef : null,
        note: form.note,
      });
      toast.success(weight == null ? "Pickup recorded." : estimated ? "Pickup recorded (weight estimated)." : "Pickup recorded with weighed amount.");
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const offerLabel = perKg ? `₹${item.offer_rate}/kg` : priceRange(item.offered_min, item.offered_max, "—");

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#F1F5F0] p-3 text-xs">
        <CategoryBadge category={item.category} />
        <WeightTag item={item} />
        <span className="font-mono">Expected {priceRange(item.expected_min, item.expected_max)}</span>
        <span className="font-mono font-bold">Offered {offerLabel}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="collected-by">{t("Collected by")}</Label>
          <Input id="collected-by" value={form.collected_by} onChange={set("collected_by")} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="collected-at">{t("Pickup date & time")}</Label>
          <Input id="collected-at" type="datetime-local" max={nowLocal()} value={form.at} onChange={set("at")} className="font-mono" />
        </div>
      </div>

      <div className="grid gap-2 rounded-xl border border-[#E2EBE1] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="actual-weight">Actual weight (kg){perKg ? " — required, sold per kg" : " — optional"}</Label>
          {/* How the weight was taken: on a scale, or estimated */}
          <div className="inline-flex rounded-full border border-[#E2EBE1] bg-white p-0.5 text-xs font-semibold" role="radiogroup" aria-label="How was it weighed?">
            {([[false, "Weighed"], [true, "Estimated"]] as const).map(([v, label]) => (
              <button key={label} type="button" role="radio" aria-checked={estimated === v} onClick={() => setEstimated(v)}
                className={`rounded-full px-3 py-1 ${estimated === v ? "bg-[#1B4332] text-emerald-50" : "text-slate-600"}`}>{label}</button>
            ))}
          </div>
        </div>
        <Input id="actual-weight" type="number" step="0.1" min="0" inputMode="decimal" value={form.actual_weight} onChange={set("actual_weight")}
          placeholder={perKg ? "e.g. 8" : "Leave blank if not weighed"} className={`font-mono ${weightBad || weightMissing ? "border-red-400" : ""}`} />
        {weightMissing && <p className="text-xs font-semibold text-red-700">This item is sold per kg — enter the actual weight.</p>}
        {weightBad && <p className="text-xs font-semibold text-red-700">Weight must be above 0.</p>}
        {weight != null && weight > 0 && item.est_weight != null && Math.abs(diff) > 0.05 && (
          <p className="font-mono text-xs text-slate-600">{diff > 0 ? "+" : ""}{diff.toFixed(1)} kg vs estimate — that&apos;s fine, honesty matters more than matching.</p>
        )}
      </div>

      {perKg ? (
        <div className="rounded-xl bg-[#F1F5F0] p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#526D60]">Final amount (calculated)</p>
          <p className="mt-1 font-mono text-lg font-black">
            ₹{item.offer_rate}/kg × {weight && weight > 0 ? `${weight} kg` : "? kg"} = {weight && weight > 0 ? inr(amountNum) : "—"}
          </p>
        </div>
      ) : (
        <div className="grid gap-1.5">
          <Label htmlFor="amount">{t("Final amount paid (₹)")}</Label>
          <Input id="amount" type="number" min="0" placeholder={item.offered_min != null && item.offered_max ? `Offered ${priceRange(item.offered_min, item.offered_max)}` : "Leave blank if free"} value={form.amount} onChange={set("amount")} className="font-mono" />
        </div>
      )}

      {amountNum > 0 && (
        <div className="grid gap-2 rounded-xl border border-[#E2EBE1] p-3">
          <Label>Payment of {inr(amountNum)}</Label>
          <PaymentMethodPicker method={pay} onChange={setPay} allowLater={setPay} />
          {pay === "upi" && persona.role === "taker" && <UpiPay siteId={item.site_id} amount={amountNum} note={`WasteProof ${item.category}`} />}
          {pay === "upi" && (
            <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} maxLength={40} placeholder={t("UPI reference (optional)")} className="font-mono" aria-label="UPI reference" />
          )}
          {pay === "later" && <p className="text-xs text-amber-800">Recorded as “to pay” — either side can mark it paid later from the Collected tab.</p>}
          <p className="text-[11px] text-[#526D60]">{t("Amounts are recorded by users, not verified by a bank.")}</p>
        </div>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor="collect-note">{t("Pickup notes")}</Label>
        <Textarea id="collect-note" rows={2} placeholder={t("Vehicle no., condition, contamination…")} value={form.note} onChange={set("note")} />
      </div>
      <SafetyNote kind="collection" compact />
      <label className="flex items-start gap-2 rounded-xl border border-[#1B4332]/30 bg-[#F8FAF7] p-3 text-sm font-semibold">
        <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(!!v)} className="mt-0.5" />
        <span>Giver agreed to this weight and amount</span>
      </label>
      <Button disabled={busy || !form.collected_by || !form.at || !agreed || weightMissing || weightBad} onClick={submit} className="h-12 rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">
        {busy ? "Saving…" : "Mark as collected"}
      </Button>
    </div>
  );
}
