import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, House, Info, LogOut, Menu, MessageCircle, Moon, Package, Phone, RotateCcw, Sun, Tag, Wrench } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { LanguageButton } from "@/components/app/LanguageButton";

const items = [
  { to: "/", en: "Home", ar: "الرئيسية", icon: House },
  { to: "/offers", en: "Offers", ar: "العروض", icon: Tag },
  { to: "/packages", en: "Packages", ar: "الباقات", icon: Package },
  { to: "/services", en: "Services", ar: "الخدمات", icon: Wrench },
  { to: "/contact", en: "Contact us", ar: "اتصل بنا", icon: Phone },
  { to: "/about", en: "About us", ar: "من نحن", icon: Info },
  { to: "/support", en: "Customer service", ar: "خدمة العملاء", icon: MessageCircle },
  { to: "/orders", hash: "previous", en: "Previous washes", ar: "الغسلات السابقة", icon: RotateCcw },
] as const;

export function CustomerDrawer() {
  const { pick, dir } = useI18n();
  const { mode, toggle } = useTheme();
  const dark = mode === "dark";
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const set = (k: string, v: string) => el.style.setProperty(k, v, "important");
    const blur = "blur(34px) saturate(160%)";
    set("background", dark ? "rgba(28,30,34,.52)" : "rgba(255,255,255,.50)");
    set("border", dark ? "1px solid rgba(255,255,255,.12)" : "1px solid rgba(255,255,255,.70)");
    set("border-radius", "30px");
    set("color", dark ? "#f2f4f7" : "#0f172a");
    set("box-shadow", "0 12px 40px rgba(0,0,0,.35)");
    set("backdrop-filter", blur);
    set("-webkit-backdrop-filter", blur);
  }, [dark, open]);

  useEffect(() => {
    const openMenu = () => setOpen(true);
    window.addEventListener("tw:open-menu", openMenu);
    return () => window.removeEventListener("tw:open-menu", openMenu);
  }, []);

  const line = dark ? "1px solid rgba(255,255,255,.14)" : "1px solid rgba(15,23,42,.12)";
  const hidden = dir === "rtl" ? "translateX(130%)" : "translateX(-130%)";
  const close = () => setOpen(false);

  return <>
    <button type="button" onClick={() => setOpen(true)} aria-label={pick("Menu", "القائمة")} className="hidden sm:flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/45 bg-white/30 text-foreground shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]"><Menu className="size-5" /></button>
    {typeof document !== "undefined" && createPortal(<>
    <div onClick={close} style={{ position: "fixed", inset: 0, zIndex: 59, background: "rgba(0,0,0,.35)", opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: "opacity .25s ease" }} />
    <div ref={panelRef} className="mobile-menu-glass" aria-hidden={!open} style={{ position: "fixed", top: 10, bottom: 10, insetInlineStart: 10, width: "min(86vw,310px)", zIndex: 60, padding: "20px 16px", display: "flex", flexDirection: "column", overflowY: "auto", transform: open ? "translateX(0)" : hidden, transition: "transform .28s ease", visibility: open ? "visible" : "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, borderBottom: line, padding: "0 4px 16px", marginBottom: 6 }}>
        <img src="/icons/tapwash-logo.svg" alt="TapWash" style={{ width: 44, height: 44 }} />
        <b style={{ fontSize: 20, fontWeight: 900, flex: 1 }}>TapWash</b>
        <button type="button" onClick={close} aria-label={pick("Back", "رجوع")} style={{ width: 36, height: 36, borderRadius: 999, background: dark ? "rgba(255,255,255,.14)" : "rgba(15,23,42,.10)", display: "flex", alignItems: "center", justifyContent: "center" }}><ArrowRight className="size-5 ltr:rotate-180" /></button>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 4px 12px", borderBottom: line, marginBottom: 4 }}>
        <LanguageButton />
        <button type="button" onClick={toggle} aria-label={pick("Theme", "الوضع")} title={pick("Theme", "الوضع")} className={"tw-lang-btn flex size-10 shrink-0 items-center justify-center rounded-full " + (dark ? "text-white" : "text-slate-900")}>
          {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </button>
        <span style={{ fontSize: 12, fontWeight: 600, opacity: .7, flex: 1, textAlign: "end" }}>{pick("Language and theme", "اللغة والوضع")}</span>
      </div>
      <nav style={{ flex: 1 }}>
        {items.map((it) => <Link key={it.ar} to={it.to} {...("hash" in it ? { hash: it.hash } : {})} onClick={close} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 46, padding: "5px 10px", fontSize: 14, fontWeight: 600, borderBottom: line, textDecoration: "none" }}><it.icon className="size-[18px] opacity-80" /><span>{pick(it.en, it.ar)}</span></Link>)}
      </nav>
      <button type="button" onClick={async () => { close(); await supabase.auth.signOut(); window.location.href = "/login"; }} style={{ marginTop: 18, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "transparent", border: line, borderRadius: 20, padding: 12, fontWeight: 700, fontSize: 14, color: "#dc2626" }}><LogOut className="size-4" />{pick("Log out", "تسجيل الخروج")}</button>
      <Link to="/dashboard" onClick={close} style={{ marginTop: 18, background: dark ? "rgba(255,255,255,.10)" : "rgba(255,255,255,.30)", border: dark ? "1px solid rgba(255,255,255,.18)" : "1px solid rgba(255,255,255,.55)", borderRadius: 20, padding: 12, textAlign: "center", fontWeight: 700, fontSize: 14, textDecoration: "none" }}>{pick("My dashboard", "لوحتي")}</Link>
    </div>
    </>, document.body)}
  </>;
}
