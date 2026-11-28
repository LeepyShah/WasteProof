"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { useFetch } from "@/lib/hooks";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Empty, FilterTabs, PageHead, Skeleton } from "@/components/bits";
import { WasteCard } from "@/components/WasteCard";
import { CollectDialog } from "@/components/Dialogs";
import { ScheduleDialog } from "@/components/Handover";
import { ChatDialog } from "@/components/ChatDialog";
import { PaymentDialog } from "@/components/Payment";
import { useActivePersona } from "@/components/PersonaContext";
import { api, errMsg } from "@/lib/api";
import { WET } from "@/lib/constants";
import { today } from "@/lib/utils";
import type { Status, WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

const TABS = [
  { id: "open", label: "Open", status: "logged,available" },
  { id: "booked", label: "Booked", status: "booked" },
  { id: "collected", label: "Collected", status: "collected" },
  { id: "missed", label: "Missed", status: "missed" },
];

export default function GiverListings() {
  const t = useT();
  const persona = useActivePersona();
  const [tab, setTab] = useState("open");
  const [collecting, setCollecting] = useState<WasteItem | null>(null);
  const [scheduling, setScheduling] = useState<WasteItem | null>(null);
  const [chatting, setChatting] = useState<WasteItem | null>(null);
  const [paying, setPaying] = useState<WasteItem | null>(null);
  const status = TABS.find((t) => t.id === tab)!.status;
  const { data: items, reload: load } = useFetch(`${persona.id}|${status}`, () => api.get<WasteItem[]>("/waste", { site_id: persona.id, status }));

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const setStatus = (i: WasteItem, status: Status, msg: string) => act(() => api.patch(`/waste/${i.id}/status`, { status }), msg);

  const actionsFor = (i: WasteItem) => {
    const b = (label: string, onClick: () => void, primary = false) => (
      <Button key={label} size="sm" variant={primary ? "default" : "outline"} onClick={onClick}
        className={`rounded-full ${primary ? "bg-[#1B4332] hover:bg-[#2D6A4F]" : ""}`}>{label}</Button>
    );
    const edit = (
      <Button key="edit" asChild size="sm" variant="outline" className="rounded-full">
        <Link href={`/giver/edit/${i.id}`}><Pencil className="h-3.5 w-3.5" />{t("Edit")}</Link>
      </Button>
    );
    if (i.status === "logged") return [b(t("Make available"), () => setStatus(i, "available", "Listed for takers"), true), edit, b(t("Mark missed"), () => setStatus(i, "missed", "Marked missed"))];
    if (i.status === "available") return [edit, b(t("Unlist"), () => setStatus(i, "logged", "Removed from marketplace")), b(t("Mark missed"), () => setStatus(i, "missed", "Marked missed"))];
    if (i.status === "booked") {
      const cancel = b(t("Cancel booking"), () => act(() => api.post(`/waste/${i.id}/cancel-booking`, { by: "giver" }), "Booking cancelled, item re-listed"));
      // A taker's proposal waits for the site: confirming the time is the main action until then.
      const chat = b(t("Chat"), () => setChatting(i));
      return i.schedule_status === "confirmed"
        ? [b(t("Confirm collection"), () => setCollecting(i), true), chat, b(t("Change time & place"), () => setScheduling(i)), cancel]
        : [b(t("Set time & place"), () => setScheduling(i), true), chat, b(t("Confirm collection"), () => setCollecting(i)), cancel];
    }
    if (i.status === "collected")
      return [
        ...(i.amount && i.payment_status !== "paid" ? [b(t("Mark as paid"), () => setPaying(i), true)] : []),
        ...(i.booked_by_id ? [b(t("Chat"), () => setChatting(i))] : []),
      ];
    if (i.status === "missed") {
      // Old wet waste has spoiled (plan §5: same-day collection), so it can't go back on the list.
      if (i.category === WET && i.date !== today())
        return <p className="text-xs text-[#526D60]">{t("Wet waste from an earlier day can't be restored.")}</p>;
      return [b(t("Restore to listings"), () => setStatus(i, "available", "Restored and listed for takers"), true)];
    }
    return null;
  };

  return (
    <>
      <PageHead eyebrow={persona.org} title={t("Waste listings")} />
      <FilterTabs tabs={TABS} value={tab} onChange={setTab} />
      {items === null ? <Skeleton /> : items.length === 0 ? <Empty text={t("Nothing here yet.")} /> : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i, idx) => <WasteCard key={i.id} item={i} index={idx} actions={actionsFor(i)} />)}
        </div>
      )}
      <ScheduleDialog item={scheduling} groupSize={scheduling?.booking_id ? (items ?? []).filter((x) => x.booking_id === scheduling.booking_id).length : 1}
        onClose={() => setScheduling(null)} onDone={() => { setScheduling(null); load(); }} />
      <ChatDialog item={chatting} onClose={() => setChatting(null)} />
      <PaymentDialog item={paying} onClose={() => setPaying(null)} onDone={() => { setPaying(null); load(); }} />
      <CollectDialog item={collecting} onClose={() => setCollecting(null)} onDone={() => { setCollecting(null); load(); }} />
    </>
  );
}
