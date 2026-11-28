"use client";

import { Toaster } from "sonner";
import { PersonaProvider } from "@/components/PersonaContext";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PersonaProvider>
      {children}
      <Toaster position="top-center" richColors />
    </PersonaProvider>
  );
}
