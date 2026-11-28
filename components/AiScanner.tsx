"use client";

import { useRef, useState } from "react";
import { Camera, Check, ImagePlus, Loader2, MessageSquareText, Pencil, RefreshCw, ShieldX, Sparkles, X } from "lucide-react";
import { CategoryBadge } from "@/components/bits";
import { kg } from "@/lib/utils";
import { accessToken } from "@/lib/supabase-browser";
import type { Classification } from "@/lib/types";
import { useT } from "@/lib/i18n";

/** Downscale an image file to a JPEG data URL (keeps uploads small and EXIF-free). */
async function resize(file: File, max: number, quality: number): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", quality);
}

export interface ScanResult {
  result: Classification;
  photo: string; // small data URL to store with the listing
}

type State =
  | { kind: "idle" }
  | { kind: "scanning"; preview: string; hint?: string }
  | { kind: "done"; preview: string; result: Classification; hint?: string }
  | { kind: "error"; preview: string; message: string };

export function AiScanner({ onResult, onClear, onRename, hazardOverride, onOverrideHazard, idleLabel }: {
  onResult: (r: ScanResult) => void; // a new/corrected classification → fill the form
  onClear: () => void;
  onRename: (item: string) => void; // giver edited the AI's item name only
  hazardOverride: boolean;
  onOverrideHazard: () => void;
  idleLabel?: string;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const aiImage = useRef<string | null>(null); // kept so the same photo can be re-checked
  const [state, setState] = useState<State>({ kind: "idle" });
  const [hasImage, setHasImage] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [hint, setHint] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const classify = async (photo: string, withHint?: string) => {
    if (!aiImage.current) return;
    setState({ kind: "scanning", preview: photo, hint: withHint });
    try {
      const token = await accessToken();
      const res = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ imageBase64: aiImage.current.split(",")[1], mimeType: "image/jpeg", hint: withHint || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.result) throw new Error(data.detail || "Couldn't classify this photo.");
      setState({ kind: "done", preview: photo, result: data.result, hint: withHint });
      setHintOpen(false);
      onResult({ result: data.result, photo });
    } catch (e) {
      setState({ kind: "error", preview: photo, message: (e as Error).message });
    }
  };

  const pick = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setState({ kind: "error", preview: "", message: "That file isn't an image." });
    let photo: string;
    try {
      const [ai, small] = await Promise.all([resize(file, 1024, 0.82), resize(file, 640, 0.72)]);
      aiImage.current = ai;
      setHasImage(true);
      photo = small;
    } catch {
      return setState({ kind: "error", preview: "", message: "Couldn't read that image. Try a JPG or PNG." });
    }
    setHint("");
    setHintOpen(false);
    setEditingName(false);
    classify(photo);
  };

  const reset = () => {
    setState({ kind: "idle" });
    aiImage.current = null;
    setHasImage(false);
    setHint("");
    setHintOpen(false);
    setEditingName(false);
    if (input.current) input.current.value = "";
    onClear();
  };

  const saveName = () => {
    if (state.kind !== "done") return;
    const name = nameDraft.replace(/\s+/g, " ").trim().slice(0, 120);
    setEditingName(false);
    if (!name || name === state.result.item) return;
    setState({ ...state, result: { ...state.result, item: name } });
    onRename(name);
  };

  const file = (
    <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
  );

  if (state.kind === "idle")
    return (
      <>
        {file}
        <button type="button" onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}
          className="group flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-violet-200 bg-gradient-to-br from-violet-50 to-emerald-50 p-4 text-left transition-colors hover:border-violet-400">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-violet-700 shadow-sm transition-transform group-hover:scale-105">
            <Camera className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-sm font-bold text-emerald-950"><Sparkles className="h-3.5 w-3.5 text-violet-600" />{idleLabel ?? "Snap a photo — AI sorts it for you"}</span>
            <span className="mt-0.5 block text-xs text-[#526D60]">{t("Fills in category, estimated weight and notes. You can still change anything.")}</span>
          </span>
        </button>
      </>
    );

  const r = state.kind === "done" ? state.result : null;
  const blocked = !!r?.hazardous && !hazardOverride;
  const canRetry = (state.kind === "done" || state.kind === "error") && hasImage;

  return (
    <div className={`overflow-hidden rounded-2xl border ${blocked ? "border-red-300" : "border-violet-200"} bg-white`}>
      {file}
      <div className="flex gap-4 p-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F1F5F0]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {state.preview && <img src={state.preview} alt="Your photo" className="h-full w-full object-cover" />}
          {state.kind === "scanning" && <span className="scan-line absolute inset-x-0 h-0.5 bg-violet-500 shadow-[0_0_12px_2px_rgba(139,92,246,0.7)]" />}
        </div>
        <div className="min-w-0 flex-1 text-sm">
          {state.kind === "scanning" && (
            <p className="flex items-center gap-2 pt-2 font-semibold text-violet-800">
              <Loader2 className="h-4 w-4 animate-spin" />{state.hint ? "Re-checking with your description…" : "Looking at your photo…"}
            </p>
          )}
          {state.kind === "error" && (
            <>
              <p className="font-semibold text-red-700">{state.message}</p>
              <p className="mt-1 text-xs text-[#526D60]">{t("Try again, or fill in the form by hand.")}</p>
            </>
          )}
          {r && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={r.category} />
                <span className="font-mono text-xs text-[#526D60]">~{kg(r.est_weight)}</span>
              </div>
              {editingName ? (
                <div className="mt-1.5 flex items-center gap-1.5">
                  <input autoFocus value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} maxLength={120}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveName(); } if (e.key === "Escape") setEditingName(false); }}
                    className="h-8 min-w-0 flex-1 rounded-md border border-violet-300 px-2 text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-violet-500" aria-label="What is it?" />
                  <button type="button" onClick={saveName} className="rounded-md bg-violet-600 p-1.5 text-white" aria-label="Save name"><Check className="h-3.5 w-3.5" /></button>
                </div>
              ) : (
                <button type="button" onClick={() => { setNameDraft(r.item); setEditingName(true); }} title={t("Edit what the AI called it")}
                  className="group mt-1.5 flex items-center gap-1.5 text-left font-semibold leading-snug hover:text-violet-800">
                  {r.item}<Pencil className="h-3 w-3 shrink-0 text-slate-400 group-hover:text-violet-700" />
                </button>
              )}
              <div className="mt-1.5 flex items-center gap-2">
                <span className="h-1.5 w-24 overflow-hidden rounded-full bg-[#F1F5F0]">
                  <span className="block h-full rounded-full" style={{ width: `${r.confidence}%`, background: r.confidence >= 70 ? "#1B4332" : r.confidence >= 45 ? "#D97706" : "#DC2626" }} />
                </span>
                <span className="font-mono text-[11px] text-[#526D60]">{r.confidence}% sure</span>
              </div>
              {state.kind === "done" && state.hint && <p className="mt-1 text-[11px] text-violet-800">Re-checked with your note: “{state.hint}”</p>}
              {r.confidence < 50 && !r.hazardous && <p className="mt-1 text-xs font-semibold text-amber-700">{t("Not very sure — please double-check, or tell the AI what it is.")}</p>}
            </>
          )}
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <button type="button" onClick={reset} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100" title={t("Remove photo")} aria-label={t("Remove photo")}><X className="h-4 w-4" /></button>
          {state.kind !== "scanning" && (
            <button type="button" onClick={() => input.current?.click()} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100" title={t("Use a different photo")} aria-label={t("Use a different photo")}><ImagePlus className="h-4 w-4" /></button>
          )}
        </div>
      </div>

      {/* Edit / re-run the AI's answer on the same photo */}
      {canRetry && (
        <div className="space-y-2 border-t border-violet-100 px-4 py-2.5">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => classify(state.preview, state.kind === "done" ? state.hint : undefined)}
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold text-violet-800 hover:border-violet-400">
              <RefreshCw className="h-3.5 w-3.5" />{state.kind === "error" ? "Try again" : "Re-run AI"}
            </button>
            <button type="button" onClick={() => setHintOpen((v) => !v)} aria-expanded={hintOpen}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${hintOpen ? "border-violet-600 bg-violet-600 text-white" : "border-violet-200 bg-white text-violet-800 hover:border-violet-400"}`}>
              <MessageSquareText className="h-3.5 w-3.5" />{t("Not right? Tell the AI what it is")}
            </button>
          </div>
          {hintOpen && (
            <div className="flex flex-wrap items-center gap-2">
              <input value={hint} onChange={(e) => setHint(e.target.value)} maxLength={200} autoFocus
                onKeyDown={(e) => { if (e.key === "Enter" && hint.trim()) { e.preventDefault(); classify(state.preview, hint.trim()); } }}
                placeholder="e.g. These are plastic bottles, not glass · about 3 full sacks"
                className="h-9 min-w-0 flex-1 rounded-full border border-violet-300 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500" aria-label="Describe the waste for the AI" />
              <button type="button" disabled={!hint.trim()} onClick={() => classify(state.preview, hint.trim())}
                className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">
                <Sparkles className="h-3.5 w-3.5" />{t("Re-check")}
              </button>
            </div>
          )}
        </div>
      )}

      {r?.hazardous && (
        <div className={`border-t px-4 py-3 text-sm ${blocked ? "border-red-200 bg-red-50 text-red-900" : "border-slate-200 bg-slate-50 text-slate-600"}`}>
          <p className="flex items-center gap-2 font-bold"><ShieldX className="h-4 w-4" />{blocked ? "Looks hazardous — don't list this" : "Hazard warning dismissed"}</p>
          {blocked && (
            <>
              <p className="mt-1 text-xs">{r.hazard_reason || "This may be medical, chemical or sharp waste."} Hand it to an authorised biomedical / hazardous-waste handler instead.</p>
              <button type="button" onClick={onOverrideHazard} className="mt-2 text-xs font-semibold underline underline-offset-2">{t("The AI got this wrong — let me log it")}</button>
            </>
          )}
        </div>
      )}
      {r && !r.hazardous && r.tips.length > 0 && (
        <ul className="space-y-1 border-t border-violet-100 bg-violet-50/50 px-4 py-3 text-xs text-violet-950">
          {r.tips.map((t) => <li key={t} className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-500" />{t}</li>)}
        </ul>
      )}
    </div>
  );
}
