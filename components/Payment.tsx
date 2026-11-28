"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { BadgeCheck, Banknote, Copy, Hourglass, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { useActivePersona, usePersona } from "@/components/PersonaContext";
import { api, errMsg } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { inr } from "@/lib/utils";
import type { WasteItem } from "@/lib/types";

/** Standard UPI deep link (NPCI spec): opens any UPI app with payee, amount and note filled in. */
export const upiLink = (vpa: string, name: string, amount: number, note: string) =>
  `upi://pay?${new URLSearchParams({ pa: vpa, pn: name, am: amount.toFixed(2), cu: "INR", tn: note.slice(0, 50) }).toString()}`;

/** QR + "open UPI app" for paying a site. Renders a hint if the site has no UPI ID. */
export function UpiPay({ siteId, amount, note }: { siteId: string; amount: number; note: string }) {
  const { meta } = usePersona();
  const t = useT();
  const site = meta?.givers.find((g) => g.id === siteId);
  const link = site?.upi_id ? upiLink(site.upi_id, site.upi_name || site.org, amount, note) : null;
  const [qr, setQr] = useState<{ link: string; data: string } | null>(null);

  useEffect(() => {
    let live = true;
    if (link) QRCode.toDataURL(link, { margin: 1, width: 220, color: { dark: "#1B4332" } }).then((data) => live && setQr({ link, data })).catch(() => {});
    return () => { live = false; };
  }, [link]);

  if (!site?.upi_id || !link)
    return <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{t("This site hasn't added a UPI ID yet — pay in cash or ask them to add one in their profile.")}</p>;

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E2EBE1] bg-white p-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr?.link === link ? <img src={qr.data} alt="UPI QR code" className="h-32 w-32 rounded-lg" /> : <div className="h-32 w-32 animate-pulse rounded-lg bg-[#F1F5F0]" />}
      <div className="min-w-0 flex-1 space-y-1.5 text-sm">
        <p className="font-mono text-2xl font-black">{inr(amount)}</p>
        <p className="text-xs text-[#526D60]">{t("Scan with any UPI app")} · {site.upi_name || site.org}</p>
        <p className="flex items-center gap-1 font-mono text-xs">
          {site.upi_id}
          <button type="button" onClick={() => navigator.clipboard?.writeText(site.upi_id!).then(() => toast.success("UPI ID copied"))} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Copy UPI ID"><Copy className="h-3 w-3" /></button>
        </p>
        <a href={link} className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white md:hidden">
          <Smartphone className="h-3.5 w-3.5" />{t("Open UPI app")}
        </a>
      </div>
    </div>
  );
}

export function PaymentBadge({ item }: { item: WasteItem }) {
  const t = useT();
  if (item.status !== "collected" || !item.amount) return null;
  return item.payment_status === "paid" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
      <BadgeCheck className="h-3 w-3" />{t("Paid")}{item.payment_method ? ` · ${item.payment_method === "upi" ? "UPI" : t("Cash")}` : ""}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
      <Hourglass className="h-3 w-3" />{t("To pay")}
    </span>
  );
}

/** After pickup: pay by UPI (QR) or cash, then record it. Either side can record it. */
export function PaymentDialog({ item, onClose, onDone }: { item: WasteItem | null; onClose: () => void; onDone: () => void }) {
  const t = useT();
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t("Pay by UPI")}</DialogTitle>
          <DialogDescription>{item?.category} · {item?.site_name}</DialogDescription>
        </DialogHeader>
        {item && <PaymentForm key={item.id} item={item} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}

function PaymentForm({ item, onDone }: { item: WasteItem; onDone: () => void }) {
  const persona = useActivePersona();
  const t = useT();
  const [method, setMethod] = useState<"upi" | "cash">("upi");
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api.post(`/waste/${item.id}/payment`, { by: persona.role, actor_id: persona.id, method, ref });
      toast.success(t("Payment recorded"));
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4">
      {persona.role === "taker" && <UpiPay siteId={item.site_id} amount={item.amount ?? 0} note={`WasteProof ${item.category}`} />}
      <PaymentMethodPicker method={method} onChange={setMethod} />
      {method === "upi" && (
        <div className="grid gap-1.5">
          <Label htmlFor="pay-ref">{t("UPI reference (optional)")}</Label>
          <Input id="pay-ref" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={40} placeholder="e.g. 4321 8765 0099" className="font-mono" />
        </div>
      )}
      <p className="text-xs text-[#526D60]">{t("Amounts are recorded by users, not verified by a bank.")}</p>
      <Button disabled={busy} onClick={submit} className="h-12 rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">
        {busy ? "…" : `${t("Mark as paid")} · ${inr(item.amount)}`}
      </Button>
    </div>
  );
}

export function PaymentMethodPicker({ method, onChange, allowLater }: { method: "upi" | "cash" | "later"; onChange: (m: "upi" | "cash") => void; allowLater?: (m: "later") => void }) {
  const t = useT();
  const opt = (m: "upi" | "cash" | "later", label: string, Icon: typeof Banknote) => (
    <button type="button" key={m} aria-pressed={method === m} onClick={() => (m === "later" ? allowLater?.("later") : onChange(m))}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold ${method === m ? "border-[#1B4332] bg-[#D8F3DC]" : "border-[#E2EBE1] bg-white hover:border-[#2D6A4F]"}`}>
      <Icon className="h-4 w-4" />{label}
    </button>
  );
  return (
    <div className="flex gap-2">
      {opt("upi", "UPI", Smartphone)}
      {opt("cash", t("Cash"), Banknote)}
      {allowLater && opt("later", t("To pay"), Hourglass)}
    </div>
  );
}
