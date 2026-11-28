"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { Empty, PageHead, SafetyNote, Skeleton, StatusBadge } from "@/components/bits";
import { WasteForm } from "@/components/WasteForm";
import { useActivePersona } from "@/components/PersonaContext";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { fmtDateTime } from "@/lib/utils";
import type { WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

export default function EditEntry({ params }: { params: Promise<{ id: string }> }) {
  const t = useT();
  const { id } = use(params);
  const persona = useActivePersona();
  const router = useRouter();
  const { data } = useFetch(`edit|${id}`, () => api.get<WasteItem[]>("/waste", { id, site_id: persona.id }));
  const item = data?.[0];

  return (
    <>
      <Link href="/giver/listings" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-[#526D60] hover:text-[#1B4332]"><ArrowLeft className="h-4 w-4" />{t("Back to listings")}</Link>
      <PageHead eyebrow={persona.org} title={t("Edit entry")} />
      {data === null ? <Skeleton h="h-96" /> : !item ? <Empty text={t("This entry wasn't found for your site.")} /> : item.status !== "logged" && item.status !== "available" ? (
        <div className="max-w-2xl rounded-2xl border border-[#E2EBE1] bg-white p-6 text-sm">
          <p className="flex items-center gap-2 font-bold"><Lock className="h-4 w-4" />{t("This entry can't be edited")} <StatusBadge status={item.status} /></p>
          <p className="mt-2 text-[#526D60]">
            {item.status === "booked"
              ? `${item.booked_by_name} has already booked it with these details. Cancel the booking first if something is wrong.`
              : "It's part of the collection record now, so it stays as it was."}
          </p>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <WasteForm key={item.id} siteId={persona.id} initial={item} onSaved={() => router.push("/giver/listings")} />
          </div>
          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-[#E2EBE1] bg-white p-5 text-sm">
              <p className="font-bold">{t("You can edit until a taker books it")}</p>
              <p className="mt-1 text-[#526D60]">Logged {fmtDateTime(item.created_at)}{item.edited_at ? ` · last edited ${fmtDateTime(item.edited_at)}` : ""}.</p>
            </div>
            <SafetyNote kind="entry" />
          </aside>
        </div>
      )}
    </>
  );
}
