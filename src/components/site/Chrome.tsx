import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Menu, Moon, Sun, House, Tag, Package, Wrench, Phone, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useSession } from "@/lib/auth";
import { useSettings } from "@/lib/data";
import { cn } from "@/lib/utils";

const links = [
  { to: "/", key: "nav_home", icon: House }, { to: "/offers", key: "nav_offers", icon: Tag }, { to: "/packages", key: "nav_packages", icon: Package },
  { to: "/services", key: "nav_services", icon: Wrench }, { to: "/contact", key: "nav_contact", icon: Phone }, { to: "/about", key: "nav_about", icon: Info },
] as const;

const glassIcon = "theme-toggle-glass border border-white/45 bg-white/28 text-foreground shadow-[0_3px_12px_rgba(15,23,42,0.10)] backdrop-blur-xl hover:bg-white/42 hover:shadow-[0_5px_16px_rgba(15,23,42,0.14)] dark:border-white/15 dark:bg-white/[0.07] dark:text-foreground dark:hover:bg-white/[0.12] dark:shadow-[0_3px_14px_rgba(0,0,0,0.30)]";

export function LanguageToggle() {
  const { lang, setLang } = useI18n();
  const { user } = useSession();
  const queryClient = useQueryClient();

  const changeLang = (nextLang: "ar" | "en") => {
    window.localStorage.setItem("tapwash.lang", nextLang);
    setLang(nextLang);
    if (user?.id) {
      queryClient.setQueryData(["profile", user.id], (profile: any) =>
        profile ? { ...profile, language: nextLang } : profile,
      );
    }
  };


  return <>
    <div className="language-toggle-glass glass-soft flex size-10 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full border border-white/45 bg-white/28 text-[9px] font-semibold shadow-[0_3px_12px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.07] dark:shadow-[0_3px_14px_rgba(0,0,0,0.30)] sm:hidden">
      {(["ar", "en"] as const).map((l) => <button type="button" key={l} onClick={() => changeLang(l)} aria-label={l === "ar" ? "العربية" : "English"} className={cn("flex h-[15px] w-[24px] items-center justify-center rounded-full leading-none transition-all", lang === l ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground")}>{l === "ar" ? "ع" : "EN"}</button>)}
    </div>
    <div className="language-toggle-glass glass-soft hidden shrink-0 items-center rounded-full border border-white/45 bg-white/28 p-0.5 text-xs font-semibold shadow-[0_3px_12px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.07] dark:shadow-[0_3px_14px_rgba(0,0,0,0.30)] sm:flex">{(["ar", "en"] as const).map((l) => <button type="button" key={l} onClick={() => changeLang(l)} aria-label={l === "ar" ? "العربية" : "English"} className={cn("rounded-full px-2.5 py-1 transition-all", lang === l ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l === "ar" ? "ع" : "EN"}</button>)}</div>
  </>;
}

export function ThemeToggle() {
  const { mode, toggle } = useTheme(); const { t } = useI18n();
  return <Button variant="ghost" size="icon" onClick={toggle} aria-label={t("theme")} className={cn("shrink-0 rounded-xl", glassIcon)}>{mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}</Button>;
}

export function Header() {
  const { t, pick, dir } = useI18n(); const { user } = useSession(); const [open, setOpen] = useState(false); const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { mode } = useTheme(); const dark = mode === "dark";
  useEffect(() => {
    const id = "chrome-glass-override";
    let tag = document.getElementById(id) as HTMLStyleElement | null;
    if (!tag) { tag = document.createElement("style"); tag.id = id; document.head.appendChild(tag); }
    tag.textContent = [
      "html body .site-header-glass.site-header-glass{border-radius:6px!important;background:rgba(255,255,255,.55)!important;border:1px solid rgba(255,255,255,.70)!important;backdrop-filter:blur(34px) saturate(160%)!important;-webkit-backdrop-filter:blur(34px) saturate(160%)!important}",
      "html.dark body .site-header-glass.site-header-glass{background:rgba(28,30,34,.55)!important;border:1px solid rgba(255,255,255,.12)!important}",
      "html body .public-menu-glass{background:rgba(255,255,255,.50)!important;border:1px solid rgba(255,255,255,.70)!important;border-radius:30px!important;color:#0f172a!important;box-shadow:0 12px 40px rgba(0,0,0,.35)!important;backdrop-filter:blur(34px) saturate(160%)!important;-webkit-backdrop-filter:blur(34px) saturate(160%)!important;top:10px!important;bottom:10px!important;height:auto!important;inset-inline-start:10px!important}",
      "html.dark body .public-menu-glass{background:rgba(28,30,34,.52)!important;border:1px solid rgba(255,255,255,.12)!important;color:#f2f4f7!important}",
      "html body .public-menu-glass>button{display:none!important}",
    ].join("\n");
  }, []);
  const line = dark ? "1px solid rgba(255,255,255,.14)" : "1px solid rgba(15,23,42,.12)";
  const nav = <>{links.map((l) => <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={cn("text-sm font-medium transition-colors hover:text-foreground", pathname === l.to ? "text-foreground" : "text-muted-foreground")}>{t(l.key)}</Link>)}</>;
  const mobileNav = <>{links.map((l) => <Link key={l.to} to={l.to} onClick={() => setOpen(false)} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 46, padding: "5px 10px", fontSize: 14, fontWeight: 600, borderBottom: line, textDecoration: "none", color: "inherit" }}><l.icon aria-hidden="true" className="size-[18px] shrink-0 opacity-80" /><span>{t(l.key)}</span></Link>)}</>;
  const drawerBrand = <div style={{ display: "flex", alignItems: "center", gap: 12, borderBottom: line, padding: "0 4px 16px", marginBottom: 6 }}><img src="/icons/tapwash-logo.svg" alt="TapWash" style={{ width: 44, height: 44 }} /><span style={{ fontSize: 20, fontWeight: 900, flex: 1 }}>TapWash</span><SheetClose asChild><button type="button" aria-label={pick("Back", "رجوع")} style={{ width: 36, height: 36, borderRadius: 999, background: dark ? "rgba(255,255,255,.14)" : "rgba(15,23,42,.10)", color: "inherit", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ArrowRight className="size-5 ltr:rotate-180" /></button></SheetClose></div>;
  return <header className="site-header-glass sticky top-0 z-50 w-full min-w-0 overflow-x-clip border-b border-border/70 bg-background/80 shadow-sm backdrop-blur-2xl supports-[backdrop-filter]:bg-background/55"><div className="mx-auto flex h-16 w-full max-w-7xl min-w-0 items-center gap-2.5 px-3 sm:gap-4 sm:px-6"><Link to="/" aria-label={pick("Home", "الرئيسية")} className="flex min-w-0 shrink items-center gap-2"><span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-transparent p-0"><img src="/icons/tapwash-logo.svg" alt="TapWash" className="h-10 w-10 object-contain" /></span><span className="flex min-w-0 flex-col leading-none"><span className="truncate font-display text-sm font-bold tracking-tight text-foreground sm:text-base">TapWash</span><span className="hidden text-[10px] font-medium uppercase tracking-widest text-muted-foreground sm:block">{t("tagline")}</span></span></Link><nav className="mx-auto hidden items-center gap-7 lg:flex">{nav}</nav><div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:ms-0"><LanguageToggle /><ThemeToggle /><Button asChild size="sm" className="hidden border border-white/30 shadow-sm sm:inline-flex"><Link to={user ? "/dashboard" : "/login"}>{user ? t("nav_dashboard") : t("nav_login")}</Link></Button><Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="ghost" size="icon" className={cn("lg:hidden", glassIcon)} aria-label="Menu"><Menu className="size-5" /></Button></SheetTrigger><SheetContent side={dir === "rtl" ? "right" : "left"} className="public-menu-glass isolate flex w-[min(88vw,320px)] flex-col overflow-hidden border-0 p-5 shadow-lg">{drawerBrand}<nav className="flex flex-1 flex-col overflow-y-auto">{mobileNav}</nav><Button asChild className="mt-6 w-full" style={{ background: dark ? "rgba(255,255,255,.10)" : "rgba(255,255,255,.30)", border: dark ? "1px solid rgba(255,255,255,.18)" : "1px solid rgba(255,255,255,.55)", borderRadius: 20, color: "inherit" }}><Link to={user ? "/dashboard" : "/login"} onClick={() => setOpen(false)}>{user ? t("nav_dashboard") : t("nav_login")}</Link></Button></SheetContent></Sheet></div></div></header>;
}

export function Footer() { const { t, pick } = useI18n(); const { data: s } = useSettings(); return <footer className="customer-footer mt-24 border-t border-border/70 bg-card/48 text-foreground backdrop-blur-2xl"><div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4"><div className="md:col-span-2"><p className="font-display text-2xl font-bold text-foreground">TapWash</p><p className="mt-3 max-w-sm text-sm text-muted-foreground">{pick("NFC-powered car wash memberships across Cairo & Giza.", "عضويات غسيل سيارات بتقنية NFC في القاهرة والجيزة.")}</p></div><div className="space-y-2 text-sm">{links.map((l) => <Link key={l.to} to={l.to} className="block text-muted-foreground transition-colors hover:text-foreground">{t(l.key)}</Link>)}</div><div className="space-y-2 text-sm text-muted-foreground">{s?.phone && <p>{s.phone}</p>}{s?.email && <p>{s.email}</p>}{s && <p>{pick(s.address_en ?? "", s.address_ar ?? "")}</p>}<div className="flex gap-4 pt-2">{s?.facebook_url && <a href={s.facebook_url} className="hover:text-foreground">Facebook</a>}{s?.instagram_url && <a href={s.instagram_url} className="hover:text-foreground">Instagram</a>}{s?.tiktok_url && <a href={s.tiktok_url} className="hover:text-foreground">TikTok</a>}</div></div></div><div className="border-t border-border/70 py-5 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} TapWash</div></footer>; }

export function SiteLayout({ children }: { children: React.ReactNode }) { return <div className="customer-site flex min-h-screen min-w-0 w-full flex-col overflow-x-clip bg-background text-foreground"><Header /><main className="min-w-0 w-full flex-1">{children}</main><Footer /></div>; }
export function PageHero({ eyebrow, title, subtitle }: { eyebrow?: string | undefined; title: string; subtitle?: string | null | undefined }) { return <section className="surface-hero w-full border-b border-border/70"><div className="mx-auto w-full max-w-7xl px-3 py-12 sm:px-6 md:py-24">{eyebrow && <p className="animate-fade-in text-xs font-semibold uppercase tracking-[0.25em] text-primary">{eyebrow}</p>}<h1 className="animate-fade-up mt-4 max-w-3xl text-4xl font-bold text-balance-tight text-foreground md:text-6xl">{title}</h1>{subtitle && <p className="animate-fade-up mt-5 max-w-2xl text-lg text-muted-foreground">{subtitle}</p>}</div></section>; }




