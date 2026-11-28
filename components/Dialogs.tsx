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
          <DialogDescription>{item?.category} from {item?.site_name} · estimated {kg(item?.est_weight)}</DialogDescription>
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
  const [form, setForm] = useState(() => {
    const taker = meta.takers.find((t) => t.id === item.booked_by_id);
    const who = persona.role === "taker" ? `${persona.name} (${persona.org})` : taker ? `${taker.name} (${taker.org})` : item.booked_by_name || "";
    return { collected_by: who, actual_weight: String(item.est_weight), amount: "", note: "", at: nowLocal() };
  });
  const [estimated, setEstimated] = useState(false);
  const [pay, setPay] = useState<"upi" | "cash" | "later">("upi");
  const [payRef, setPayRef] = useState("");
  const amountNum = form.amount === "" ? 0 : Number(form.amount);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });
  const diff = form.actual_weight ? Number(form.actual_weight) - item.est_weight : 0;

  const submit = async () => {
    setBusy(true);
    try {
      await api.post(`/waste/${item.id}/collect`, {
        collected_by: form.collected_by,
        actual_weight: Number(form.actual_weight),
        actual_is_estimated: estimated,
        collected_at: new Date(form.at).toISOString(),
        amount: form.amount === "" ? null : Number(form.amount),
        by: persona.role,
        paid: amountNum > 0 && pay !== "later",
        payment_method: amountNum > 0 && pay !== "later" ? pay : null,
        payment_ref: pay === "upi" ? payRef : null,
        note: form.note,
      });
      toast.success(estimated ? "Pickup recorded (weight estimated)." : "Pickup recorded with weighed amount.");
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#F1F5F0] p-3 text-xs">
        <CategoryBadge category={item.category} />
        <WeightTag item={item} />
        <span className="font-mono">Expected {priceRange(item.expected_min, item.expected_max)}</span>
        <span className="font-mono font-bold">Offered {priceRange(item.offered_min, item.offered_max, "—")}</span>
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
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="actual-weight">{estimated ? "Estimated weight (kg)" : "Weight on scale (kg)"}</Label>
          <Input id="actual-weight" type="number" step="0.1" min="0" value={form.actual_weight} onChange={set("actual_weight")} className="font-mono" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="amount">{t("Final amount paid (₹)")}</Label>
          <Input id="amount" type="number" min="0" placeholder={item.offered_min != null && item.offered_max ? `Offered ${priceRange(item.offered_min, item.offered_max)}` : "Leave blank if free"} value={form.amount} onChange={set("amount")} className="font-mono" />
        </div>
      </div>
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
      <label className="flex items-start gap-2 text-sm">
        <Checkbox checked={estimated} onCheckedChange={(v) => setEstimated(!!v)} className="mt-0.5" />
        <span>No scale at pickup — this weight is estimated{item.bag_count ? ` (site logged ${item.bag_count} bags/bins)` : ""}.</span>
      </label>
      {form.actual_weight && Math.abs(diff) > 0.05 && (
        <p className="font-mono text-xs text-slate-600">
          {diff > 0 ? "+" : ""}{diff.toFixed(1)} kg vs estimate — that&apos;s fine, honesty matters more than matching.
        </p>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="collect-note">{t("Pickup notes")}</Label>
        <Textarea id="collect-note" rows={2} placeholder={t("Vehicle no., condition, contamination…")} value={form.note} onChange={set("note")} />
      </div>
      <SafetyNote kind="collection" compact />
      <Button disabled={busy || !form.collected_by || !form.at || !(Number(form.actual_weight) > 0)} onClick={submit} className="h-12 rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">
        {busy ? "Saving…" : "Mark as collected"}
      </Button>
    </div>
  );
}
