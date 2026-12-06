import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { House, Tag, Package, Wrench, Phone, Info, ArrowRight, Share2 } from "lucide-react";
import { toast } from "sonner";

import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/auth";

const LINKS = [
  { to: "/", key: "nav_home", icon: House },
  { to: "/offers", key: "nav_offers", icon: Tag },
  { to: "/packages", key: "nav_packages", icon: Package },
  { to: "/services", key: "nav_services", icon: Wrench },
  { to: "/contact", key: "nav_contact", icon: Phone },
  { to: "/about", key: "nav_about", icon: Info },
] as const;

export function MobileMenuTab() {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const { user } = useSession();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const shareSite = async () => {
    const url = `${window.location.origin}/`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: "TapWash", text: t("menu_share"), url });
        setOpen(false);
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("menu_share_copied"));
      setOpen(false);
    } catch {
      toast.error(url);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Menu" className="tw-menu-tab">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h10" />
          </svg>
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="public-menu-glass tw-menu-panel isolate flex flex-col overflow-hidden border-0 p-5 shadow-lg">
        <div className="tw-menu-brand">
          <img src="/icons/tapwash-logo.svg" alt="TapWash" width={44} height={44} />
          <span>TapWash</span>
          <SheetClose asChild>
            <button type="button" aria-label="رجوع" className="tw-menu-back">
              <ArrowRight className="size-5 ltr:rotate-180" />
            </button>
          </SheetClose>
        </div>
        <nav className="tw-menu-nav">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={pathname === l.to ? "tw-menu-row is-active" : "tw-menu-row"}>
              <span>{t(l.key)}</span>
              <l.icon aria-hidden="true" className="tw-menu-ico" />
            </Link>
          ))}
          <button type="button" onClick={shareSite} className="tw-menu-row tw-menu-share">
            <span>{t("menu_share")}</span>
            <Share2 aria-hidden="true" className="tw-menu-ico" />
          </button>
        </nav>
        <Link to={user ? "/dashboard" : "/login"} onClick={() => setOpen(false)} className="tw-menu-cta">
          {user ? t("nav_dashboard") : t("nav_login")}
        </Link>
      </SheetContent>
    </Sheet>
  );
}
