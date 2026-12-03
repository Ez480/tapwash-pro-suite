import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, Package, Receipt, User } from "lucide-react";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

export const OPEN_MENU_EVENT = "tw:open-menu";

const css = [
  "",
  ".tw-tabbar{display:none}",
  "@media (max-width:639px){",
  "  body.tw-tabbar-on{padding-bottom:82px!important}",
  "  .tw-tabbar{position:fixed;left:18px;right:18px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:45;display:flex;align-items:center;justify-content:space-around;height:54px;padding:0 8px;border-radius:22px;border:1px solid rgba(255,255,255,.62);background:rgba(245,250,255,.58);box-shadow:0 12px 30px -18px rgba(15,23,42,.42),0 2px 8px rgba(15,23,42,.08),inset 0 .5px 0 rgba(255,255,255,.9);backdrop-filter:blur(24px) saturate(155%);-webkit-backdrop-filter:blur(24px) saturate(155%)}",
  "  html.dark .tw-tabbar{background:rgba(8,17,31,.62);border-color:rgba(125,211,252,.18)}",
  "  .tw-tabbar .it{display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:15px;color:#475569;background:transparent;border:0;padding:0;transition:transform .18s ease,color .18s ease}",
  "  html.dark .tw-tabbar .it{color:#cbd5e1}",
  "  .tw-tabbar .it svg{width:21px;height:21px;stroke-width:1.85}",
  "  .tw-tabbar .it.on{width:42px;height:42px;color:#fff;background:linear-gradient(135deg,#1677e8,#38bdf8);box-shadow:0 7px 16px -9px rgba(14,165,233,.72)}",
  "  .tw-tabbar .it.on svg{width:21px;height:21px;stroke-width:2}",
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
    { key: "profile", icon: User, label: pick("My profile", "البروفايل"), to: "/dashboard", hash: "profile" },
    { key: "tracking", icon: Package, label: pick("Order tracking", "تتبع الطلب"), to: "/orders" },
    { key: "orders", icon: Receipt, label: pick("Previous orders and payments", "الطلبات والمدفوعات السابقة"), to: "/orders", hash: "previous" },
  ] as const;

  const activeIndex = pathname.startsWith("/orders")
    ? (String(hash).replace("#", "") === "previous" ? 3 : 2)
    : pathname === "/dashboard"
      ? 1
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
