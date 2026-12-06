import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/lib/theme";
import { DeliveryMap } from "@/components/app/DeliveryMap";

type Pt = { lat: number; lng: number };

const ML_VERSION = "4.7.1";
const STYLE_LIGHT = "https://tiles.openfreemap.org/styles/liberty";
const STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";
const BLUE = "#2563eb";

let mlPromise: Promise<any> | null = null;

function loadMapLibre(): Promise<any> {
  const w = window as any;
  if (w.maplibregl) return Promise.resolve(w.maplibregl);
  if (mlPromise) return mlPromise;
  mlPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-tapwash-maplibre-css="1"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `https://unpkg.com/maplibre-gl@${ML_VERSION}/dist/maplibre-gl.css`;
      link.dataset["tapwashMaplibreCss"] = "1";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = `https://unpkg.com/maplibre-gl@${ML_VERSION}/dist/maplibre-gl.js`;
    script.async = true;
    script.onload = () => resolve(w.maplibregl);
    script.onerror = () => { mlPromise = null; reject(new Error("map library")); };
    document.head.appendChild(script);
  });
  return mlPromise;
}

const routeCache = new Map<string, [number, number][]>();

function bucket(p: Pt) { return p.lat.toFixed(3) + "," + p.lng.toFixed(3); }

function curve(a: Pt, b: Pt): [number, number][] {
  const mx = (a.lng + b.lng) / 2, my = (a.lat + b.lat) / 2;
  const dx = b.lng - a.lng, dy = b.lat - a.lat;
  const cx = mx - dy * 0.18, cy = my + dx * 0.18;
  const out: [number, number][] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32, u = 1 - t;
    out.push([u * u * a.lng + 2 * u * t * cx + t * t * b.lng, u * u * a.lat + 2 * u * t * cy + t * t * b.lat]);
  }
  return out;
}

async function getRoute(from: Pt, to: Pt): Promise<[number, number][]> {
  const key = bucket(from) + ">" + bucket(to);
  const hit = routeCache.get(key);
  if (hit) return hit;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 6000);
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`, { signal: ctl.signal });
    clearTimeout(timer);
    const json = await res.json();
    const coords = json?.routes?.[0]?.geometry?.coordinates as [number, number][] | undefined;
    if (coords && coords.length > 1) { routeCache.set(key, coords); return coords; }
  } catch { /* fall back to a smooth curve */ }
  return curve(from, to);
}

function readPeek() {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tw-peek"));
  return Number.isFinite(v) ? v : 150;
}

const pinHtml = '<svg width="30" height="38" viewBox="0 0 24 30" style="filter:drop-shadow(0 3px 3px rgba(0,0,0,.35))"><path d="M12 29C12 29 3 18.5 3 11.5a9 9 0 0 1 18 0C21 18.5 12 29 12 29z" fill="#ef4444" stroke="#fff" stroke-width="2"/><circle cx="12" cy="11.5" r="3.3" fill="#fff"/></svg>';
const driverHtml = '<div style="width:38px;height:38px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 4px 10px rgba(37,99,235,.5);display:flex;align-items:center;justify-content:center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M8.5 17h5l3-8h-3M12 9H8"/></svg></div>';

export function TrackMapGL({ orderId, destination }: { orderId: string; destination: Pt }) {
  const { mode } = useTheme();
  const boxRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<{ dest?: any; drv?: any }>({});
  const routeRef = useRef<[number, number][] | null>(null);
  const driverRef = useRef<Pt | null>(null);
  const fittedRef = useRef("");
  const [driver, setDriver] = useState<Pt | null>(null);
  const [failed, setFailed] = useState(false);
  driverRef.current = driver;

  // Driver position: polled every 15 s while the page is visible. Any error means no driver pin.
  useEffect(() => {
    let alive = true;
    const pull = async () => {
      if (document.hidden) return;
      try {
        const { data, error } = await (supabase as any).rpc("get_order_driver_location", { p_booking_id: orderId });
        if (!alive) return;
        const row = Array.isArray(data) ? data[0] : data;
        const lat = Number(row?.latitude), lng = Number(row?.longitude);
        if (error || !row || !Number.isFinite(lat) || !Number.isFinite(lng)) { setDriver(null); return; }
        setDriver((prev) => (prev && prev.lat === lat && prev.lng === lng ? prev : { lat, lng }));
      } catch { if (alive) setDriver(null); }
    };
    void pull();
    const t = setInterval(pull, 15000);
    return () => { alive = false; clearInterval(t); };
  }, [orderId]);

  const draw = async () => {
    const map = mapRef.current, ml = (window as any).maplibregl;
    if (!map || !ml || !map.isStyleLoaded()) return;
    const dest = destination, drv = driverRef.current;
    if (!markersRef.current.dest) {
      const el = document.createElement("div"); el.innerHTML = pinHtml;
      markersRef.current.dest = new ml.Marker({ element: el.firstChild as HTMLElement, anchor: "bottom" }).setLngLat([dest.lng, dest.lat]).addTo(map);
    }
    if (drv) {
      if (!markersRef.current.drv) {
        const el = document.createElement("div"); el.innerHTML = driverHtml;
        markersRef.current.drv = new ml.Marker({ element: el.firstChild as HTMLElement }).setLngLat([drv.lng, drv.lat]).addTo(map);
      } else markersRef.current.drv.setLngLat([drv.lng, drv.lat]);
    } else if (markersRef.current.drv) { markersRef.current.drv.remove(); markersRef.current.drv = null; }

    let coords: [number, number][] | null = null;
    if (drv) { coords = await getRoute(drv, dest); routeRef.current = coords; }
    if (!mapRef.current) return;
    const dark = map.__twDark;
    const data = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords ?? [] } };
    const src = map.getSource("tw-route");
    if (src) src.setData(data);
    else {
      map.addSource("tw-route", { type: "geojson", data });
      map.addLayer({ id: "tw-route-casing", type: "line", source: "tw-route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": dark ? "#0b1220" : "#ffffff", "line-width": 9, "line-opacity": 0.95 } });
      map.addLayer({ id: "tw-route-line", type: "line", source: "tw-route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": dark ? "#5b9bff" : BLUE, "line-width": 5 } });
    }
    const peek = readPeek() + 90;
    const sig = (drv ? bucket(drv) : "-") + "|" + peek;
    if (fittedRef.current !== sig) {
      fittedRef.current = sig;
      const pad = { top: 70, left: 50, right: 50, bottom: peek + 24 };
      if (coords && coords.length > 1) {
        const b = new ml.LngLatBounds(coords[0], coords[0]);
        coords.forEach((c) => b.extend(c));
        b.extend([dest.lng, dest.lat]);
        map.fitBounds(b, { padding: pad, animate: false, maxZoom: 17 });
      } else map.jumpTo({ center: [dest.lng, dest.lat], zoom: 15.5, padding: pad });
    }
  };
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    let cancelled = false;
    const dark = mode === "dark";
    loadMapLibre().then((ml) => {
      if (cancelled || !boxRef.current) return;
      if (mapRef.current) {
        if (mapRef.current.__twDark !== dark) {
          mapRef.current.__twDark = dark;
          mapRef.current.setStyle(dark ? STYLE_DARK : STYLE_LIGHT);
          mapRef.current.once("style.load", () => { fittedRef.current = ""; void drawRef.current(); });
        }
        return;
      }
      const map = new ml.Map({ container: boxRef.current, style: dark ? STYLE_DARK : STYLE_LIGHT, center: [destination.lng, destination.lat], zoom: 15, attributionControl: false, interactive: false, fadeDuration: 0 });
      map.__twDark = dark;
      mapRef.current = map;
      map.on("load", () => { void drawRef.current(); });
      map.on("error", () => undefined);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [mode]);

  useEffect(() => { void drawRef.current(); }, [driver?.lat, driver?.lng, destination.lat, destination.lng]);

  useEffect(() => {
    const onPeek = () => { fittedRef.current = ""; void drawRef.current(); };
    window.addEventListener("tw-peek", onPeek);
    window.addEventListener("resize", onPeek);
    return () => { window.removeEventListener("tw-peek", onPeek); window.removeEventListener("resize", onPeek); };
  }, []);

  useEffect(() => () => {
    if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    markersRef.current = {};
  }, []);

  if (failed) return <DeliveryMap bleed destination={destination} height="100%" />;
  return <div className="relative h-full w-full bg-muted">
    <div ref={boxRef} className="h-full w-full" aria-label="خريطة تتبع الدليفري" />
    <div className="pointer-events-none absolute start-2 z-[5] rounded bg-white/60 px-1.5 py-0.5 text-[9px] leading-none text-slate-500/80" style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 86px)" }} dir="ltr">© OpenFreeMap © OpenStreetMap</div>
  </div>;
}
