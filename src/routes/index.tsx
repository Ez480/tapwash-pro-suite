import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CreditCard, Nfc, Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/site/Chrome";
import { OfferCard, PackageCard } from "@/components/site/Cards";
import { useI18n } from "@/lib/i18n";
import { useOffers, usePackages } from "@/lib/data";
import { Reviews } from "@/components/site/Reviews";
import heroCar from "@/assets/hero-car.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TapWash — Premium Car Care Memberships" },
      {
        name: "description",
        content: "A considered car-care experience, with TapWash memberships and personal NFC wash tracking.",
      },
      { property: "og:title", content: "TapWash — Premium Car Care" },
      { property: "og:description", content: "Premium car care, made effortless with TapWash." },
    ],
  }),
  component: Home,
});

function Home() {
  const { t, pick } = useI18n();
  const { data: packages } = usePackages();
  const { data: offers } = useOffers();

  const active = (packages ?? []).filter((p) => p.status === "active");
  const todayStr = new Date().toISOString().slice(0, 10);
  const liveOffers = (offers ?? [])
    .filter(
      (o) =>
        o.status === "active" &&
        (!o.start_date || String(o.start_date).slice(0, 10) <= todayStr) &&
        (!o.end_date || String(o.end_date).slice(0, 10) >= todayStr),
    )
    .slice(0, 3);

  const steps = [
    { icon: CreditCard, title: t("how_1_t"), description: t("how_1_d") },
    { icon: Nfc, title: t("how_2_t"), description: t("how_2_d") },
    { icon: Timer, title: t("how_3_t"), description: t("how_3_d") },
  ];

  return (
    <SiteLayout>
      <div className="tw-home-page">
        <section className="tw-home-hero relative overflow-hidden">
          <div className="tw-home-hero-stage">
            <img
              src={heroCar}
              alt={pick("A premium vehicle receiving professional car care", "سيارة فاخرة أثناء تلقي عناية احترافية")}
              width={1600}
              height={1200}
              fetchPriority="high"
              className="tw-home-hero-image"
            />
            <div className="tw-home-hero-shade" />
            <div className="tw-home-hero-content mx-auto w-full max-w-7xl px-5 sm:px-8">
              <div className="tw-home-copy">
                <p className="tw-home-eyebrow"><span />{t("home_eyebrow")}</p>
                <h1>{t("home_title")}</h1>
                <p className="tw-home-lead">{t("home_intro")}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button asChild size="lg" className="tw-home-primary-cta">
                    <Link to="/packages">
                      {t("hero_cta")}
                      <ArrowUpRight className="ms-2 size-4 rtl:rotate-[-90deg]" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="tw-home-secondary-cta">
                    <Link to="/contact">{t("hero_cta2")}</Link>
                  </Button>
                </div>
              </div>
              <div className="tw-home-hero-note">
                <span className="tw-home-note-rule" />
                <span>{t("home_hero_note")}</span>
              </div>
            </div>
            <div className="tw-home-image-caption">
              <span>TAPWASH</span><span>{t("home_image_caption")}</span>
            </div>
          </div>
          <div className="tw-home-under-hero mx-auto grid w-full max-w-7xl gap-5 px-5 py-7 sm:grid-cols-3 sm:px-8">
            <div><span>01</span><p>{t("home_pillar_1")}</p></div>
            <div><span>02</span><p>{t("home_pillar_2")}</p></div>
            <div><span>03</span><p>{t("home_pillar_3")}</p></div>
          </div>
        </section>

        <section className="tw-home-process mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-24">
          <div className="tw-home-section-heading">
            <p className="tw-home-eyebrow"><span />{t("home_process_kicker")}</p>
            <h2>{t("how_title")}</h2>
            <p>{t("how_intro")}</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <article key={step.title} className="tw-home-step">
                <div className="tw-home-step-top">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <step.icon className="size-5" strokeWidth={1.5} />
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        {active.length > 0 && (
          <section className="tw-home-catalog">
            <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-24">
              <div className="tw-home-section-heading tw-home-section-heading-row">
                <div>
                  <p className="tw-home-eyebrow"><span />{t("home_memberships_kicker")}</p>
                  <h2>{t("featured_packages")}</h2>
                  <p>{t("home_packages_intro")}</p>
                </div>
                <Button asChild variant="outline" className="tw-home-outline-link">
                  <Link to="/packages">{t("view_packages")}</Link>
                </Button>
              </div>
              <div className="mt-10 grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
                {active.slice(0, 3).map((pkg) => <PackageCard key={pkg.id} pkg={pkg} />)}
              </div>
            </div>
          </section>
        )}

        {liveOffers.length > 0 && (
          <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-24">
            <div className="tw-home-section-heading tw-home-section-heading-row">
              <div>
                <p className="tw-home-eyebrow"><span />{t("home_offers_kicker")}</p>
                <h2>{t("featured_offers")}</h2>
                <p>{t("home_offers_intro")}</p>
              </div>
              <Button asChild variant="ghost" className="tw-home-outline-link">
                <Link to="/offers">{t("view_all_offers")}</Link>
              </Button>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {liveOffers.map((offer) => <OfferCard key={offer.id} offer={offer} />)}
            </div>
          </section>
        )}

        <div className="tw-home-reviews"><Reviews /></div>

        <section className="mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8 md:pb-24">
          <div className="tw-home-contact">
            <div>
              <p className="tw-home-eyebrow"><span />TAPWASH</p>
              <h2>{t("home_contact_title")}</h2>
              <p>{t("home_contact_intro")}</p>
            </div>
            <Button asChild size="lg" className="tw-home-primary-cta">
              <Link to="/contact">{t("hero_cta2")}</Link>
            </Button>
          </div>
        </section>
      </div>
    </SiteLayout>
  );
}
