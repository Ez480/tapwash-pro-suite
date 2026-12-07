import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight, Droplets, Facebook, Instagram, Mail, MessageCircle, Tag } from "lucide-react";

import { LanguageToggle, ThemeToggle } from "@/components/site/Chrome";
import { useI18n } from "@/lib/i18n";
import { useOffers, usePackages, useSettings } from "@/lib/data";
import { useSession } from "@/lib/auth";
import { formatNumber } from "@/lib/format";
import { MobileMenuTab } from "@/components/site/MobileMenuTab";
const heroCar = "/hero-home-option1.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TapWash — Car wash & care packages in Cairo & Giza" },
      {
        name: "description",
        content:
          "TapWash is a car wash and car care membership in Cairo and Giza. Monthly packages, simple booking, and an NFC membership card.",
      },
      { property: "og:title", content: "TapWash — Car wash & care packages in Cairo & Giza" },
      { property: "og:description", content: "Car wash and care in Cairo and Giza. Monthly packages and an NFC membership." },
    ],
  }),
  component: Home,
});

const navLinks = [
  { to: "/", key: "nav_home" },
  { to: "/services", key: "nav_services" },
  { to: "/packages", key: "nav_packages" },
  { to: "/offers", key: "nav_offers" },
  { to: "/about", key: "nav_about" },
  { to: "/contact", key: "nav_contact" },
] as const;

function Home() {
  const { t, pick } = useI18n();
  const { user } = useSession();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: packages } = usePackages();
  const { data: offers } = useOffers();
  const { data: siteSettings } = useSettings();
  const footAddress = pick(siteSettings?.address_en ?? "", siteSettings?.address_ar ?? "");
  const footWaDigits = String(siteSettings?.whatsapp || siteSettings?.phone || "").replace(/\D/g, "");

  const active = (packages ?? []).filter((p) => p.status === "active").slice(0, 3);
  const todayStr = new Date().toISOString().slice(0, 10);
  const liveOffers = (offers ?? [])
    .filter(
      (o) =>
        o.status === "active" &&
        (!o.start_date || String(o.start_date).slice(0, 10) <= todayStr) &&
        (!o.end_date || String(o.end_date).slice(0, 10) >= todayStr),
    )
    .slice(0, 3);

  return (
    <div className="lux">
      <header className="lux-head">
        <div className="lux-head-in">
          <Link to="/" className="lux-brand" aria-label="TapWash">
            <img src="/icons/tapwash-logo.svg" alt="" />
            <span className="lux-wordmark">TapWash</span>
          </Link>
          <nav className="lux-nav">
            {navLinks.map((l) => (
              <Link key={l.to} to={l.to} className={pathname === l.to ? "on" : ""}>
                {t(l.key)}
              </Link>
            ))}
          </nav>
          <div className="lux-tools">
            <LanguageToggle />
            <ThemeToggle />
            <Link to={user ? "/dashboard" : "/login"} className="lux-head-cta">
              {user ? t("nav_dashboard") : t("sign_in")}
            </Link>
          </div>
        </div>
        <MobileMenuTab />
      </header>

      <section className="lux-hero">
        <div className="lux-hero-photo" aria-hidden="true">
          <div className="lux-ph-inner">
            <img src={heroCar} alt="" width={1800} height={2060} fetchPriority="high" />
          </div>
          <span className="lux-vig" />
        </div>
        <div className="lux-ghost" aria-hidden="true">
          {t("lux_ghost")}
        </div>
        <div className="lux-hero-in">
          <div className="lux-hero-type">
            <p className="lux-eyebrow">{t("lux_eyebrow")}</p>
            <h1>
              <span className="lux-l1">{t("lux_h1_a")}</span>
              <span className="lux-l2">
                {t("lux_h1_b")}
                <em>{t("lux_h1_em")}</em>
                {t("lux_h1_c")}
              </span>
            </h1>
            <div className="lux-ctas">
              <Link to="/packages" className="lux-pill">
                {t("lux_cta1")}
                <ChevronRight aria-hidden="true" />
              </Link>
              <Link to="/contact" className="lux-ghost-btn">
                {t("lux_cta2")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {active.length > 0 && (
        <section className="lux-sec">
          <div className="lux-sec-head">
            <p className="lux-eyebrow">{t("lux_pkg_eyebrow")}</p>
            <h2 className="lux-sec-h">{t("lux_pkg_title")}</h2>
          </div>
          <div className="lux-grid">
            {active.map((pkg) => (
              <article key={pkg.id} className="lux-card">
                <div className="lux-card-in">
                  <div className="lux-card-head">
                    <span className="lux-badge-ico">
                      <Droplets aria-hidden="true" />
                    </span>
                    <h3>{pick(pkg.title_en, pkg.title_ar)}</h3>
                  </div>
                  <div className="lux-card-foot">
                    <div className="lux-price">
                      <b>{formatNumber(pkg.price, { maximumFractionDigits: 0 })}</b>
                      <span className="cur">{t("egp")}</span>
                      <span className="per">{t("currency_month")}</span>
                    </div>
                    <Link to="/packages" className="lux-pill">
                      {t("lux_subscribe")}
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {liveOffers.length > 0 && (
        <section className="lux-sec">
          <div className="lux-sec-head">
            <p className="lux-eyebrow">{t("lux_offers_eyebrow")}</p>
            <h2 className="lux-sec-h">{t("lux_offers_title")}</h2>
          </div>
          <div className="lux-grid">
            {liveOffers.map((offer) => (
              <article key={offer.id} className="lux-card">
                <div className="lux-card-in">
                  <div className="lux-card-head">
                    <span className="lux-badge-ico">
                      <Tag aria-hidden="true" />
                    </span>
                    <h3>{pick(offer.title_en, offer.title_ar)}</h3>
                  </div>
                  <div className="lux-card-foot">
                    <div className="lux-price">
                      {offer.new_price != null && <b>{formatNumber(offer.new_price, { maximumFractionDigits: 0 })}</b>}
                      <span className="cur">{t("egp")}</span>
                      {offer.old_price != null && <s>{formatNumber(offer.old_price, { maximumFractionDigits: 0 })}</s>}
                    </div>
                    <Link to="/offers" className="lux-b-link">
                      {t("lux_view_offer")}
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <footer className="lux-foot">
        <div className="lux-foot-in">
          <div className="lux-foot-cols">
            <div className="lux-foot-col">
              <span className="lux-foot-brand">
                <img src="/icons/tapwash-logo.svg" alt="" />
                TapWash
              </span>
              <span>{t("lux_foot_tag")}</span>
            </div>
            <div className="lux-foot-col">
              <p className="lux-foot-h">{pick("Contact", "تواصل معنا")}</p>
              {siteSettings?.phone ? <a href={`tel:${siteSettings.phone}`} dir="ltr">{siteSettings.phone}</a> : <span className="lux-foot-missing">{pick("Phone not set", "رقم الهاتف غير مضبوط")}</span>}
              {siteSettings?.email ? <a href={`mailto:${siteSettings.email}`} dir="ltr">{siteSettings.email}</a> : null}
              {footAddress ? <span>{footAddress}</span> : <span className="lux-foot-missing">{pick("Address not set", "العنوان غير مضبوط")}</span>}
              <div className="lux-foot-social">
                {footWaDigits
                  ? <a href={`https://wa.me/${footWaDigits}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" title="WhatsApp"><MessageCircle size={16} strokeWidth={2} /></a>
                  : <span className="lux-foot-social-off" role="img" aria-label={pick("WhatsApp is not set yet", "واتساب غير مضبوط بعد")} title={pick("WhatsApp is not set yet", "واتساب غير مضبوط بعد")}><MessageCircle size={16} strokeWidth={2} /></span>}
                {siteSettings?.facebook_url
                  ? <a href={siteSettings.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook" title="Facebook"><Facebook size={16} strokeWidth={2} /></a>
                  : <span className="lux-foot-social-off" role="img" aria-label={pick("Facebook is not set yet", "فيسبوك غير مضبوط بعد")} title={pick("Facebook is not set yet", "فيسبوك غير مضبوط بعد")}><Facebook size={16} strokeWidth={2} /></span>}
                {siteSettings?.instagram_url
                  ? <a href={siteSettings.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram"><Instagram size={16} strokeWidth={2} /></a>
                  : <span className="lux-foot-social-off" role="img" aria-label={pick("Instagram is not set yet", "إنستجرام غير مضبوط بعد")} title={pick("Instagram is not set yet", "إنستجرام غير مضبوط بعد")}><Instagram size={16} strokeWidth={2} /></span>}
                {siteSettings?.email
                  ? <a href={`mailto:${siteSettings.email}`} aria-label="Gmail" title="Gmail"><Mail size={16} strokeWidth={2} /></a>
                  : <span className="lux-foot-social-off" role="img" aria-label={pick("Email is not set yet", "البريد غير مضبوط بعد")} title={pick("Email is not set yet", "البريد غير مضبوط بعد")}><Mail size={16} strokeWidth={2} /></span>}
              </div>
            </div>
            <div className="lux-foot-col">
              <p className="lux-foot-h">{pick("Explore", "تصفح")}</p>
              <Link to="/packages">{t("nav_packages")}</Link>
              <Link to="/offers">{t("nav_offers")}</Link>
              <Link to="/contact">{pick("Request an NFC card", "اطلب كارت NFC")}</Link>
            </div>
            <div className="lux-foot-col">
              <p className="lux-foot-h">{pick("Legal", "قانوني")}</p>
              <Link to="/privacy">{pick("Privacy policy", "سياسة الخصوصية")}</Link>
              <Link to="/terms">{pick("Terms of use", "شروط الاستخدام")}</Link>
            </div>
          </div>
          <div className="lux-foot-base"><span>© {new Date().getFullYear()} TapWash</span></div>
        </div>
      </footer>
    </div>
  );
}
