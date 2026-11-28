"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Building2, Leaf, Truck } from "lucide-react";
import { GiverForm, TakerForm } from "@/components/ProfileForm";
import { usePersona } from "@/components/PersonaContext";
import type { Role } from "@/lib/types";
import { useT } from "@/lib/i18n";

function JoinInner() {
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const { reloadMeta, setPersona, authMode, account, refreshAccount } = usePersona();
  const role: Role = params.get("role") === "taker" ? "taker" : "giver";

  const done = async (id: string, r: Role, org: string) => {
    await reloadMeta();
    // Supabase mode: the server linked this login to the new organisation.
    if (authMode) await refreshAccount();
    else setPersona({ id, role: r });
    toast.success(`Welcome, ${org}!`, { description: r === "giver" ? "Log your first waste entry." : "Here's what's available for you." });
    router.push(r === "giver" ? "/giver/log" : "/taker/market");
  };

  const tab = (r: Role, label: string, Icon: typeof Building2) => (
    <Link href={`/join?role=${r}`} replace aria-current={role === r ? "page" : undefined}
      className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors ${role === r ? "bg-[#1B4332] text-emerald-50" : "text-slate-600 hover:bg-emerald-50"}`}>
      <Icon className="h-4 w-4" />{t(label)}
    </Link>
  );

  return (
    <div className="grain min-h-screen">
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#1B4332] text-emerald-50"><Leaf className="h-4 w-4" /></span>
            <span className="font-display text-2xl font-extrabold tracking-tight">WasteProof</span>
          </Link>
          <Link href="/" className="flex items-center gap-1 text-sm font-semibold text-[#526D60] hover:text-[#1B4332]"><ArrowLeft className="h-4 w-4" />{t("Back")}</Link>
        </div>

        <h1 className="rise mt-8 font-display text-4xl font-black tracking-tight text-emerald-950">{t("Join WasteProof")}</h1>
        <p className="mt-2 text-[#526D60]">{t("Takes a minute. No password in this prototype — you'll be able to pick your name from the home page next time.")}</p>

        <div className="mt-6 flex gap-1 rounded-full border border-[#E2EBE1] bg-white p-1">
          {tab("giver", "I give waste", Building2)}
          {tab("taker", "I take waste", Truck)}
        </div>

        <div className="rise mt-6 rounded-2xl border border-[#E2EBE1] bg-white p-5 sm:p-7">
          {authMode && account.checked && !account.signedIn ? (
            <p className="text-sm">{t("Please sign in or create an account first.")} <Link href="/" className="font-bold text-[#1B4332] underline">{t("Sign in")}</Link></p>
          ) : authMode && account.choice ? (
            <p className="text-sm">{t("This login already has a profile.")} <Link href={account.choice.role === "giver" ? "/giver/log" : "/taker/market"} className="font-bold text-[#1B4332] underline">{t("Open the app")}</Link></p>
          ) : role === "giver" ? (
            <GiverForm key="giver" submitLabel={t("Create site & start logging")} onSaved={(g) => done(g.id, "giver", g.org)} />
          ) : (
            <TakerForm key="taker" submitLabel={t("Create profile & see available waste")} onSaved={(tk) => done(tk.id, "taker", tk.org)} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="grain min-h-screen" />}>
      <JoinInner />
    </Suspense>
  );
}
