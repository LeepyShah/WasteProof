"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlarmClock, Building2, CheckCircle2, Clock, Hourglass, MapPin, Truck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/form";
import { useActivePersona, usePersona } from "@/components/PersonaContext";
import { DirectionsLink } from "@/components/Maps";
import { hasLoc } from "@/lib/geo";
import { api, errMsg } from "@/lib/api";
import { WET } from "@/lib/constants";
import { fmtDate, fmtDateTime, fmtWindow, today } from "@/lib/utils";
import type { HandoverMode, Taker, WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

/* ── Shared form fields: mode + date + time window ──────────── */

export interface HandoverValue {
  mode: HandoverMode;
  date: string;
  from: string;
  to: string;
}

const SLOTS: { label: string; from: string; to: string }[] = [
  { label: "Morning", from: "09:00", to: "12:00" },
  { label: "Afternoon", from: "12:00", to: "16:00" },
  { label: "Evening", from: "16:00", to: "19:00" },
];

function ModeCard({ on, onPick, icon: Icon, title, sub, disabled }: { on: boolean; onPick: () => void; icon: typeof Truck; title: string; sub: string; disabled?: string }) {
  return (
    <button type="button" disabled={!!disabled} onClick={onPick} aria-pressed={on} title={disabled}
      className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${on ? "border-[#1B4332] bg-[#D8F3DC]" : "border-[#E2EBE1] bg-white hover:border-[#2D6A4F]"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#1B4332]" />
      <span><span className="block text-sm font-bold">{title}</span><span className="block text-xs text-[#526D60]">{disabled ?? sub}</span></span>
    </button>
  );
}

export function HandoverFields({ value, onChange, taker, sameDay, siteName }: {
  value: HandoverValue;
  onChange: (v: HandoverValue) => void;
  taker: Taker | undefined;
  sameDay: boolean; // wet waste → today only
  siteName: string;
}) {
  const t = useT();
  const set = (p: Partial<HandoverValue>) => onChange({ ...value, ...p });
  const canDrop = !!taker?.accepts_dropoff && !!(taker.address || taker.area);
  const bad = value.from && value.to && value.from >= value.to;

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label>{t("Where does the handover happen?")}</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          <ModeCard on={value.mode === "pickup"} onPick={() => set({ mode: "pickup" })} icon={Truck} title={t("Taker comes to the site")} sub={`Collect at ${siteName}`} />
          <ModeCard on={value.mode === "dropoff"} onPick={() => set({ mode: "dropoff" })} icon={Building2} title={t("Site drops it off")} sub={`Bring to ${taker?.org ?? "the taker"}${taker?.area ? `, ${taker.area}` : ""}`}
            disabled={canDrop ? undefined : `${taker?.org ?? "This taker"} doesn't accept drop-offs`} />
        </div>
        {value.mode === "dropoff" && taker?.address && (
          <p className="flex items-start gap-1.5 rounded-lg bg-[#F1F5F0] px-3 py-2 text-xs"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span><b>{t("Drop-off address:")}</b> {taker.address}{taker.area ? `, ${taker.area}` : ""}</span></p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="ho-date">{t("Date")}</Label>
          <Input id="ho-date" type="date" min={today()} max={sameDay ? today() : undefined} disabled={sameDay} value={value.date} onChange={(e) => set({ date: e.target.value })} />
          {sameDay && <p className="text-xs font-semibold text-amber-800">{t("Includes wet waste — must be today.")}</p>}
        </div>
        <div className="grid gap-1.5">
          <Label>{t("Time (optional)")}</Label>
          <div className="flex flex-wrap gap-1.5">
            {SLOTS.map((s) => {
              const on = value.from === s.from && value.to === s.to;
              return (
                <button type="button" key={s.label} onClick={() => set(on ? { from: "", to: "" } : { from: s.from, to: s.to })} aria-pressed={on}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? "border-[#1B4332] bg-[#1B4332] text-emerald-50" : "border-[#E2EBE1] bg-white hover:border-[#2D6A4F]"}`}>
                  {t(s.label)}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <Input type="time" value={value.from} onChange={(e) => set({ from: e.target.value })} className={`h-9 font-mono ${bad ? "border-red-400" : ""}`} aria-label={t("From")} />
            <span className="text-xs text-slate-400">{t("to")}</span>
            <Input type="time" value={value.to} onChange={(e) => set({ to: e.target.value })} className={`h-9 font-mono ${bad ? "border-red-400" : ""}`} aria-label={t("To")} />
          </div>
          {bad && <p className="text-xs font-semibold text-red-700">{t("The window must end after it starts.")}</p>}
        </div>
      </div>
    </div>
  );
}

export const handoverInvalid = (v: HandoverValue) => !v.date || (!!v.from && !!v.to && v.from >= v.to);

/* ── Read-only summary on cards ─────────────────────────────── */

export function HandoverInfo({ item }: { item: WasteItem }) {
  const t = useT();
  const { meta } = usePersona();
  const taker = meta?.takers.find((t) => t.id === item.booked_by_id);
  const drop = item.handover_mode === "dropoff";
  const booked = item.status === "booked";
  const late = booked && !!item.pickup_date && item.pickup_date < today();
  const confirmed = item.schedule_status === "confirmed";
  const site = meta?.givers.find((g) => g.id === item.site_id);
  // Where the handover happens: the site for a pickup, the taker's yard for a drop-off.
  const dest = drop ? taker : site;

  return (
    <div className={`space-y-1 rounded-lg px-3 py-2 text-xs ${late ? "bg-red-50 text-red-900" : booked ? "bg-blue-50 text-blue-900" : "bg-[#F1F5F0] text-slate-700"}`}>
      <p className="flex items-start gap-1.5 font-semibold">
        {drop ? <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
        <span>
          {drop ? <>{t("Site drops off at")} <b>{item.booked_by_name}</b></> : <><b>{item.booked_by_name}</b> {t("comes to the site")}</>}
          {booked && <> · {fmtDate(item.pickup_date)}, {fmtWindow(item.pickup_time_from, item.pickup_time_to)}</>}
        </span>
      </p>
      {drop && taker?.address && <p className="flex items-start gap-1.5 pl-5 opacity-90"><MapPin className="mt-0.5 h-3 w-3 shrink-0" />{taker.address}{taker.area ? `, ${taker.area}` : ""}</p>}
      {booked && hasLoc(dest) && <p className="pl-5"><DirectionsLink to={dest} /></p>}
      {booked && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-5">
          {late ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"><AlarmClock className="h-3 w-3" />{t("Late")}</span>
          ) : confirmed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"><CheckCircle2 className="h-3 w-3" />{t("Confirmed by site")}</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"><Hourglass className="h-3 w-3" />{t("Waiting for site to confirm")}</span>
          )}
          <span className="flex items-center gap-1 opacity-80"><Clock className="h-3 w-3" />Requested {fmtDateTime(item.booked_at)}</span>
        </p>
      )}
      {item.schedule_note && <p className="pl-5 italic opacity-90">“{item.schedule_note}”</p>}
    </div>
  );
}

/* ── Dialog to set/change the plan (site confirms, taker requests a change) ── */

export function ScheduleDialog({ item, groupSize, onClose, onDone }: { item: WasteItem | null; groupSize?: number; onClose: () => void; onDone: () => void }) {
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {item && <ScheduleForm key={item.id} item={item} groupSize={groupSize ?? 1} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}

function ScheduleForm({ item, groupSize, onDone }: { item: WasteItem; groupSize: number; onDone: () => void }) {
  const persona = useActivePersona();
  const { meta } = usePersona();
  const taker = meta?.takers.find((t) => t.id === item.booked_by_id);
  const isGiver = persona.role === "giver";
  const [v, setV] = useState<HandoverValue>({
    mode: item.handover_mode ?? "pickup",
    date: item.pickup_date && item.pickup_date >= today() ? item.pickup_date : today(),
    from: item.pickup_time_from ?? "",
    to: item.pickup_time_to ?? "",
  });
  const [note, setNote] = useState(item.schedule_note ?? "");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ count: number }>(`/waste/${item.id}/schedule`, {
        by: persona.role, actor_id: persona.id, mode: v.mode, date: v.date, time_from: v.from || null, time_to: v.to || null, note,
      });
      toast.success(isGiver ? "Pickup time confirmed" : "Change sent — waiting for the site to confirm", {
        description: r.count > 1 ? `Applied to all ${r.count} items in this request.` : undefined,
      });
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">{isGiver ? "Set time & place" : "Change pickup time"}</DialogTitle>
        <DialogDescription>
          {isGiver ? `${item.booked_by_name} requested this` : `${item.site_name}`}
          {groupSize > 1 ? ` · applies to all ${groupSize} items in this request` : ""}
        </DialogDescription>
      </DialogHeader>
      <HandoverFields value={v} onChange={setV} taker={taker} sameDay={item.category === WET} siteName={item.site_name} />
      <div className="grid gap-1.5">
        <Label htmlFor="ho-note">{isGiver ? "Instructions for the taker (optional)" : "Message for the site (optional)"}</Label>
        <Textarea id="ho-note" rows={2} placeholder={isGiver ? "e.g. Use the back gate, ask for Ramesh at security" : "e.g. Van broke down, can we do tomorrow?"} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <p className="text-xs text-[#526D60]">
        {isGiver ? "Saving confirms this plan. The taker sees it on their My pickups page." : "The site will see your change and needs to confirm it."}
      </p>
      <Button disabled={busy || handoverInvalid(v)} onClick={submit} className="h-12 rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">
        {busy ? "Saving…" : isGiver ? "Confirm time & place" : "Send change"}
      </Button>
    </>
  );
}
