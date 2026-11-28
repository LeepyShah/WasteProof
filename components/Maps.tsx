"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { toast } from "sonner";
import { Crosshair, Navigation, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { directionsUrl, hasLoc, type LatLng } from "@/lib/geo";
import type { MapPoint } from "@/components/MapView";

/** Client-only map (Leaflet needs `window`). */
export const WasteMap = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="h-[320px] animate-pulse rounded-2xl bg-[#F1F5F0]" />,
});
export type { MapPoint };

/** Pick a location: tap the map, or use the device's GPS. */
export function LocationPicker({ value, onChange, label }: { value: Partial<LatLng> | null; onChange: (v: LatLng | null) => void; label?: string }) {
  const t = useT();
  const [locating, setLocating] = useState(false);
  const here = () => {
    if (!navigator.geolocation) return toast.error("This device can't share its location");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); onChange({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }); },
      () => { setLocating(false); toast.error("Couldn't get your location — tap the map instead"); },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };
  const loc = hasLoc(value) ? value : null;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{label ?? t("Location on map (optional)")}</span>
        <div className="flex gap-1.5">
          <button type="button" onClick={here} disabled={locating} className="inline-flex items-center gap-1 rounded-full border border-[#E2EBE1] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#2D6A4F]">
            <Crosshair className="h-3.5 w-3.5" />{locating ? "…" : t("Use my location")}
          </button>
          {loc && (
            <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-1 rounded-full border border-[#E2EBE1] bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 hover:border-red-300">
              <X className="h-3.5 w-3.5" />{t("Clear location")}
            </button>
          )}
        </div>
      </div>
      <WasteMap height={240} points={loc ? [{ id: "me", ...loc, label: "📍", kind: "me" }] : []} onPick={onChange} />
      <p className="text-xs text-[#526D60]">{loc ? <span className="font-mono">{loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}</span> : t("Tap the map to set your location")}</p>
    </div>
  );
}

export function DirectionsLink({ to, className = "" }: { to: { lat?: number | null; lng?: number | null } | null | undefined; className?: string }) {
  const t = useT();
  if (!hasLoc(to)) return null;
  return (
    <a href={directionsUrl(to)} target="_blank" rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[#1B4332] ring-1 ring-[#1B4332]/20 hover:bg-white ${className}`}>
      <Navigation className="h-3 w-3" />{t("Directions")}
    </a>
  );
}
