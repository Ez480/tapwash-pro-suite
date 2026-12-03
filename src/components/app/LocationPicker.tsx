import { useEffect, useRef } from "react";

declare global { interface Window { L?: any } }
let leafletPromise: Promise<any> | null = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-tapwash-leaflet-css="1"]')) {
      const link = document.createElement("link"); link.rel = "stylesheet"; link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"; link.dataset["tapwashLeafletCss"] = "1"; document.head.appendChild(link);
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-tapwash-leaflet="1"]');
    if (existing) { existing.addEventListener("load", () => resolve(window.L)); existing.addEventListener("error", () => reject(new Error("Map unavailable"))); return; }
    const script = document.createElement("script"); script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"; script.async = true; script.dataset["tapwashLeaflet"] = "1"; script.onload = () => resolve(window.L); script.onerror = () => reject(new Error("Map unavailable")); document.head.appendChild(script);
  });
  return leafletPromise;
}

const PIN_HTML = '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#1F6FEB;border:3px solid white;box-shadow:0 2px 8px #0006"></div>';

export function LocationPicker({ value, onPick }: { value: [number, number] | null; onPick: (lat: number, lng: number) => void }) {
  const container = useRef<HTMLDivElement | null>(null);
  const map = useRef<any>(null);
  const marker = useRef<any>(null);
  useEffect(() => {
    let cancelled = false;
    void loadLeaflet().then(L => {
      if (cancelled || !container.current) return;
      if (map.current) return;
      map.current = L.map(container.current, { zoomControl: true, scrollWheelZoom: false }).setView(value ?? [30.0444, 31.2357], value ? 15 : 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map.current);
      const pinIcon = () => L.divIcon({ className: "tapwash-pick-pin", html: PIN_HTML, iconSize: [22, 22], iconAnchor: [11, 20] });
      if (value) marker.current = L.marker(value, { icon: pinIcon() }).addTo(map.current);
      map.current.on("click", (e: any) => {
        const lat = Math.round(e.latlng.lat * 1000000) / 1000000;
        const lng = Math.round(e.latlng.lng * 1000000) / 1000000;
        if (!marker.current) marker.current = L.marker([lat, lng], { icon: pinIcon() }).addTo(map.current);
        else marker.current.setLatLng([lat, lng]);
        onPick(lat, lng);
      });
      setTimeout(() => { if (map.current) map.current.invalidateSize(); }, 60);
    }).catch(() => undefined);
    return () => { cancelled = true; if (map.current) { map.current.remove(); map.current = null; marker.current = null; } };
  }, []);
  return <div className="relative isolate z-0 overflow-hidden rounded-2xl border border-white/20 shadow-sm dark:border-white/10"><div ref={container} className="h-56 w-full" aria-label="خريطة تحديد الموقع" /></div>;
}
