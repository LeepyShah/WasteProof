"use client";

import { toast } from "sonner";
import { PageHead } from "@/components/bits";
import { TakerForm } from "@/components/ProfileForm";
import { useActivePersona, usePersona } from "@/components/PersonaContext";
import type { Taker } from "@/lib/types";
import { useT } from "@/lib/i18n";

export default function TakerProfile() {
  const t = useT();
  const persona = useActivePersona();
  const { reloadMeta } = usePersona();
  return (
    <>
      <PageHead eyebrow={persona.org} title={t("Your profile")} />
      <div className="max-w-3xl rounded-2xl border border-[#E2EBE1] bg-white p-5 sm:p-7">
        <TakerForm key={persona.id} initial={persona as Taker} submitLabel={t("Save changes")}
          onSaved={async () => { await reloadMeta(); toast.success("Profile saved", { description: "Existing bookings are kept." }); }} />
      </div>
    </>
  );
}
