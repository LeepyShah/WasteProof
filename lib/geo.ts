export type LatLng = { lat: number; lng: number };

export const hasLoc = (p?: { lat?: number | null; lng?: number | null } | null): p is LatLng =>
  !!p && typeof p.lat === "number" && typeof p.lng === "number";

/** Great-circle distance in km (haversine). */
export function km(a: LatLng, b: LatLng) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const fmtKm = (d: number) => (d < 10 ? d.toFixed(1) : Math.round(d).toString());

/** Opens turn-by-turn directions in Google Maps (works on phones and desktop, no API key). */
export const directionsUrl = (p: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

export const BENGALURU: LatLng = { lat: 12.9416, lng: 77.6264 };
