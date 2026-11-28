"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Minus, Plus, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Switch, Textarea } from "@/components/ui/form";
import { AiScanner, type ScanResult } from "@/components/AiScanner";
import { api, errMsg } from "@/lib/api";
import { CATEGORY } from "@/lib/wp";
import { PHOTOS, RESTRICTED, WET } from "@/lib/constants";
import { today } from "@/lib/utils";
import type { WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

const CategoryPicker = ({ value, onChange, aiPick }: { value: string; onChange: (v: string) => void; aiPick?: string }) => {
  const t = useT();
  return (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
    {Object.entries(CATEGORY).map(([name, c]) => (
      <button type="button" key={name} onClick={() => onChange(name)}
        className={`relative flex items-center gap-2 rounded-xl border p-3 text-left text-sm font-semibold transition-[border-color,background-color] ${value === name ? "border-[#1B4332] bg-[#D8F3DC]" : "border-[#E2EBE1] bg-white hover:border-[#2D6A4F]"}`}>
        <c.icon className="h-4 w-4 shrink-0" style={{ color: c.color }} />{t(name)}
        {aiPick === name && <Sparkles className="absolute right-2 top-2 h-3 w-3 text-violet-600" aria-label="AI suggestion" />}
      </button>
    ))}
  </div>
  );
};

const WeightStepper = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
  <div className="flex flex-wrap items-center gap-2">
    <button type="button" onClick={() => onChange(Math.max(0, +(value - 1).toFixed(1)))} className="grid h-11 w-11 place-items-center rounded-xl border bg-white" aria-label="Decrease"><Minus className="h-4 w-4" /></button>
    <Input type="number" step="0.1" min="0" value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-11 w-28 text-center font-mono text-lg font-bold" />
    <button type="button" onClick={() => onChange(+(value + 1).toFixed(1))} className="grid h-11 w-11 place-items-center rounded-xl border bg-white" aria-label="Increase"><Plus className="h-4 w-4" /></button>
    {[5, 25, 100].map((n) => (
      <button type="button" key={n} onClick={() => onChange(+(value + n).toFixed(1))} className="rounded-full border border-dashed border-amber-300 bg-amber-50 px-3 py-2 font-mono text-xs font-semibold text-amber-900">+{n}</button>
    ))}
  </div>
);

const PhotoPicker = ({ photos, value, onChange }: { photos: [string, string][]; value: string; onChange: (url: string) => void }) => (
  <div className="flex gap-2 overflow-x-auto pb-1">
    {photos.map(([label, url]) => (
      <button type="button" key={label} onClick={() => onChange(url)} title={label}
        className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${value === url ? "border-[#1B4332]" : "border-transparent"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className="h-full w-full object-cover" />
        {value === url && <span className="absolute inset-0 grid place-items-center bg-[#1B4332]/50 text-white"><Check className="h-5 w-5" /></span>}
      </button>
    ))}
  </div>
);

type PriceMode = "free" | "open" | "range";

interface Form {
  price: PriceMode;
  price_min: string;
  price_max: string;
  date: string;
  category: string;
  est_weight: number;
  weight_unknown: boolean; // "I don't know the weight" — checked at pickup
  is_estimated: boolean;
  bag_count: string;
  notes: string;
  photo_url: string; // "" = stock photo for the category
  make_available: boolean;
}

// Wet waste and clothes are usually given free; sellable waste gets a price range.
// Price is never forced: default "Open to offers" (the giver can still pick Free or a range).
const defaultPrice = (): PriceMode => "open";
const isStock = (url: string) => Object.values(PHOTOS).includes(url);

const blank = (): Form => ({ price: "open", price_min: "", price_max: "", date: today(), category: WET, est_weight: 10, weight_unknown: false, is_estimated: true, bag_count: "", notes: "", photo_url: "", make_available: true });

/** Turn a saved entry back into form values (for editing). */
const fromItem = (i: WasteItem): Form => ({
  price: i.expected_min == null && i.expected_max == null ? "open" : i.expected_min === 0 && i.expected_max === 0 ? "free" : "range",
  price_min: i.expected_min != null && !(i.expected_min === 0 && i.expected_max === 0) ? String(i.expected_min) : "",
  price_max: i.expected_max != null && !(i.expected_min === 0 && i.expected_max === 0) ? String(i.expected_max) : "",
  date: i.date,
  category: i.category,
  est_weight: i.est_weight ?? 10,
  weight_unknown: i.est_weight == null,
  is_estimated: i.is_estimated,
  bag_count: i.bag_count == null ? "" : String(i.bag_count),
  notes: i.notes,
  photo_url: isStock(i.photo_url) ? "" : i.photo_url,
  make_available: i.status === "available",
});

/**
 * Add or edit a waste entry. Same fields, rules and AI scanner in both modes:
 * - create: POST /waste, then resets for the next entry
 * - edit:   PATCH /waste/:id (only while Logged/Available)
 */
export function WasteForm({ siteId, initial, onSaved }: { siteId: string; initial?: WasteItem; onSaved: (item: WasteItem) => void }) {
  const t = useT();
  const editing = !!initial;
  const [form, setForm] = useState<Form>(() => (initial ? fromItem(initial) : blank()));
  const [busy, setBusy] = useState(false);
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [hazardOverride, setHazardOverride] = useState(false);
  const [scanKey, setScanKey] = useState(0);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const applyScan = (s: ScanResult) => {
    setScan(s);
    setHazardOverride(false);
    setForm((f) => ({
      ...f,
      category: s.result.category,
      ...(f.price === "range" ? {} : { price: defaultPrice() }),
      est_weight: s.result.est_weight,
      is_estimated: true, // an AI guess from a photo is never a scale reading
      notes: f.notes.trim() && f.notes !== scan?.result.notes && f.notes !== initial?.notes ? f.notes : s.result.notes,
      photo_url: s.photo,
    }));
    if (!s.result.hazardous) toast.success(`AI filled in: ${s.result.category}`, { description: "Check the weight and details before saving." });
  };

  const clearScan = () => {
    setForm((f) => ({ ...f, photo_url: f.photo_url === scan?.photo ? (initial && !isStock(initial.photo_url) ? initial.photo_url : "") : f.photo_url }));
    setScan(null);
    setHazardOverride(false);
  };

  const renameScan = (item: string) => setScan((s) => (s ? { ...s, result: { ...s.result, item } } : s));

  const hazardBlocked = !!scan?.result.hazardous && !hazardOverride;
  const priceBad = form.price === "range" && form.price_min !== "" && form.price_max !== "" && Number(form.price_min) > Number(form.price_max);
  // AI tag: from a new scan if the giver kept its category; when editing without a new scan,
  // keep the old tag only if the category is unchanged.
  const aiTag = scan
    ? (scan.result.category === form.category ? { item: scan.result.item, confidence: scan.result.confidence } : null)
    : initial?.ai && initial.category === form.category ? initial.ai : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hazardBlocked) return toast.error("This looks like hazardous waste and can't be listed.");
    if (!form.weight_unknown && !(form.est_weight > 0)) return toast.error("Enter a weight above 0 — or tick “I don't know the weight”");
    // Without a weight the taker decides from the photo, so a real photo is required.
    if (form.weight_unknown && (!form.photo_url || isStock(form.photo_url)))
      return toast.error("Add a photo of the waste (Snap a photo above) — takers need to see it when the weight isn't known");
    const bags = form.bag_count.trim() === "" ? null : Number(form.bag_count);
    if (bags != null && !(Number.isInteger(bags) && bags > 0)) return toast.error("Bags/bins must be a whole number");
    if (priceBad) return toast.error("Expected price: “from” can't be more than “to”");
    if (form.price === "range" && form.price_min === "" && form.price_max === "") return toast.error("Enter an expected price, or choose “Open to offers”");
    setBusy(true);
    try {
      const expected =
        form.price === "free" ? [0, 0] : form.price === "open" ? [null, null] : [form.price_min === "" ? null : Number(form.price_min), form.price_max === "" ? null : Number(form.price_max)];
      const payload = { ...form, est_weight: form.weight_unknown ? null : form.est_weight, bag_count: bags, site_id: siteId, ai: aiTag, expected_min: expected[0], expected_max: expected[1] };
      const saved = editing ? await api.patch<WasteItem>(`/waste/${initial!.id}`, payload) : await api.post<WasteItem>("/waste", payload);
      toast.success(editing ? "Changes saved" : form.make_available ? "Logged and listed for takers" : "Logged (not yet listed)");
      if (!editing) {
        setForm({ ...blank(), date: form.date });
        setScan(null);
        setScanKey((k) => k + 1);
      }
      onSaved(saved);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const customPhoto = initial && !isStock(initial.photo_url) ? initial.photo_url : null;
  const photos: [string, string][] = [
    ...(scan ? ([["Your new photo", scan.photo]] as [string, string][]) : []),
    ...(customPhoto && customPhoto !== scan?.photo ? ([["Current photo", customPhoto]] as [string, string][]) : []),
    ...Object.entries(PHOTOS),
  ];

  return (
    <form onSubmit={submit} className="rise space-y-6 rounded-2xl border border-[#E2EBE1] bg-white p-5 sm:p-7">
      <AiScanner key={scanKey} onResult={applyScan} onClear={clearScan} onRename={renameScan}
        hazardOverride={hazardOverride} onOverrideHazard={() => setHazardOverride(true)}
        idleLabel={editing ? "Snap a new photo — AI re-sorts it" : undefined} />
      {editing && !scan && initial?.ai && (
        <p className="-mt-3 text-xs text-violet-800">Originally sorted by AI as “{initial.ai.item}” ({initial.ai.confidence}%). {initial.category !== form.category && "You changed the category, so the AI tag will be removed."}</p>
      )}
      <div className="grid gap-1.5 sm:max-w-xs">
        <Label htmlFor="log-date">{t("Date")}</Label>
        <Input id="log-date" type="date" max={today()} value={form.date} onChange={(e) => set("date", e.target.value)} className="h-11" />
      </div>
      <div className="grid gap-2">
        <Label>{t("Category")}</Label>
        <CategoryPicker value={form.category} aiPick={scan?.result.category}
          onChange={(v) => setForm((f) => ({
            ...f, category: v,
            // Keep a price the user typed; otherwise suggest the usual one for this type.
            ...(f.price === "range" ? {} : { price: defaultPrice() }),
            // Keep a real photo; swap a stock photo for the new category's.
            photo_url: f.photo_url && !isStock(f.photo_url) ? f.photo_url : "",
          }))} />
        <p className="text-xs text-[#526D60]">Usually taken by: {CATEGORY[form.category].seekers}</p>
        {form.category === WET && form.date < today() && (
          <p className="text-xs font-semibold text-amber-800">{t("This wet waste is from an earlier day. Wet waste should be collected the same day it's logged.")}</p>
        )}
        {RESTRICTED.includes(form.category) && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            <p className="font-bold">{t("Only authorised e-waste recyclers will see this.")}</p>
            <p className="mt-0.5">{t("Do not open, break or burn phones, radios or batteries. Erase personal data before giving away a phone. Tape battery terminals.")}</p>
          </div>
        )}
      </div>
      <div className="grid gap-3">
        <label className="flex items-center justify-between gap-4 rounded-xl border border-[#E2EBE1] p-3">
          <span>
            <span className="block text-sm font-bold">I don&apos;t know the weight</span>
            <span className="text-xs text-[#526D60]">The taker checks it at pickup. A photo is then required.</span>
          </span>
          <Switch checked={form.weight_unknown} onCheckedChange={(v) => set("weight_unknown", v)} aria-label="I don't know the weight" />
        </label>
        {form.weight_unknown ? (
          <p className={`rounded-lg px-3 py-2 text-xs ${form.photo_url && !isStock(form.photo_url) ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
            {form.photo_url && !isStock(form.photo_url)
              ? "Photo added — takers will see it and the weight will show as “to be checked at pickup”."
              : "Add a photo with “Snap a photo” at the top — it's required when the weight isn't known."}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>{form.is_estimated ? "Estimated weight (kg)" : "Weight on scale (kg)"}</Label>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#526D60]">
                {t("Weighed on a scale")}
                <Switch checked={!form.is_estimated} onCheckedChange={(v) => set("is_estimated", !v)} />
              </label>
            </div>
            <WeightStepper value={form.est_weight} onChange={(v) => set("est_weight", v)} />
          </>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Label htmlFor="bag-count" className="text-xs text-[#526D60]">{t("Bags / bins")}</Label>
          <Input id="bag-count" type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 3" value={form.bag_count}
            onChange={(e) => set("bag_count", e.target.value)} className="h-9 w-24 font-mono" />
          {form.is_estimated && !form.weight_unknown && <span className="text-xs text-amber-800">{t("No scale? Count bags or bins. The weight will show as estimated.")}</span>}
        </div>
      </div>
      <div className="grid gap-2">
        <Label>{t("Expected price")}</Label>
        <div className="flex flex-wrap gap-2">
          {([["free", "Free"], ["open", "Open to offers"], ["range", "Expect ₹ …"]] as [PriceMode, string][]).map(([m, label]) => (
            <button type="button" key={m} onClick={() => set("price", m)} aria-pressed={form.price === m}
              className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${form.price === m ? "border-[#1B4332] bg-[#1B4332] text-emerald-50" : "border-[#E2EBE1] bg-white text-slate-700 hover:border-[#2D6A4F]"}`}>
              {t(label)}
            </button>
          ))}
        </div>
        {form.price === "range" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">₹</span>
            <Input type="number" min="0" inputMode="numeric" placeholder={t("from")} value={form.price_min} onChange={(e) => set("price_min", e.target.value)} className={`h-10 w-28 font-mono ${priceBad ? "border-red-400" : ""}`} aria-label="Expected price from" />
            <span className="text-xs text-slate-400">{t("to")}</span>
            <Input type="number" min="0" inputMode="numeric" placeholder={t("to")} value={form.price_max} onChange={(e) => set("price_max", e.target.value)} className={`h-10 w-28 font-mono ${priceBad ? "border-red-400" : ""}`} aria-label="Expected price to" />
            {priceBad && <span className="text-xs font-semibold text-red-700">{t("“From” can't be more than “to”")}</span>}
          </div>
        )}
        <p className="text-xs text-[#526D60]">{t("Takers see this and make an offer. The final amount is recorded at pickup.")}</p>
      </div>
      <div className="grid gap-2">
        <Label>{t("Photo context")}</Label>
        <PhotoPicker photos={photos} value={form.photo_url || PHOTOS[form.category]} onChange={(v) => set("photo_url", v)} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="log-notes">{t("Notes")}</Label>
        <Textarea id="log-notes" rows={3} placeholder={t("Condition, where it's stored, how it's packed…")} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </div>
      <label className="flex items-center justify-between gap-4 rounded-xl bg-[#F1F5F0] p-4">
        <span>
          <span className="block text-sm font-bold">{t("Make available to takers")}</span>
          <span className="text-xs text-[#526D60]">{form.make_available ? "Takers can see and book it right away." : "Saved as Logged — takers won't see it yet."}</span>
        </span>
        <Switch checked={form.make_available} onCheckedChange={(v) => set("make_available", v)} />
      </label>
      <Button type="submit" disabled={busy || hazardBlocked} className="h-12 w-full rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">
        {busy ? "Saving…" : hazardBlocked ? "Hazardous — can't be listed" : editing ? "Save changes" : "Save entry"}
      </Button>
    </form>
  );
}
