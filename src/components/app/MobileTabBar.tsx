import { Link, useRouterState } from "@tanstack/react-router";
import { ClipboardList, Menu, Package, User } from "lucide-react";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

export const OPEN_MENU_EVENT = "tw:open-menu";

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
  "  .tw-tabbar .it.on{width:46px;height:46px;color:#141008;background:linear-gradient(135deg,#d9bd8d,#c3a06a);box-shadow:0 12px 24px -10px rgba(195,160,106,.6)}",
  "  html.dark .tw-tabbar .it.on{color:#141008}",
  "  html:not(.dark) .tw-tabbar .it.on{color:#fff8ee;background:linear-gradient(135deg,#8a6630,#6d4f22);box-shadow:0 12px 24px -10px rgba(138,102,48,.55)}",
  "  .tw-tabbar .it.on svg{width:26px;height:26px;stroke-width:2}",
  "}",
  ""
].join("\n");

export function MobileTabBar() {
  const { pick } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hash = useRouterState({ select: (s) => s.location.hash });

  useEffect(() => {
    document.body.classList.add("tw-tabbar-on");
    return () => document.body.classList.remove("tw-tabbar-on");
  }, []);

  const items = [
    { key: "menu", icon: Menu, label: pick("Menu", "القائمة") },
    { key: "tracking", icon: Package, label: pick("Order tracking", "تتبع الطلب"), to: "/orders" },
    { key: "orders", icon: ClipboardList, label: pick("Previous orders and payments", "الطلبات والمدفوعات السابقة"), to: "/orders", hash: "previous" },
    { key: "profile", icon: User, label: pick("My profile", "البروفايل"), to: "/dashboard", hash: "profile" },
  ] as const;

  const activeIndex = pathname.startsWith("/orders")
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
          return <Link key={it.key} to={it.to} {...("hash" in it ? { hash: it.hash } : {})} aria-label={it.label} title={it.label} className={on ? "it on" : "it"}><Icon /></Link>;
        }
        return <button key={it.key} type="button" onClick={() => window.dispatchEvent(new Event(OPEN_MENU_EVENT))} aria-label={it.label} title={it.label} className="it"><Icon /></button>;
      })}
    </nav>
  </>;
}
