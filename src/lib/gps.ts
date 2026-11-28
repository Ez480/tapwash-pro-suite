export function mapsLinkFor(lat: number, lng: number) {
  return "https://www.google.com/maps?q=" + lat.toFixed(6) + "," + lng.toFixed(6);
}

export function parseLatLng(url: string | null | undefined): [number, number] | null {
  const m = /[?&]q=(-?[0-9]+[.][0-9]+),(-?[0-9]+[.][0-9]+)/.exec(String(url ?? ""));
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return [lat, lng];
}
