"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing, CalendarClock, CheckCheck, IndianRupee, MessageSquare, PackageCheck, Sparkles, Truck, XCircle } from "lucide-react";
import { useActivePersona } from "@/components/PersonaContext";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import type { AppNotification } from "@/lib/types";

const ICON: Record<AppNotification["kind"], typeof Bell> = {
  request: Truck, schedule: CalendarClock, collected: PackageCheck, cancelled: XCircle, message: MessageSquare, new_listing: Sparkles, payment: IndianRupee,
};
const POLL_MS = 20_000;

/** Header bell: unread badge, dropdown list, optional desktop alerts. Polls every 20 s. */
export function NotificationBell() {
  const persona = useActivePersona();
  const router = useRouter();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<{ unread: number; items: AppNotification[] }>({ unread: 0, items: [] });
  const [alerts, setAlerts] = useState(() => typeof Notification !== "undefined" && Notification.permission === "granted");
  const seen = useRef<Set<string> | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const d = await api.get<{ unread: number; items: AppNotification[] }>("/notifications", { role: persona.role, id: persona.id });
      // Desktop alert for notifications that arrived since the last poll (not on first load).
      if (seen.current && alerts && document.hidden && typeof Notification !== "undefined")
        for (const n of d.items) if (!n.read_at && !seen.current.has(n.id)) new Notification("WasteProof", { body: n.text, tag: n.id });
      seen.current = new Set(d.items.map((n) => n.id));
      setData(d);
    } catch { /* offline: keep last list */ }
  }, [persona.role, persona.id, alerts]);

  useEffect(() => {
    const first = setTimeout(load, 0); // first fetch right away, then poll
    const iv = setInterval(load, POLL_MS);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { clearTimeout(first); clearInterval(iv); window.removeEventListener("focus", onFocus); };
  }, [load]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const markRead = async (ids?: string[]) => {
    await api.post("/notifications", { role: persona.role, id: persona.id, ids }).catch(() => {});
    load();
  };
  const go = (n: AppNotification) => {
    setOpen(false);
    if (!n.read_at) markRead([n.id]);
    router.push(n.link);
  };
  const enableAlerts = async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setAlerts(p === "granted");
  };

  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="relative rounded-full p-2 text-slate-600 transition-colors hover:bg-emerald-50" aria-label={t("Notifications")} aria-expanded={open}>
        {data.unread ? <BellRing className="h-5 w-5 text-[#1B4332]" /> : <Bell className="h-5 w-5" />}
        {data.unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-bold text-white">
            {data.unread > 99 ? "99+" : data.unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-[#E2EBE1] bg-white shadow-2xl">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2EBE1] px-4 py-3">
            <p className="font-display text-base font-bold">{t("Notifications")}</p>
            <div className="flex items-center gap-1">
              {typeof Notification !== "undefined" && (
                <button onClick={enableAlerts} disabled={alerts} className="rounded-full px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 disabled:text-emerald-700">
                  {alerts ? t("Alerts on") : t("Desktop alerts")}
                </button>
              )}
              {data.unread > 0 && (
                <button onClick={() => markRead()} className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-[#1B4332] hover:bg-emerald-50">
                  <CheckCheck className="h-3.5 w-3.5" />{t("Mark all read")}
                </button>
              )}
            </div>
          </div>
          <ul className="max-h-[60vh] divide-y divide-[#E2EBE1] overflow-y-auto">
            {data.items.length === 0 && <li className="p-6 text-center text-sm text-[#526D60]">{t("No notifications yet.")}</li>}
            {data.items.map((n) => {
              const Icon = ICON[n.kind] ?? Bell;
              return (
                <li key={n.id}>
                  <button onClick={() => go(n)} className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8FAF7] ${n.read_at ? "" : "bg-emerald-50/60"}`}>
                    <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${n.read_at ? "bg-slate-100 text-slate-500" : "bg-[#1B4332] text-white"}`}><Icon className="h-3.5 w-3.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm leading-snug ${n.read_at ? "text-slate-600" : "font-semibold text-slate-900"}`}>{n.text}</span>
                      <span className="mt-0.5 block font-mono text-[10px] text-slate-400">{fmtDateTime(n.created_at)}</span>
                    </span>
                    {!n.read_at && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-red-500" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
