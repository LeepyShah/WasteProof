"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Building2, Check, Lock, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label } from "@/components/ui/form";
import { api, errMsg } from "@/lib/api";
import { RESTRICTED, SITE_TYPES, TAKER_TYPES } from "@/lib/constants";
import { WEEKDAYS } from "@/lib/dates";
import { LocationPicker } from "@/components/Maps";
import { CATEGORY } from "@/lib/wp";
import type { Giver, Role, Taker, TakerType } from "@/lib/types";
import { useT } from "@/lib/i18n";

const Chip = ({ on, onClick, children, title }: { on: boolean; onClick: () => void; children: React.ReactNode; title?: string }) => (
  <button type="button" onClick={onClick} title={title} aria-pressed={on}
    className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${on ? "border-[#1B4332] bg-[#1B4332] text-emerald-50" : "border-[#E2EBE1] bg-white text-slate-700 hover:border-[#2D6A4F]"}`}>
    {children}
  </button>
);

const Field = ({ id, label, hint, children }: { id?: string; label: string; hint?: string; children: React.ReactNode }) => (
  <div className="grid gap-1.5">
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && <p className="text-xs text-[#526D60]">{hint}</p>}
  </div>
);

interface FormProps<T> {
  initial?: T;
  onSaved: (saved: T) => void;
  submitLabel: string;
  /** Extra fields shown at the top of the form (e.g. email + password when signing up). */
  top?: React.ReactNode;
  /** Replace the default save (POST/PATCH) — the sign-up form sends account + profile together. */
  save?: (fields: Record<string, unknown>) => Promise<T>;
}

/* ── Giver (site) ───────────────────────────────────────────── */

export function GiverForm({ initial, onSaved, submitLabel, top, save }: FormProps<Giver>) {
  const t = useT();
  const [f, setF] = useState({
    org: initial?.org ?? "", type: initial?.type ?? "Society", area: initial?.area ?? "", address: initial?.address ?? "",
    name: initial?.name ?? "", title: initial?.title ?? "", pickup_days: initial?.pickup_days ?? [1, 2, 3, 4, 5, 6],
    upi_id: initial?.upi_id ?? "", upi_name: initial?.upi_name ?? "",
    lat: initial?.lat ?? null as number | null, lng: initial?.lng ?? null as number | null,
  });
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggleDay = (d: number) => set("pickup_days", f.pickup_days.includes(d) ? f.pickup_days.filter((x) => x !== d) : [...f.pickup_days, d].sort());
  const preset = (days: number[]) => set("pickup_days", days);
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = save ? await save(f) : initial ? await api.patch<Giver>(`/sites/${initial.id}`, f) : await api.post<Giver>("/sites", f);
      onSaved(saved);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {top}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="g-org" label={t("Name of the place")}>
          <Input id="g-org" required value={f.org} onChange={(e) => set("org", e.target.value)} placeholder="e.g. Sunrise Residency Society" className="h-11" />
        </Field>
        <Field label={t("What kind of place?")}>
          <div className="flex flex-wrap gap-2">{SITE_TYPES.map((st) => <Chip key={st} on={f.type === st} onClick={() => set("type", st)}>{t(st)}</Chip>)}</div>
        </Field>
        <Field id="g-area" label={t("Area & city")} hint={t("Takers search by this.")}>
          <Input id="g-area" required value={f.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. HSR Layout, Bengaluru" className="h-11" />
        </Field>
        <Field id="g-address" label={t("Address (optional)")}>
          <Input id="g-address" value={f.address} onChange={(e) => set("address", e.target.value)} placeholder={t("Building, street")} className="h-11" />
        </Field>
        <Field id="g-name" label={t("Your name")}>
          <Input id="g-name" required value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Farhan Ali" className="h-11" />
        </Field>
        <Field id="g-title" label={t("Your role (optional)")}>
          <Input id="g-title" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Warden, Secretary, Housekeeping" className="h-11" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="g-upi" label={t("UPI ID for payments (optional)")} hint={t("Takers see a QR to pay you the final amount. Use your own UPI ID, e.g. name@okhdfcbank.")}>
          <Input id="g-upi" value={f.upi_id} onChange={(e) => set("upi_id", e.target.value)} placeholder="name@bank" className="h-11 font-mono" autoComplete="off" />
        </Field>
        <Field id="g-upi-name" label={t("Payee name (optional)")} hint={t("Shown in the UPI app.")}>
          <Input id="g-upi-name" value={f.upi_name} onChange={(e) => set("upi_name", e.target.value)} placeholder="e.g. Sunrise Residency RWA" className="h-11" />
        </Field>
      </div>

      <LocationPicker value={{ lat: f.lat ?? undefined, lng: f.lng ?? undefined }} onChange={(v) => setF((x) => ({ ...x, lat: v?.lat ?? null, lng: v?.lng ?? null }))}
        label={t("Where is the site? (helps takers plan pickups)")} />

      <Field label={t("Pickup days")} hint={t("Days a collector is expected. A scheduled day with no pickup recorded counts as a missed day.")}>
        <div className="flex flex-wrap items-center gap-2">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <Chip key={d} on={f.pickup_days.includes(d)} onClick={() => toggleDay(d)}>{t(WEEKDAYS[d])}</Chip>)}
          <span className="mx-1 h-6 w-px bg-[#E2EBE1]" />
          <button type="button" onClick={() => preset([0, 1, 2, 3, 4, 5, 6])} className={`text-xs font-semibold underline-offset-2 hover:underline ${same(f.pickup_days, [0, 1, 2, 3, 4, 5, 6]) ? "text-[#1B4332]" : "text-slate-500"}`}>{t("Every day")}</button>
          <button type="button" onClick={() => preset([1, 2, 3, 4, 5, 6])} className={`text-xs font-semibold underline-offset-2 hover:underline ${same(f.pickup_days, [1, 2, 3, 4, 5, 6]) ? "text-[#1B4332]" : "text-slate-500"}`}>{t("Mon–Sat")}</button>
        </div>
        {initial && <p className="text-xs text-amber-800">{t("Changing pickup days recalculates missed days for past months too.")}</p>}
      </Field>

      <Button type="submit" disabled={busy} className="h-12 w-full rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">{busy ? "Saving…" : submitLabel}</Button>
    </form>
  );
}

/* ── Taker ──────────────────────────────────────────────────── */

export function TakerForm({ initial, onSaved, submitLabel, top, save }: FormProps<Taker>) {
  const t = useT();
  const [f, setF] = useState({
    org: initial?.org ?? "", name: initial?.name ?? "", title: initial?.title ?? "",
    taker_type: (initial?.taker_type ?? "scrap") as TakerType,
    accepts: initial?.accepts ?? TAKER_TYPES.scrap.allowed.filter((c) => !RESTRICTED.includes(c)),
    ewaste_authorised: initial?.ewaste_authorised ?? false,
    registration_no: initial?.registration_no ?? "",
    area: initial?.area ?? "",
    address: initial?.address ?? "",
    accepts_dropoff: initial?.accepts_dropoff ?? false,
    lat: initial?.lat ?? null as number | null, lng: initial?.lng ?? null as number | null,
  });
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const chooseType = (t: TakerType) =>
    setF((x) => ({ ...x, taker_type: t, accepts: TAKER_TYPES[t].allowed.filter((c) => !RESTRICTED.includes(c)), ewaste_authorised: t === "scrap" && x.ewaste_authorised }));
  const toggleCat = (c: string) => set("accepts", f.accepts.includes(c) ? f.accepts.filter((x) => x !== c) : [...f.accepts, c]);
  const setAuthorised = (v: boolean) =>
    setF((x) => ({ ...x, ewaste_authorised: v, accepts: v ? [...new Set([...x.accepts, ...RESTRICTED])] : x.accepts.filter((c) => !RESTRICTED.includes(c)) }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = save ? await save(f) : initial ? await api.patch<Taker>(`/takers/${initial.id}`, f) : await api.post<Taker>("/takers", f);
      onSaved(saved);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const allowed = TAKER_TYPES[f.taker_type].allowed;

  return (
    <form onSubmit={submit} className="space-y-6">
      {top}
      <Field label={t("What kind of taker are you?")}>
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(TAKER_TYPES) as TakerType[]).map((tt) => (
            <button type="button" key={tt} onClick={() => chooseType(tt)} aria-pressed={f.taker_type === tt}
              className={`rounded-xl border p-3 text-left transition-colors ${f.taker_type === tt ? "border-[#1B4332] bg-[#D8F3DC]" : "border-[#E2EBE1] bg-white hover:border-[#2D6A4F]"}`}>
              <span className="block text-sm font-bold">{t(TAKER_TYPES[tt].label)}</span>
              <span className="block text-xs text-[#526D60]">{t(TAKER_TYPES[tt].who)}</span>
            </button>
          ))}
        </div>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="t-org" label={t("Organisation (or your own name)")}>
          <Input id="t-org" required value={f.org} onChange={(e) => set("org", e.target.value)} placeholder="e.g. Green Kabadi Services" className="h-11" />
        </Field>
        <Field id="t-name" label={t("Contact person")}>
          <Input id="t-name" required value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Raju Kumar" className="h-11" />
        </Field>
        <Field id="t-title" label={t("Role (optional)")}>
          <Input id="t-title" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Owner, Field coordinator" className="h-11" />
        </Field>
        <Field id="t-area" label={t("Area & city")}>
          <Input id="t-area" value={f.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. Bommanahalli, Bengaluru" className="h-11" />
        </Field>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2EBE1] bg-[#F8FAF7] p-4">
        <label className="flex items-start gap-2 text-sm">
          <Checkbox checked={f.accepts_dropoff} onCheckedChange={(v) => set("accepts_dropoff", !!v)} className="mt-0.5" />
          <span><b>{t("Sites can drop off waste at my place")}</b> — otherwise you always go to the site to collect.</span>
        </label>
        <Field id="t-address" label={f.accepts_dropoff ? "Drop-off address" : "Address (optional)"} hint={f.accepts_dropoff ? "Sites see this when they choose to drop off." : undefined}>
          <Input id="t-address" required={f.accepts_dropoff} value={f.address} onChange={(e) => set("address", e.target.value)} placeholder={t("Yard / centre address, landmark")} className="h-11" />
        </Field>
      </div>

      <Field label={t("Waste you'll take")} hint={t("You'll only see these types in the marketplace.")}>
        <div className="grid gap-2 sm:grid-cols-2">
          {allowed.map((c) => {
            const locked = RESTRICTED.includes(c) && !f.ewaste_authorised;
            const on = f.accepts.includes(c) && !locked;
            const Icon = CATEGORY[c].icon;
            return (
              <button type="button" key={c} disabled={locked} onClick={() => toggleCat(c)} aria-pressed={on}
                title={locked ? "Only authorised e-waste recyclers can take this" : undefined}
                className={`flex items-center gap-2 rounded-xl border p-3 text-left text-sm font-semibold transition-colors ${on ? "border-[#1B4332] bg-[#D8F3DC]" : "border-[#E2EBE1] bg-white"} ${locked ? "cursor-not-allowed opacity-50" : "hover:border-[#2D6A4F]"}`}>
                <Icon className="h-4 w-4 shrink-0" style={{ color: CATEGORY[c].color }} />
                <span className="flex-1">{t(c)}</span>
                {locked ? <Lock className="h-3.5 w-3.5" /> : on ? <Check className="h-4 w-4 text-[#1B4332]" /> : null}
              </button>
            );
          })}
        </div>
      </Field>

      <LocationPicker value={{ lat: f.lat ?? undefined, lng: f.lng ?? undefined }} onChange={(v) => setF((x) => ({ ...x, lat: v?.lat ?? null, lng: v?.lng ?? null }))}
        label={t("Your base on the map (shows distance to sites; drop-off point)")} />

      {f.taker_type === "scrap" && (
        <div className="space-y-3 rounded-xl border border-[#E2EBE1] bg-[#F8FAF7] p-4">
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={f.ewaste_authorised} onCheckedChange={(v) => setAuthorised(!!v)} className="mt-0.5" />
            <span><b>{t("I am an authorised e-waste recycler")}</b> — unlocks E-waste (old phones, radios) and Batteries.</span>
          </label>
          {f.ewaste_authorised && (
            <Field id="t-reg" label={t("Registration number")} hint={t("Shown to sites as self-declared. WasteProof does not verify it.")}>
              <Input id="t-reg" required value={f.registration_no} onChange={(e) => set("registration_no", e.target.value)} placeholder="e.g. KA-EW-1234" className="h-11 font-mono" />
            </Field>
          )}
        </div>
      )}
      {f.taker_type !== "scrap" && (
        <Field id="t-reg2" label={t("Registration number (optional)")} hint={t("Self-declared — not verified by WasteProof.")}>
          <Input id="t-reg2" value={f.registration_no} onChange={(e) => set("registration_no", e.target.value)} placeholder="e.g. NGO registration" className="h-11 font-mono" />
        </Field>
      )}

      <Button type="submit" disabled={busy} className="h-12 w-full rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">{busy ? "Saving…" : submitLabel}</Button>
    </form>
  );
}

export const RoleIcon = ({ role }: { role: Role }) => (role === "giver" ? <Building2 className="h-5 w-5 text-[#1B4332]" /> : <Truck className="h-5 w-5 text-[#1B4332]" />);
