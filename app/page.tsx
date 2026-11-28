"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Leaf, Building2, Truck, Sparkles, Plus, Search, type LucideIcon } from "lucide-react";
import { usePersona } from "@/components/PersonaContext";
import { AuthPanel } from "@/components/AuthPanel";
import { HERO } from "@/lib/constants";
import type { Giver, Role, Taker } from "@/lib/types";
import { useT } from "@/lib/i18n";

type Person = Giver | Taker;

const PersonaButton = ({ p, onPick }: { p: Person; onPick: () => void }) => {
  const t = useT();
  return (
  <button onClick={onPick}
    className="group flex w-full items-center gap-3 rounded-xl border border-[#E2EBE1] bg-white p-3 text-left transition-[transform,border-color,box-shadow] hover:-translate-y-0.5 hover:border-[#2D6A4F] hover:shadow-md">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F1F5F0] font-display text-sm font-bold text-[#1B4332]">
      {p.name.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase()}
    </span>
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-1.5">
        <span className="truncate text-sm font-bold">{p.org}</span>
        {p.demo ? (
          <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-slate-500">{t("Sample")}</span>
        ) : (
          <span className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-emerald-800">{t("New")}</span>
        )}
      </span>
      <span className="block truncate text-xs text-[#526D60]">{p.name}{p.title ? ` · ${p.title}` : ""} · {p.type}</span>
    </span>
    <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#1B4332]" />
  </button>
  );
};

const RoleColumn = ({ icon: Icon, title, text, people, role, onPick, delay }: {
  icon: LucideIcon; title: string; text: string; people: Person[]; role: Role; onPick: (id: string, role: Role) => void; delay: string;
}) => {
  const t = useT();
  const [q, setQ] = useState("");
  const shown = people.filter((p) => `${p.org} ${p.name} ${p.type}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="rise rounded-2xl border border-[#E2EBE1] bg-[#F8FAF7]/90 p-5 backdrop-blur" style={{ animationDelay: delay }}>
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-[#1B4332]" />
        <h2 className="font-display text-xl font-extrabold">{title}</h2>
      </div>
      <p className="mt-1 text-sm text-[#526D60]">{text}</p>
      {people.length > 5 && (
        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Find your name or organisation")}
            className="h-10 w-full rounded-full border border-[#E2EBE1] bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#2D6A4F]" />
        </div>
      )}
      <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
        {shown.map((p) => <PersonaButton key={p.id} p={p} onPick={() => onPick(p.id, role)} />)}
        {shown.length === 0 && <p className="py-3 text-center text-sm text-[#526D60]">{t("No match. Join below.")}</p>}
      </div>
      <Link href={`/join?role=${role}`}
        className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#2D6A4F]/40 p-3 text-sm font-bold text-[#1B4332] transition-colors hover:border-[#2D6A4F] hover:bg-white">
        <Plus className="h-4 w-4" />{role === "giver" ? "Add your site" : "Join as a taker"}
      </Link>
    </div>
  );
};

export default function RoleEntry() {
  const t = useT();
  const { meta, setPersona, authMode } = usePersona();
  const router = useRouter();
  const pick = (id: string, role: Role) => {
    setPersona({ id, role });
    router.push(role === "giver" ? "/giver/log" : "/taker/market");
  };

  return (
    <div className="grain min-h-screen">
      <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-14">
        <section className="lg:col-span-6">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#1B4332] text-emerald-50"><Leaf className="h-4 w-4" /></span>
            <span className="font-display text-2xl font-extrabold tracking-tight">WasteProof</span>
          </div>
          <h1 className="rise mt-10 font-display text-4xl font-black leading-[1.02] tracking-tight text-emerald-950 sm:text-5xl lg:text-6xl">
            {t("Every kilo logged.")}<br />{t("Every pickup")} <span className="text-[#2D6A4F] underline decoration-[#D8F3DC] decoration-8 underline-offset-4">{t("proven.")}</span>
          </h1>
          <p className="rise mt-6 max-w-lg text-base text-[#526D60]" style={{ animationDelay: "80ms" }}>
            {t("Hostels, hotels and communities record their separated waste. Recyclers, composters and NGOs claim it. Both sides see who took what, when, and how much it really weighed.")}
          </p>
          <p className="rise mt-4 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-900" style={{ animationDelay: "110ms" }}>
            <Sparkles className="h-3.5 w-3.5" />{t("Snap a photo and AI suggests the waste type")}
          </p>
          <div className="rise relative mt-8 hidden overflow-hidden rounded-2xl lg:block" style={{ animationDelay: "140ms" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={HERO} alt="Sorting facility" className="h-72 w-full object-cover" />
            <div className="absolute bottom-3 left-3 flex gap-2 font-mono text-[11px] font-semibold">
              {["Logged", "Available", "Booked", "Collected"].map((s) => <span key={s} className="rounded-full bg-white/90 px-3 py-1 text-[#1B4332] backdrop-blur">{s}</span>)}
            </div>
          </div>
        </section>
        <section className="space-y-5 lg:col-span-6 lg:pt-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800/80">{t("Choose how you're using WasteProof")}</p>
          {authMode ? <AuthPanel /> : !meta ? <div className="h-96 animate-pulse rounded-2xl bg-[#F1F5F0]" /> : (
            <>
              <RoleColumn icon={Building2} title={t("I give waste")} role="giver" delay="60ms" onPick={pick} people={meta.givers}
                text={t("Societies, hostels, hotels and complexes recording separated waste and tracking its collection.")} />
              <RoleColumn icon={Truck} title={t("I take waste")} role="taker" delay="140ms" onPick={pick} people={meta.takers}
                text={t("Scrap dealers, recyclers, compost users and reuse NGOs claiming available material.")} />
            </>
          )}
          {!authMode && <p className="text-xs text-[#849B8F]">{t("Prototype: “Sample” entries are made-up demo organisations. No password needed.")}</p>}
        </section>
      </div>
    </div>
  );
}
