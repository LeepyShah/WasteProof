"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Lock, Send } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useActivePersona } from "@/components/PersonaContext";
import { api, errMsg } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import type { ChatMessage, WasteItem } from "@/lib/types";

type Thread = { thread: string; site: string; taker: string; messages: ChatMessage[] };

/** One conversation per booking (all items requested together share it). Polls every 4 s while open. */
export function ChatDialog({ item, onClose }: { item: WasteItem | null; onClose: () => void }) {
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-3 sm:max-w-lg">
        {item && <ChatBody key={item.id} item={item} />}
      </DialogContent>
    </Dialog>
  );
}

function ChatBody({ item }: { item: WasteItem }) {
  const persona = useActivePersona();
  const t = useT();
  const [data, setData] = useState<Thread | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const other = persona.role === "giver" ? item.booked_by_name ?? "" : item.site_name;

  const load = useCallback(async () => {
    try {
      setData(await api.get<Thread>("/chat", { item_id: item.id, role: persona.role, actor_id: persona.id }));
    } catch (e) {
      toast.error(errMsg(e));
    }
  }, [item.id, persona.role, persona.id]);

  useEffect(() => {
    const first = setTimeout(load, 0); // first fetch right away, then poll
    const iv = setInterval(load, 4000);
    return () => { clearTimeout(first); clearInterval(iv); };
  }, [load]);

  const count = data?.messages.length ?? 0;
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [count]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      await api.post("/chat", { item_id: item.id, role: persona.role, actor_id: persona.id, text });
      setText("");
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display text-xl">{t("Chat with {name}", { name: other })}</DialogTitle>
        <DialogDescription className="flex items-center gap-1 text-xs"><Lock className="h-3 w-3" />{t("Messages are visible only to this site and this taker.")}</DialogDescription>
      </DialogHeader>
      <div className="min-h-[240px] flex-1 space-y-2 overflow-y-auto rounded-xl bg-[#F8FAF7] p-3">
        {data && data.messages.length === 0 && <p className="py-10 text-center text-sm text-[#526D60]">{t("No messages yet. Say hello and agree the details.")}</p>}
        {data?.messages.map((m) => {
          const mine = m.from_role === persona.role;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? "rounded-br-md bg-[#1B4332] text-emerald-50" : "rounded-bl-md border border-[#E2EBE1] bg-white"}`}>
                <p className={`text-[10px] font-semibold ${mine ? "text-emerald-200" : "text-[#526D60]"}`}>{mine ? t("You") : m.from_name} · {fmtDateTime(m.created_at)}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words">{m.text}</p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={t("Type a message…")} autoFocus
          className="h-11 min-w-0 flex-1 rounded-full border border-[#E2EBE1] px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#2D6A4F]" aria-label={t("Type a message…")} />
        <button type="submit" disabled={busy || !text.trim()} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-sm font-semibold text-white disabled:opacity-40">
          <Send className="h-4 w-4" />{t("Send")}
        </button>
      </form>
    </>
  );
}
