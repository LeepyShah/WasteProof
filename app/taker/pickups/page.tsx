"use client";

import { useState } from "react";
import { useFetch } from "@/lib/hooks";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Empty, FilterTabs, PageHead, Skeleton } from "@/components/bits";
import { WasteCard } from "@/components/WasteCard";
import { CollectDialog } from "@/components/Dialogs";
import { ScheduleDialog } from "@/components/Handover";
import { ChatDialog } from "@/components/ChatDialog";
import { PaymentDialog } from "@/components/Payment";
import { useT } from "@/lib/i18n";
import { awaitingText, sumWeights } from "@/lib/weight";
import { useActivePersona } from "@/components/PersonaContext";
import { api, errMsg } from "@/lib/api";
import { inr, kg } from "@/lib/utils";
import type { WasteItem } from "@/lib/types";

const TABS = [{ id: "booked", label: "Upcoming" }, { id: "collected", label: "Collected history" }];

export default function TakerPickups() {
  const persona = useActivePersona();
  const t = useT();
  const [tab, setTab] = useState("booked");
  const [collecting, setCollecting] = useState<WasteItem | null>(null);
  const [scheduling, setScheduling] = useState<WasteItem | null>(null);
  const [chatting, setChatting] = useState<WasteItem | null>(null);
  const [paying, setPaying] = useState<WasteItem | null>(null);
  const { data: items, reload: load } = useFetch(`${persona.id}|${tab}`, () => api.get<WasteItem[]>("/waste", { booked_by_id: persona.id, status: tab }));

  const cancel = async (i: WasteItem) => {
    try { await api.post(`/waste/${i.id}/cancel-booking`, { by: "taker" }); toast.success("Booking cancelled"); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const list = items || [];
  const w = sumWeights(list); // unknown weights are counted separately, never as 0 kg
  const amount = list.reduce((s, i) => s + (i.amount || 0), 0);

  return (
    <>
      <PageHead eyebrow={persona.org} title={t("My pickups")} />
      <FilterTabs tabs={TABS} value={tab} onChange={setTab} />
      <div className="mb-6 flex flex-wrap gap-6 rounded-2xl border border-[#E2EBE1] bg-white p-5">
        <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">{t("Items")}</p><p className="font-mono text-3xl font-black">{list.length}</p></div>
        <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">{tab === "booked" ? "Est. weight" : "Verified weight"}</p><p className="font-mono text-3xl font-black">{kg(w.kg)}</p>{w.unknown > 0 && <p className="text-[11px] text-sky-800">+ {awaitingText(w.unknown)}</p>}</div>
        {tab === "collected" && <div><p className="text-xs uppercase tracking-[0.18em] text-[#526D60]">{t("Paid to sites")}</p><p className="font-mono text-3xl font-black">{inr(amount)}</p></div>}
      </div>
      {items === null ? <Skeleton /> : list.length === 0 ? <Empty text={tab === "booked" ? "No upcoming pickups. Book something from Available." : "No collections yet."} /> : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((i, idx) => (
            <WasteCard key={i.id} item={i} index={idx} actions={i.status === "booked" ? (
              <>
                <Button size="sm" onClick={() => setCollecting(i)} className="rounded-full bg-[#1B4332] hover:bg-[#2D6A4F]">{t("Confirm collection")}</Button>
                <Button size="sm" variant="outline" onClick={() => setChatting(i)} className="rounded-full">{t("Chat")}</Button>
                <Button size="sm" variant="outline" onClick={() => setScheduling(i)} className="rounded-full">{t("Change time")}</Button>
                <Button size="sm" variant="outline" onClick={() => cancel(i)} className="rounded-full">{t("Cancel")}</Button>
              </>
            ) : (
              <>
                {!!i.amount && i.payment_status !== "paid" && <Button size="sm" onClick={() => setPaying(i)} className="rounded-full bg-[#1B4332] hover:bg-[#2D6A4F]">{t("Pay by UPI")}</Button>}
                <Button size="sm" variant="outline" onClick={() => setChatting(i)} className="rounded-full">{t("Chat")}</Button>
              </>
            )} />
          ))}
        </div>
      )}
      <ScheduleDialog item={scheduling} groupSize={scheduling?.booking_id ? list.filter((x) => x.booking_id === scheduling.booking_id).length : 1}
        onClose={() => setScheduling(null)} onDone={() => { setScheduling(null); load(); }} />
      <ChatDialog item={chatting} onClose={() => setChatting(null)} />
      <PaymentDialog item={paying} onClose={() => setPaying(null)} onDone={() => { setPaying(null); load(); }} />
      <CollectDialog item={collecting} onClose={() => setCollecting(null)} onDone={() => { setCollecting(null); load(); }} />
    </>
  );
}
