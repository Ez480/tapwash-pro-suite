import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CreditCard, Nfc, Timer } from "lucide-react";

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
      { title: "TapWash — Car Wash Memberships" },
      {
        name: "description",
        content:
          "Choose a TapWash membership, use your NFC card at each wash, and follow your remaining balance from your account.",
      },
      { property: "og:title", content: "TapWash — Car Wash Memberships" },
      {
        property: "og:description",
        content: "Car wash memberships with personal NFC tracking.",
      },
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
      <section className="tw-home-hero relative overflow-hidden border-b border-border/70 bg-background">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-9 px-4 py-10 sm:px-6 md:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:py-20">
          <div className="max-w-xl">
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
              {t("home_title")}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-8 text-muted-foreground md:text-lg">
              {t("home_intro")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/packages">
                  {t("hero_cta")}
                  <ArrowRight className="ms-2 size-4 rtl:rotate-180" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/contact">{t("hero_cta2")}</Link>
              </Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border/70 bg-muted">
            <img
              src={heroCar}
              alt={pick("Car being cleaned by a professional wash team", "سيارة أثناء تنظيفها لدى فريق غسيل سيارات")}
              width={1600}
              height={1200}
              fetchPriority="high"
              className="tw-home-hero-image aspect-[5/4] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 md:py-18">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold md:text-3xl">{t("how_title")}</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{t("how_intro")}</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <article key={step.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-foreground">
                <step.icon className="size-5" />
              </div>
              <p className="mt-5 text-xs font-semibold tabular-nums text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-1 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      {active.length > 0 && (
        <section className="border-y border-border/70 bg-secondary/20">
          <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 md:py-18">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold md:text-3xl">{t("featured_packages")}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{t("home_packages_intro")}</p>
              </div>
              <Button asChild variant="outline">
                <Link to="/packages">{t("view_packages")}</Link>
              </Button>
            </div>
            <div className="mt-8 grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
              {active.slice(0, 3).map((pkg) => (
                <PackageCard key={pkg.id} pkg={pkg} />
              ))}
            </div>
          </div>
        </section>
      )}

      {liveOffers.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 md:py-18">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold md:text-3xl">{t("featured_offers")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t("home_offers_intro")}</p>
            </div>
            <Button asChild variant="ghost">
              <Link to="/offers">{t("view_all_offers")}</Link>
            </Button>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {liveOffers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        </section>
      )}

      <Reviews />

      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 md:pb-20">
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold md:text-2xl">{t("home_contact_title")}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">{t("home_contact_intro")}</p>
          </div>
          <Button asChild size="lg">
            <Link to="/contact">{t("hero_cta2")}</Link>
          </Button>
        </div>
      </section>
      </div>
    </SiteLayout>
  );
}
