import { Link, useRouterState } from "@tanstack/react-router";
import { ClipboardList, Menu, Package, User } from "lucide-react";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

export const OPEN_MENU_EVENT = "tw:open-menu";

const css = [
  "",
  ".tw-tabbar{display:none}",
  "@media (max-width:639px){",
  "  body.tw-tabbar-on{padding-bottom:92px!important}",
  "  .tw-tabbar{position:fixed;left:16px;right:16px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:45;display:flex;align-items:center;justify-content:space-around;height:58px;padding:0 8px;border-radius:999px;border:1px solid rgba(195,160,106,.38);background:rgba(25,23,20,.88);box-shadow:0 10px 30px rgba(0,0,0,.28);backdrop-filter:blur(24px) saturate(135%);-webkit-backdrop-filter:blur(24px) saturate(135%)}",
  "  html.dark .tw-tabbar{background:rgba(25,23,20,.92);border-color:rgba(195,160,106,.38)}",
  "  .tw-tabbar .it{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:999px;color:#e8ddca;background:transparent;border:0;padding:0;transition:transform .18s ease,color .18s ease}",
  "  html.dark .tw-tabbar .it{color:#e8ddca}",
  "  html body .tw-tabbar{background:rgba(25,23,20,.90)!important;border-color:rgba(195,160,106,.38)!important}",
  "  html.dark body .tw-tabbar{background:rgba(25,23,20,.92)!important;border-color:rgba(195,160,106,.38)!important}",
  "  .tw-tabbar .it svg{width:23px;height:23px;stroke-width:1.8}",
  "  .tw-tabbar .it.on{width:44px;height:44px;color:#17130d;background:linear-gradient(135deg,#ddc294,#a77b40);box-shadow:0 8px 20px -9px rgba(167,123,64,.65)}",
  "  .tw-tabbar .it.on svg{width:23px;height:23px;stroke-width:2}",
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
