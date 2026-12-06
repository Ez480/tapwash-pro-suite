import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import appCss from "../styles.css?url";
import luxCss from "../lux.css?url";
import darkModeCss from "../dark-mode.css?url";
import menuGlassFixCss from "../menu-glass-fix.css?url";
import overlayReadableCss from "../overlay-readable.css?url";
import { LanguageProvider } from "../lib/i18n";
import { ThemeProvider } from "../lib/theme";
import { Toaster } from "../components/ui/sonner";
import { EntryFlow } from "../components/app/EntryFlow";
import { supabase } from "../integrations/supabase/client";
import { SPLASH_LOGO_DATA_URI } from "../lib/splash-logo";

function NotFoundComponent() { return <div className="flex min-h-screen items-center justify-center bg-background px-4"><div className="max-w-md text-center"><h1 className="text-7xl font-bold text-foreground">404</h1><h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2><p className="mt-2 text-sm text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p><div className="mt-6"><Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Go home</Link></div></div></div>; }
function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) { const router = useRouter(); const [copied, setCopied] = useState(false); const route = typeof window !== "undefined" ? window.location.pathname : "unknown"; console.error(error); useEffect(() => { console.error("TapWash runtime error", { message: error.message, route, stack: error.stack }); }, [error, route]); const copyError = async () => { try { await navigator.clipboard.writeText(`Route: ${route}\nError: ${error.message}\n\n${error.stack ?? ""}`); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch {} }; return <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8"><div className="w-full max-w-2xl rounded-3xl border border-border bg-card p-6 shadow-xl"><h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1><p className="mt-2 text-sm text-muted-foreground">Runtime error detected. The details below are only for diagnosis.</p><div className="mt-5 rounded-2xl border border-destructive/30 bg-destructive/5 p-4"><p className="text-xs text-muted-foreground">Route</p><p className="mt-1 break-all font-mono text-sm">{route}</p><p className="mt-4 text-xs text-muted-foreground">Error</p><p className="mt-1 break-words font-mono text-sm text-destructive">{error.message || String(error)}</p></div><div className="mt-4 flex flex-wrap gap-2"><button onClick={() => { router.invalidate(); reset(); }} className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Try again</button><button onClick={copyError} className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground">{copied ? "Copied" : "Copy error"}</button><a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground">Go home</a></div>{error.stack && <details className="mt-4"><summary className="cursor-pointer text-sm font-medium">Show technical details</summary><pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-muted p-3 text-xs">{error.stack}</pre></details>}</div></div>; }

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({ meta: [
    { charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" }, { name: "theme-color", content: "#0b1020" }, { name: "mobile-web-app-capable", content: "yes" }, { name: "apple-mobile-web-app-capable", content: "yes" }, { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" }, { name: "apple-mobile-web-app-title", content: "TapWash" }, { title: "TapWash CRM — NFC Car Wash Memberships in Egypt" }, { name: "description", content: "TapWash is Egypt's NFC-powered car wash membership platform. Tap your card, keychain or sticker and track every wash." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, ], links: [
    { rel: "stylesheet", href: appCss }, { rel: "stylesheet", href: luxCss }, { rel: "stylesheet", href: darkModeCss }, { rel: "stylesheet", href: menuGlassFixCss }, { rel: "stylesheet", href: overlayReadableCss }, { rel: "manifest", href: "/manifest.webmanifest" }, { rel: "apple-touch-icon", sizes: "180x180", href: "/icons/tapwash-apple-180-v20261206b.png" }, { rel: "preconnect", href: "https://fonts.googleapis.com" }, { rel: "preconnect", href: "https://fonts.gstatic.com" }, { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Outfit:wght@300;400;500;600;700&family=Manrope:wght@400;500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" }, { rel: "icon", href: "/icons/tapwash-icon-192-v20261206b.png", type: "image/png", sizes: "192x192" }, { rel: "icon", href: "/icons/tapwash-icon-512-v20261206b.png", type: "image/png", sizes: "512x512" },
  ] }),
  shellComponent: RootShell, component: RootComponent, notFoundComponent: NotFoundComponent, errorComponent: ErrorComponent,
});
function BootSplash() {
  const [fading, setFading] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const started = Date.now();
    let fadeTimer: number | undefined;
    let fallback: number | undefined;
    const startFade = () => {
      if (fadeTimer) return;
      const wait = Math.max(0, 420 - (Date.now() - started));
      fadeTimer = window.setTimeout(() => setFading(true), wait);
    };
    const onReady = () => startFade();
    window.addEventListener("tw:app-ready", onReady, { once: true });
    fallback = window.setTimeout(startFade, 6000);
    return () => { window.removeEventListener("tw:app-ready", onReady); window.clearTimeout(fallback); if (fadeTimer) window.clearTimeout(fadeTimer); };
  }, []);
  useEffect(() => {
    if (!fading) return;
    const t = window.setTimeout(() => setDone(true), 560);
    return () => window.clearTimeout(t);
  }, [fading]);
  if (done) return null;
  return (
    <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 99999, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "radial-gradient(120% 90% at 20% 0%, #1b2a4a 0%, #0b1220 45%, #05070c 100%)", opacity: fading ? 0 : 1, transform: fading ? "scale(1.02)" : "none", transition: "opacity 0.5s ease, transform 0.5s ease", pointerEvents: fading ? "none" : "auto" }}>
      <img src={SPLASH_LOGO_DATA_URI} alt="" width={96} height={96} style={{ width: 96, height: 96, objectFit: "contain" }} />
      <div style={{ marginTop: 20, color: "#f2f5fa", fontSize: 19, fontWeight: 600, letterSpacing: "0.24em", textIndent: "0.24em", fontFamily: "Outfit, system-ui, sans-serif" }}>TAPWASH</div>
      <div style={{ width: 34, height: 1, marginTop: 14, background: "linear-gradient(90deg, transparent, #c3a06a, transparent)" }} />
      <div style={{ position: "fixed", left: 0, right: 0, bottom: 56, display: "flex", justifyContent: "center" }}>
        <div style={{ width: 120, height: 2, borderRadius: 2, background: "rgba(255,255,255,0.10)", overflow: "hidden" }}>
          <div style={{ width: "56%", height: "100%", background: "linear-gradient(90deg, #c3a06a, #e0c79a)" }} />
        </div>
      </div>
    </div>
  );
}
function RootShell({ children }: { children: ReactNode }) { return <html lang="en" dir="ltr"><head><HeadContent /></head><body>{children}<BootSplash /><Scripts /></body></html>; }
function trackVisitAndPresence() { if (typeof window === "undefined") return () => {}; try { let visitorKey = window.localStorage.getItem("tw_visitor_key"); if (!visitorKey) { visitorKey = crypto.randomUUID(); window.localStorage.setItem("tw_visitor_key", visitorKey); } const dayKey = new Date().toISOString().slice(0, 10); if (window.localStorage.getItem("tw_visit_day") !== dayKey) { void (supabase as any).from("site_visits").insert({ visitor_key: visitorKey, path: window.location.pathname }).then(({ error }: any) => { if (!error) window.localStorage.setItem("tw_visit_day", dayKey); }); } } catch {} let stopped = false; const beat = async () => { try { const { data } = await supabase.auth.getSession(); const uid = data.session?.user?.id; if (!uid || stopped) return; await (supabase as any).from("user_presence").upsert({ user_id: uid, last_seen_at: new Date().toISOString(), path: window.location.pathname }); } catch {} }; void beat(); const timer = window.setInterval(() => void beat(), 60_000); return () => { stopped = true; window.clearInterval(timer); }; }
function RootComponent() { const { queryClient } = Route.useRouteContext(); useEffect(() => trackVisitAndPresence(), []); useEffect(() => { const id = window.requestAnimationFrame(() => window.dispatchEvent(new Event("tw:app-ready"))); return () => window.cancelAnimationFrame(id); }, []); useEffect(() => { if (typeof window === "undefined" || !("serviceWorker" in navigator)) return; let registration: ServiceWorkerRegistration | undefined; let interval: ReturnType<typeof setInterval> | undefined; const registerPwa = async () => { try { registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" }); await registration.update(); registration.addEventListener("updatefound", () => { const worker = registration?.installing; if (!worker) return; worker.addEventListener("statechange", () => { if (worker.state === "installed" && navigator.serviceWorker.controller) worker.postMessage({ type: "SKIP_WAITING" }); }); }); interval = setInterval(() => registration?.update(), 5 * 60 * 1000); } catch (error) { console.warn("TapWash PWA registration failed", error); } }; void registerPwa(); return () => { if (interval) clearInterval(interval); }; }, []); return <QueryClientProvider client={queryClient}><ThemeProvider><LanguageProvider><Outlet /><EntryFlow /><Toaster position="top-center" richColors /></LanguageProvider></ThemeProvider></QueryClientProvider>; }
