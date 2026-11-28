"use client";

// Leaflet touches `window`, so consumers load this file with next/dynamic({ ssr: false }).
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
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
const icon = (kind: MapPoint["kind"] = "site", badge?: string | number) =>
  L.divIcon({
    className: "",
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
    html: `<div style="position:relative;width:30px;height:30px">
      <div style="width:26px;height:26px;margin:0 2px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${COLORS[kind]};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>
      ${badge != null ? `<div style="position:absolute;top:-6px;right:-6px;min-width:16px;height:16px;padding:0 4px;border-radius:9px;background:#fff;color:${COLORS[kind]};font:700 10px/16px sans-serif;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.3)">${badge}</div>` : ""}
    </div>`,
  });

function FitTo({ points }: { points: LatLng[] }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat},${p.lng}`).join("|");
  useEffect(() => {
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 14);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [36, 36], maxZoom: 14 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

function ClickToPick({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }) });
  return null;
}

/** OpenStreetMap map with pins; optional click-to-pick for choosing a location. */
export default function MapView({ points, height = 320, onPick, fit = true }: {
  points: MapPoint[];
  height?: number;
  onPick?: (p: LatLng) => void;
  fit?: boolean;
}) {
  const center = points[0] ?? BENGALURU;
  return (
    <div className="relative z-0 overflow-hidden rounded-2xl border border-[#E2EBE1]" style={{ height }}>
      <MapContainer center={[center.lat, center.lng]} zoom={12} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {points.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={icon(p.kind, p.badge)}>
            <Popup>
              <div style={{ fontFamily: "inherit", minWidth: 140 }}>
                <b>{p.label}</b>
                {p.sub && <div style={{ fontSize: 11, color: "#526D60", marginTop: 2 }}>{p.sub}</div>}
                {p.onOpen && (
                  <button onClick={p.onOpen} style={{ marginTop: 6, padding: "3px 10px", borderRadius: 999, background: "#1B4332", color: "#fff", fontSize: 11, fontWeight: 600 }}>
                    {p.openLabel ?? "Open"}
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
        {fit && <FitTo points={points} />}
        {onPick && <ClickToPick onPick={onPick} />}
      </MapContainer>
    </div>
  );
}
