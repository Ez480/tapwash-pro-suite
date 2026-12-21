import { Link, useRouterState } from "@tanstack/react-router";
import { ClipboardList, House, Menu, Package, Tag, User } from "lucide-react";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

export const OPEN_MENU_EVENT = "tw:open-menu";

/* The dock's own icons: the mockup's tag (punched hole, filled corner) and its
   person (bust closed along the bottom). */
function DockTag(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M20.9 12.6 12.6 20.9a2 2 0 0 1-2.8 0L3.3 14.4a2 2 0 0 1-.6-1.4V4.2c0-.9.7-1.6 1.6-1.6h8.8c.5 0 1 .2 1.4.6l6.4 6.4a2 2 0 0 1 0 3z" />
      <path d="M10.6 2.7h3.2l4.9 4.9v3.2z" fill="currentColor" stroke="none" />
      <circle cx="7.9" cy="7.9" r="1.4" />
    </svg>
  );
}

function DockUser(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="12" cy="8.1" r="3.7" />
      <path d="M4.6 20.4v-.5c0-3.7 3.3-6.2 7.4-6.2s7.4 2.5 7.4 6.2v.5z" />
    </svg>
  );
}


const css = [
  "",
  ".tw-tabbar{display:none}",
  "@media (max-width:639px){",
  "  body.tw-tabbar-on{padding-bottom:104px!important}",
  "  .tw-tabbar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:45;display:flex;align-items:center;justify-content:space-around;height:64px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,255,255,.70);background:rgba(255,255,255,.50);box-shadow:0 12px 40px rgba(0,0,0,.35);backdrop-filter:blur(34px) saturate(160%);-webkit-backdrop-filter:blur(34px) saturate(160%)}",
  "  html.dark .tw-tabbar{background:rgba(28,30,34,.52);border-color:rgba(255,255,255,.12)}",
  "  .tw-tabbar .it{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:999px;color:#0f172a;background:transparent;border:0;padding:0;transition:transform .18s ease,color .18s ease}",
  "  html.dark .tw-tabbar .it{color:#f2f4f7}",
  "  html body .tw-tabbar{background:rgba(189,189,189,.675)!important}",
  "  html.dark body .tw-tabbar{background:rgba(21,23,26,.688)!important}",
  "  .tw-tabbar .it svg{width:26px;height:26px;stroke-width:1.8}",
  "  .tw-tabbar .it.on{width:46px;height:46px;color:#fff;background:linear-gradient(135deg,#2563eb,#0ea5e9);box-shadow:0 12px 24px -10px rgba(37,99,235,.65)}",
  "  .tw-tabbar .it.on svg{width:26px;height:26px;stroke-width:2}",
  "}",
  ""
].join("\n");

export function MobileTabBar({ customerHome = false }: { customerHome?: boolean }) {
  const { pick } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hash = useRouterState({ select: (s) => s.location.hash });

  useEffect(() => {
    document.body.classList.add("tw-tabbar-on");
    return () => document.body.classList.remove("tw-tabbar-on");
  }, []);

  const items = customerHome ? [
    { key: "home", icon: House, label: pick("Home", "الرئيسية"), to: "/dashboard" },
    { key: "orders", icon: Package, label: pick("My orders", "طلباتي"), to: "/orders" },
    { key: "offers", icon: DockTag, label: pick("Offers", "العروض"), to: "/offers" },
    { key: "profile", icon: DockUser, label: pick("My profile", "حسابي"), to: "/dashboard", hash: "profile" },
  ] as const : [
    { key: "menu", icon: Menu, label: pick("Menu", "القائمة") },
    { key: "tracking", icon: Package, label: pick("Order tracking", "تتبع الطلب"), to: "/orders" },
    { key: "orders", icon: ClipboardList, label: pick("Previous orders and payments", "الطلبات والمدفوعات السابقة"), to: "/orders", hash: "previous" },
    { key: "profile", icon: User, label: pick("My profile", "البروفايل"), to: "/dashboard", hash: "profile" },
  ] as const;

  const activeIndex = customerHome
    ? pathname === "/dashboard" && String(hash).replace("#", "") === "profile" ? 3
      : pathname === "/orders" ? 1
        : pathname === "/offers" ? 2
          : pathname === "/dashboard" ? 0 : -1
    : pathname.startsWith("/orders")
      ? (String(hash).replace("#", "") === "previous" ? 2 : 1)
      : pathname === "/dashboard"
        ? 3
        : -1;

  return <>
    <style>{css}</style>
    <nav className="tw-tabbar" aria-label={pick("Main menu", "القائمة الرئيسية")}>
      {items.map((it, i) => {
        const Icon = it.icon;
        const on = activeIndex === i;
        if ("to" in it) {
          return <Link key={it.key} to={it.to} {...("hash" in it ? { hash: it.hash } : {})} aria-label={it.label} title={it.label} className={(on ? "it on" : "it") + (customerHome ? " customer-home-item" : "")}>{customerHome && it.key === "home" ? <><House /><svg className="tw-home-filled" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 1 11h3v10h6v-7h4v7h6V11h3z"/></svg></> : <Icon />}{customerHome ? <span>{it.label}</span> : null}</Link>;
        }
        return <button key={it.key} type="button" onClick={() => window.dispatchEvent(new Event(OPEN_MENU_EVENT))} aria-label={it.label} title={it.label} className="it"><Icon /></button>;
      })}
    </nav>
  </>;
}
