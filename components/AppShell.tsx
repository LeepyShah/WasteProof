"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PlusCircle, ListChecks, BarChart3, FileBarChart, Store, Truck, Leaf, LogOut, ReceiptText, Settings } from "lucide-react";
import { usePersona } from "@/components/PersonaContext";
import { NotificationBell } from "@/components/NotificationBell";
import { useT } from "@/lib/i18n";
import type { Role } from "@/lib/types";

const NAV = {
  giver: [
    { to: "/giver/log", label: "Log waste", icon: PlusCircle, id: "log" },
    { to: "/giver/listings", label: "Listings", icon: ListChecks, id: "listings" },
    { to: "/giver/dashboard", label: "Dashboard", icon: BarChart3, id: "dashboard" },
    { to: "/giver/report", label: "Report", icon: FileBarChart, id: "report" },
  ],
  taker: [
    { to: "/taker/market", label: "Available", icon: Store, id: "market" },
    { to: "/taker/pickups", label: "My pickups", icon: Truck, id: "pickups" },
    { to: "/taker/purchases", label: "My purchases", icon: ReceiptText, id: "purchases" },
  ],
};

/** Role guard + app chrome. Redirects home if no persona of this role is active. */
export default function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const { persona, ready, setPersona } = usePersona();
  const router = useRouter();
  const path = usePathname();
  const t = useT();
  const ok = !!persona && persona.role === role;

  useEffect(() => {
    if (ready && !ok) router.replace("/");
  }, [ready, ok, router]);

  if (!ok) return <div className="grain min-h-screen" />;

  const items = NAV[role];
  const exit = () => {
    setPersona(null);
    router.push("/");
  };

  return (
    <div className="grain min-h-screen">
      <header className="no-print sticky top-0 z-30 border-b border-emerald-900/10 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#1B4332] text-emerald-50"><Leaf className="h-4 w-4" /></span>
            <span className="font-display text-xl font-extrabold tracking-tight">WasteProof</span>
          </Link>
          <nav className="ml-6 hidden gap-1 md:flex">
            {items.map((i) => (
              <Link key={i.to} href={i.to}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${path === i.to ? "bg-[#1B4332] text-emerald-50" : "text-slate-600 hover:bg-emerald-50"}`}>
                <i.icon className="h-4 w-4" />{t(i.label)}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <NotificationBell />
            <Link href={`/${role}/profile`} title={t("Edit profile")} className="group hidden items-center gap-2 rounded-xl px-2 py-1 text-right hover:bg-emerald-50 sm:flex">
              <span>
                <span className="block text-sm font-bold leading-tight">{persona.name}</span>
                <span className="block text-xs text-[#526D60]">{persona.org}</span>
              </span>
              <Settings className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#1B4332]" />
            </Link>
            <Link href={`/${role}/profile`} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 sm:hidden" aria-label={t("Edit profile")}><Settings className="h-4 w-4" /></Link>
            <span className={`rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest ${role === "giver" ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-sky-300 bg-sky-50 text-sky-900"}`}>
              {t(role)}
            </span>
            <button onClick={exit} className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100" title={t("Switch role")} aria-label={t("Switch role")}>
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>
      {/* Hackathon rule: label demo / made-up data. */}
      <div className="no-print relative z-10 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-[11px] font-semibold text-amber-900">
        {t("Demo prototype — sample sites, organisations and entries. Not real records.")}
      </div>
      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 md:pb-12 lg:px-8 lg:pt-10">{children}</main>
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-emerald-900/10 bg-white/95 backdrop-blur-xl md:hidden">
        <div className="mx-auto flex max-w-md justify-around px-2 py-2">
          {items.map((i) => {
            const active = path === i.to;
            return (
              <Link key={i.to} href={i.to}
                className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-colors ${active ? "text-[#1B4332]" : "text-slate-400"}`}>
                <span className={`rounded-full px-4 py-1 transition-colors ${active ? "bg-[#D8F3DC]" : ""}`}><i.icon className="h-5 w-5" /></span>
                {t(i.label)}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
