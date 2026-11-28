"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { AiTag, CategoryBadge, PageHead, SafetyNote, StatusBadge, WeightTag } from "@/components/bits";
import { WasteForm } from "@/components/WasteForm";
import { useActivePersona } from "@/components/PersonaContext";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import type { WasteItem } from "@/lib/types";
import { useT } from "@/lib/i18n";

export default function LogWaste() {
  const t = useT();
  const persona = useActivePersona();
  const { data, reload } = useFetch(`recent|${persona.id}`, () => api.get<WasteItem[]>("/waste", { site_id: persona.id }));
  const recent = (data ?? []).slice(0, 6);

  return (
    <>
      <PageHead eyebrow={persona.org} title={t("Log today's waste")} />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <WasteForm siteId={persona.id} onSaved={reload} />
        </div>
        <aside className="space-y-6 lg:col-span-5">
          <SafetyNote kind="entry" />
          <div className="rounded-2xl border border-[#E2EBE1] bg-white p-5">
            <h2 className="font-display text-lg font-bold">{t("Recent entries")}</h2>
            <ul className="mt-3 divide-y divide-[#E2EBE1]">
              {recent.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5"><CategoryBadge category={i.category} /><AiTag ai={i.ai} /></div>
                    <p className="font-mono text-xs text-[#849B8F]">{i.date}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <WeightTag item={i} /><StatusBadge status={i.status} />
                    {(i.status === "logged" || i.status === "available") && (
                      <Link href={`/giver/edit/${i.id}`} className="rounded-full p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-[#1B4332]" title={t("Edit entry")} aria-label={t("Edit entry")}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
