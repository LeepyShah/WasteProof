"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Building2, KeyRound, LogOut, Mail, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { GiverForm, TakerForm } from "@/components/ProfileForm";
import { usePersona } from "@/components/PersonaContext";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase-browser";
import type { Giver, Role, Taker } from "@/lib/types";
import { useT } from "@/lib/i18n";

type Mode = "in" | "up";

/** Turn Supabase auth errors into something a user can act on. */
function friendly(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "Wrong email or password. New here? Use “Create account”.";
  if (m.includes("email not confirmed")) return "This email isn't confirmed yet — open the link we sent you (check spam), or resend it below.";
  if (m.includes("rate limit")) return "Too many attempts. Please wait a few minutes and try again.";
  if (m.includes("failed to fetch")) return "Can't reach the login server. Check your internet connection and try again.";
  return msg || "Something went wrong. Please try again.";
}

/** Real login (Supabase mode). Sign in, or create an account together with your site/taker profile. */
export function AuthPanel() {
  const { account, refreshAccount } = usePersona();
  const router = useRouter();
  const t = useT();
  const [mode, setMode] = useState<Mode>("in");
  const [busy, setBusy] = useState(false);

  // Already signed in and linked → go straight to the app.
  useEffect(() => {
    if (account.choice) router.replace(account.choice.role === "giver" ? "/giver/log" : "/taker/market");
  }, [account.choice, router]);

  if (!account.checked) return <div className="h-80 animate-pulse rounded-2xl bg-[#F1F5F0]" />;

  // Older logins made before one-step sign-up may still have no profile.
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

  const signInAs = async (email: string, password: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await refreshAccount();
  };

  return (
    <>
      <div className="rise space-y-5 rounded-2xl border border-[#E2EBE1] bg-[#F8FAF7]/90 p-5">
        <div className="flex gap-1 rounded-full border border-[#E2EBE1] bg-white p-1 text-sm font-bold" role="tablist">
          {(["in", "up"] as const).map((m) => (
            <button key={m} type="button" role="tab" onClick={() => setMode(m)} aria-selected={mode === m}
              className={`flex-1 rounded-full px-4 py-2 transition-colors ${mode === m ? "bg-[#1B4332] text-emerald-50" : "text-slate-600 hover:text-[#1B4332]"}`}>
              {m === "in" ? t("Sign in") : t("Create account")}
            </button>
          ))}
        </div>
        {mode === "in"
          ? <SignInForm busy={busy} setBusy={setBusy} signInAs={signInAs} onSwitch={() => setMode("up")} />
          : <SignUpForm signInAs={signInAs} onSwitch={() => setMode("in")} />}
      </div>
      <DemoAccounts busy={busy} onSignIn={async (email) => {
        setBusy(true);
        try {
          await signInAs(email, DEMO_PASSWORD);
        } catch (err) {
          toast.error(`${(err as Error).message} — run "npm run supabase:setup" to create the demo logins.`);
        } finally {
          setBusy(false);
        }
      }} />
    </>
  );
}

/* ── Sign in ─────────────────────────────────────────────────── */

function SignInForm({ busy, setBusy, signInAs, onSwitch }: {
  busy: boolean; setBusy: (b: boolean) => void; signInAs: (e: string, p: string) => Promise<void>; onSwitch: () => void;
}) {
  const t = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUnconfirmed(false);
    setBusy(true);
    try {
      await signInAs(email.trim().toLowerCase(), password);
    } catch (err) {
      const msg = (err as Error).message ?? "";
      setUnconfirmed(msg.toLowerCase().includes("email not confirmed"));
      setError(friendly(msg));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.resend({ type: "signup", email: email.trim().toLowerCase(), options: { emailRedirectTo: window.location.origin } });
    if (error) toast.error(friendly(error.message));
    else toast.success("Confirmation email sent again");
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-extrabold">Welcome back</h2>
        <p className="text-sm text-[#526D60]">Sign in with the email and password you registered with.</p>
      </div>
      <EmailField value={email} onChange={setEmail} />
      <PasswordField id="password" label={t("Password")} value={password} onChange={setPassword} autoComplete="current-password" />
      {error && (
        <div role="alert" className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <p>{error}</p>
          {unconfirmed && <button type="button" onClick={resend} className="text-xs font-bold underline">Resend confirmation email</button>}
        </div>
      )}
      <Button type="submit" disabled={busy || !email || !password} className="h-12 w-full rounded-full bg-[#1B4332] text-base hover:bg-[#2D6A4F]">
        {busy ? "Please wait…" : t("Sign in")}
      </Button>
      <p className="text-center text-xs text-[#526D60]">
        New to WasteProof? <button type="button" onClick={onSwitch} className="font-bold text-[#1B4332] underline">Create an account</button>
      </p>
    </form>
  );
}

/* ── Create account: login + giver/taker details in one form ─── */

function SignUpForm({ signInAs, onSwitch }: { signInAs: (e: string, p: string) => Promise<void>; onSwitch: () => void }) {
  const t = useT();
  const { reloadMeta } = usePersona();
  const [role, setRole] = useState<Role>("giver");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  // Sent by the profile form: create login + organisation on the server, then sign in.
  const save = async <T,>(profile: Record<string, unknown>): Promise<T> => {
    const addr = email.trim().toLowerCase();
    if (password.length < 8) throw new Error("Password must be at least 8 characters.");
    if (password !== confirm) throw new Error("The two passwords don't match.");
    const res = await api.post<{ org_id: string; org: string }>("/signup", { email: addr, password, role, profile });
    try {
      await signInAs(addr, password);
    } catch (err) {
      throw new Error(`Account created, but signing in failed: ${friendly((err as Error).message)} Please use “Sign in”.`);
    }
    return { id: res.org_id, org: res.org } as T;
  };

  const done = async (org: string) => {
    await reloadMeta();
    toast.success(`Welcome, ${org}!`, { description: role === "giver" ? "Log your first waste entry." : "Here's what's available for you." });
    // AuthPanel redirects as soon as the account is linked.
  };

  const accountFields = (
    <div className="space-y-4 rounded-xl border border-[#E2EBE1] bg-white p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">Your login</p>
      <EmailField value={email} onChange={setEmail} />
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField id="new-password" label={t("Password")} value={password} onChange={setPassword} autoComplete="new-password" placeholder="At least 8 characters" />
        <PasswordField id="confirm" label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      </div>
      {confirm && password !== confirm && <p className="text-xs font-semibold text-red-700">The two passwords don&apos;t match.</p>}
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-extrabold">Create your account</h2>
        <p className="text-sm text-[#526D60]">Tell us who you are, then fill in your login and details. You&apos;ll go straight into the app.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Are you a giver or a taker?">
        {([["giver", "I give waste", "Society, hostel, hotel, office", Building2], ["taker", "I take waste", "Scrap dealer, recycler, composter, NGO", Truck]] as const).map(([r, title, sub, Icon]) => (
          <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)}
            className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${role === r ? "border-[#1B4332] bg-[#D8F3DC]" : "border-[#E2EBE1] bg-white hover:border-[#2D6A4F]"}`}>
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#1B4332]" />
            <span><span className="block text-sm font-bold">{t(title)}</span><span className="block text-xs text-[#526D60]">{sub}</span></span>
          </button>
        ))}
      </div>
      {role === "giver"
        ? <GiverForm key="giver" top={accountFields} save={save<Giver>} submitLabel="Create account & start logging" onSaved={(g) => done(g.org)} />
        : <TakerForm key="taker" top={accountFields} save={save<Taker>} submitLabel="Create account & see available waste" onSaved={(tk) => done(tk.org)} />}
      <p className="text-center text-xs text-[#526D60]">
        Already have an account? <button type="button" onClick={onSwitch} className="font-bold text-[#1B4332] underline">Sign in</button>
      </p>
    </div>
  );
}

/* ── Shared fields ───────────────────────────────────────────── */

function EmailField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useT();
  return (
    <div className="grid gap-1.5">
      <Label htmlFor="email">{t("Email")}</Label>
      <div className="relative">
        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input id="email" type="email" required autoComplete="email" placeholder="you@example.org" value={value} onChange={(e) => onChange(e.target.value)} className="h-11 pl-9" />
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete, placeholder }: {
  id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; placeholder?: string;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input id={id} type="password" required minLength={8} autoComplete={autoComplete} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 pl-9" />
      </div>
    </div>
  );
}

/* ── Demo logins ─────────────────────────────────────────────── */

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
