"use client";

// Leaflet touches `window`, so consumers load this file with next/dynamic({ ssr: false }).
//
// Plain Leaflet instead of react-leaflet: the map is created in an effect and always
// destroyed in its cleanup. React 18 dev mode (StrictMode) runs effects twice and Fast
// Refresh remounts components; with react-leaflet that could leave a map on the DOM
// node and throw "Map container is already initialized". Create → remove → create is
// always safe here.
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import L from "leaflet";
import { BENGALURU, type LatLng } from "@/lib/geo";

export interface MapPoint extends LatLng {
  id: string;
  label: string;
  sub?: string;
  kind?: "site" | "taker" | "me";
  badge?: string | number;
  onOpen?: () => void;
  openLabel?: string;
}

// CSS markers (no image files → no broken default-icon paths under bundlers).
const COLORS = { site: "#1B4332", taker: "#1D4ED8", me: "#DC2626" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const icon = (kind: MapPoint["kind"] = "site", badge?: string | number) =>
  L.divIcon({
    className: "",
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
    html: `<div style="position:relative;width:30px;height:30px">
      <div style="width:26px;height:26px;margin:0 2px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${COLORS[kind]};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>
      ${badge != null ? `<div style="position:absolute;top:-6px;right:-6px;min-width:16px;height:16px;padding:0 4px;border-radius:9px;background:#fff;color:${COLORS[kind]};font:700 10px/16px sans-serif;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.3)">${esc(String(badge))}</div>` : ""}
    </div>`,
  });

/** Popup content built as DOM (labels come from user input, so no raw HTML). */
function popupFor(p: MapPoint) {
  const el = document.createElement("div");
  el.style.minWidth = "140px";
  const title = document.createElement("b");
  title.textContent = p.label;
  el.appendChild(title);
  if (p.sub) {
    const sub = document.createElement("div");
    sub.textContent = p.sub;
    Object.assign(sub.style, { fontSize: "11px", color: "#526D60", marginTop: "2px" });
    el.appendChild(sub);
  }
  if (p.onOpen) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = p.openLabel ?? "Open";
    Object.assign(btn.style, { marginTop: "6px", padding: "3px 10px", borderRadius: "999px", background: "#1B4332", color: "#fff", fontSize: "11px", fontWeight: "600" });
    btn.addEventListener("click", () => p.onOpen?.());
    el.appendChild(btn);
  }
  return el;
}

/** OpenStreetMap map with pins; optional click-to-pick for choosing a location. */
export default function MapView({ points, height = 320, onPick, fit = true }: {
  points: MapPoint[];
  height?: number;
  onPick?: (p: LatLng) => void;
  fit?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const pick = useRef(onPick);
  const canPick = !!onPick;

  // Always call the latest onPick without re-creating the map.
  useEffect(() => { pick.current = onPick; });

  // Create the map once per mount; always destroy it on unmount.
  useEffect(() => {
    if (!box.current) return;
    const start = points[0] ?? BENGALURU;
    const m = L.map(box.current, { scrollWheelZoom: false }).setView([start.lat, start.lng], 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => pick.current?.({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }));
    map.current = m;
    // The container can get its final size after mount (dialogs, tabs) — re-measure.
    const t = setTimeout(() => m.invalidateSize(), 0);
    return () => {
      clearTimeout(t);
      m.remove();
      map.current = null;
      layer.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show the "tap to choose" cursor only when picking is enabled.
  useEffect(() => {
    if (box.current) box.current.style.cursor = canPick ? "crosshair" : "";
  }, [canPick]);

  // Redraw pins and re-fit whenever the points change.
  const key = points.map((p) => `${p.id}:${p.lat},${p.lng}:${p.badge ?? ""}:${p.sub ?? ""}`).join("|");
  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    for (const p of points) L.marker([p.lat, p.lng], { icon: icon(p.kind, p.badge) }).bindPopup(popupFor(p)).addTo(g);
    if (fit) {
      if (points.length === 1) m.setView([points[0].lat, points[0].lng], Math.max(m.getZoom(), 14));
      else if (points.length > 1) m.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [36, 36], maxZoom: 14 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fit]);

  return <div ref={box} className="relative z-0 overflow-hidden rounded-2xl border border-[#E2EBE1]" style={{ height }} />;
}
