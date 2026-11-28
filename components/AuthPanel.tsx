"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Building2, KeyRound, LogOut, Mail, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { usePersona } from "@/components/PersonaContext";
import { supabase } from "@/lib/supabase-browser";
import { useT } from "@/lib/i18n";

/** Real login (Supabase mode): email + password. New users then create their site or taker profile. */
export function AuthPanel() {
  const { account, refreshAccount } = usePersona();
  const router = useRouter();
  const t = useT();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in and linked → go straight to the app.
  useEffect(() => {
    if (account.choice) router.replace(account.choice.role === "giver" ? "/giver/log" : "/taker/market");
  }, [account.choice, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (password.length < 8) return toast.error(t("Password must be at least 8 characters"));
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          toast.success(t("Check your email to confirm your account, then sign in."));
          setMode("in");
          return;
        }
      }
      await refreshAccount();
    } catch (err) {
      toast.error((err as Error).message || "Sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  if (!account.checked) return <div className="h-80 animate-pulse rounded-2xl bg-[#F1F5F0]" />;

  if (account.signedIn && !account.choice)
    return (
      <div className="rise space-y-4 rounded-2xl border border-[#E2EBE1] bg-[#F8FAF7]/90 p-5">
        <p className="text-sm text-[#526D60]">{t("Signed in as")} <b className="text-[#0F1F17]">{account.email}</b></p>
        <h2 className="font-display text-xl font-extrabold">{t("One more step: who are you?")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <Link href="/join?role=giver" className="flex items-center gap-2 rounded-xl border border-[#E2EBE1] bg-white p-4 font-bold hover:border-[#2D6A4F]"><Building2 className="h-5 w-5 text-[#1B4332]" />{t("I give waste")}</Link>
          <Link href="/join?role=taker" className="flex items-center gap-2 rounded-xl border border-[#E2EBE1] bg-white p-4 font-bold hover:border-[#2D6A4F]"><Truck className="h-5 w-5 text-[#1B4332]" />{t("I take waste")}</Link>
        </div>
        <button onClick={() => supabase?.auth.signOut()} className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-700"><LogOut className="h-3.5 w-3.5" />{t("Sign out")}</button>
      </div>
    );

  return (
    <>
    <form onSubmit={submit} className="rise space-y-4 rounded-2xl border border-[#E2EBE1] bg-[#F8FAF7]/90 p-5">
      <div className="flex gap-1 rounded-full border border-[#E2EBE1] bg-white p-1 text-sm font-bold">
        {(["in", "up"] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
            className={`flex-1 rounded-full px-4 py-2 ${mode === m ? "bg-[#1B4332] text-emerald-50" : "text-slate-600"}`}>
            {m === "in" ? t("Sign in") : t("Create account")}
          </button>
        ))}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="email">{t("Email")}</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 pl-9" />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="password">{t("Password")}</Label>
        <div className="relative">
          <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input id="password" type="password" required minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 pl-9" />
        </div>
      </div>
      <Button type="submit" disabled={busy} className="h-12 w-full rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">
        {busy ? "…" : mode === "in" ? t("Sign in") : t("Create account")}
      </Button>
      <p className="text-xs text-[#849B8F]">{t("Each login belongs to one site or one taker.")}</p>
    </form>
    <DemoAccounts onSignIn={async (email) => {
      if (!supabase) return;
      setBusy(true);
      try {
        const { error } = await supabase.auth.signInWithPassword({ email, password: DEMO_PASSWORD });
        if (error) throw new Error(`${error.message} — run "npm run supabase:setup" to create the demo logins.`);
        await refreshAccount();
      } catch (err) {
        toast.error((err as Error).message);
      } finally {
        setBusy(false);
      }
    }} busy={busy} />
    </>
  );
}

// Demo logins created by scripts/supabase-setup.mjs (public on purpose: judges need a demo login).
const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD || "WasteProof@2026";
export const demoEmail = (orgId: string) => `${orgId.replace(/^(site|tk)-/, "")}@example.com`;

/** The sample organisations, one click to sign in as each (like the demo picker). */
function DemoAccounts({ onSignIn, busy }: { onSignIn: (email: string) => void; busy: boolean }) {
  const { meta } = usePersona();
  if (!meta) return null;
  const groups = [
    { title: "I give waste", icon: Building2, people: meta.givers.filter((g) => g.demo) },
    { title: "I take waste", icon: Truck, people: meta.takers.filter((t) => t.demo) },
  ];
  return (
    <div className="rise space-y-3 rounded-2xl border border-[#E2EBE1] bg-[#F8FAF7]/90 p-5">
      <div>
        <h2 className="font-display text-lg font-extrabold">Demo accounts</h2>
        <p className="text-xs text-[#526D60]">Sample organisations for trying the app — one click signs you in. Password for all: <span className="font-mono">{DEMO_PASSWORD}</span></p>
      </div>
      {groups.map(({ title, icon: Icon, people }) => people.length > 0 && (
        <div key={title} className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#526D60]"><Icon className="h-3.5 w-3.5" />{title}</p>
          {people.map((p) => (
            <button key={p.id} type="button" disabled={busy} onClick={() => onSignIn(demoEmail(p.id))}
              className="flex w-full items-center gap-3 rounded-xl border border-[#E2EBE1] bg-white p-2.5 text-left transition-colors hover:border-[#2D6A4F] disabled:opacity-50">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{p.org}</span>
                <span className="block truncate font-mono text-[11px] text-[#526D60]">{demoEmail(p.id)}</span>
              </span>
              <span className="shrink-0 text-xs font-semibold text-[#1B4332]">Sign in as →</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
