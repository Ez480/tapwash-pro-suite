import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CreditCard, Nfc, ShieldCheck, Star, Timer, BadgeCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/site/Chrome";
import { OfferCard, PackageCard, PreviewOfferCards, PreviewPackageCards } from "@/components/site/Cards";
import { useI18n } from "@/lib/i18n";
import { useOffers, usePackages, usePage } from "@/lib/data";
import { Reviews } from "@/components/site/Reviews";
import heroCar from "@/assets/hero-car.jpg";
import nfcKit from "@/assets/nfc-kit.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TapWash — NFC Car Wash Memberships in Cairo" },
      { name: "description", content: "Premium NFC car care memberships across Cairo and Giza." },
      { property: "og:title", content: "TapWash — NFC Car Wash Memberships in Cairo" },
      { property: "og:description", content: "Premium NFC car care memberships with real-time wash tracking." },
    ],
  }),
  component: Home,
});

function Home() {
  const { t, pick } = useI18n();
  const { data: page } = usePage("home");
  const { data: packages } = usePackages();
  const { data: offers } = useOffers();
  const active = (packages ?? []).filter((p) => p.status === "active");
  const todayStr = new Date().toISOString().slice(0, 10);
  const liveOffers = (offers ?? []).filter((o) => o.status === "active" && (!o.start_date || String(o.start_date).slice(0, 10) <= todayStr) && (!o.end_date || String(o.end_date).slice(0, 10) >= todayStr)).slice(0, 3);
  const steps = [
    { icon: CreditCard, n: "01", title: t("how_1_t"), description: t("how_1_d") },
    { icon: Nfc, n: "02", title: t("how_2_t"), description: t("how_2_d") },
    { icon: Timer, n: "03", title: t("how_3_t"), description: t("how_3_d") },
  ];

  return (
    <SiteLayout>
      <section className="classic-hero relative isolate min-h-[620px] overflow-hidden md:min-h-[700px]">
        <img src={heroCar} alt={pick("Luxury black car in a premium detailing studio", "سيارة فاخرة سوداء داخل استوديو عناية راقٍ")} className="classic-hero-image absolute inset-0 h-full w-full object-cover" fetchPriority="high" />
        <div className="classic-hero-shade absolute inset-0" />
        <div className="relative mx-auto flex min-h-[620px] w-full max-w-[1440px] items-center px-5 py-20 sm:px-8 md:min-h-[700px] lg:px-16">
          <div className="max-w-2xl text-white">
            <p className="mb-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[.34em] text-[#e1c18d]"><span className="h-px w-10 bg-[#c4a16b]"/>{pick("THE ART OF CAR CARE","فن العناية بالسيارات")}</p>
            <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-tight md:text-7xl">TapWash<span className="text-[#d2b17b]">.</span></h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-white/78 md:text-xl">{page ? pick(page.subtitle_en, page.subtitle_ar) : pick("A more considered way to care for your car.", "أسلوب أكثر رقياً للعناية بسيارتك.")}</p>
            <p className="mt-4 max-w-lg text-sm leading-7 text-white/60">{page ? pick(page.content_en, page.content_ar) : pick("Premium memberships, effortless NFC access and a service experience designed around you.", "عضويات مميزة، دخول سهل بتقنية NFC، وتجربة خدمة مصممة حول احتياجاتك.")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" className="classic-gold-button h-12 rounded-full px-7"><Link to="/packages">{t("hero_cta")} <ArrowRight className="ms-2 size-4 rtl:rotate-180"/></Link></Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full border-white/35 bg-white/5 px-7 text-white hover:bg-white/15 hover:text-white"><Link to="/services">{t("nav_services")}</Link></Button>
            </div>
            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/20 pt-6 text-xs tracking-wide text-white/70">
              <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-[#d2b17b]"/>{pick("Premium care standards","معايير عناية مميزة")}</span>
              <span className="flex items-center gap-2"><Star className="size-4 text-[#d2b17b]"/>4.9 / 5</span>
              <span className="flex items-center gap-2"><Nfc className="size-4 text-[#d2b17b]"/>NFC membership</span>
            </div>
          </div>
        </div>
        <div className="classic-hero-caption absolute bottom-7 end-5 hidden items-center gap-4 rounded-2xl border border-white/20 bg-black/35 p-3 text-white backdrop-blur-xl sm:flex md:end-10">
          <img src={nfcKit} alt="TapWash NFC membership kit" className="size-16 rounded-xl object-cover"/>
          <div><p className="text-[10px] uppercase tracking-[.22em] text-[#d2b17b]">MEMBERSHIP KIT</p><p className="mt-1 text-sm font-semibold">{pick("Your access. Your convenience.","عضويتك. راحتك.")}</p></div>
        </div>
      </section>

      <section className="classic-trust-strip border-b">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-5 py-7 sm:px-8 md:grid-cols-4">
          {[
            {icon:BadgeCheck,title:pick("Premium standards","جودة مميزة"),sub:pick("Care in every detail","اهتمام بكل تفصيلة")},
            {icon:Nfc,title:pick("Tap & go","المس وانطلق"),sub:pick("NFC-powered membership","عضوية بتقنية NFC")},
            {icon:Timer,title:pick("Time well spent","وقتك ثمين"),sub:pick("Simple booking experience","حجز سهل وسريع")},
            {icon:ShieldCheck,title:pick("Made for you","مصممة لك"),sub:pick("A personal service journey","تجربة خدمة شخصية")},
          ].map((item)=> <div key={item.title} className="flex items-center gap-3"><item.icon className="size-5 shrink-0 text-primary"/><div><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted-foreground">{item.sub}</p></div></div>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-28">
        <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="classic-eyebrow">{pick("THE TAPWASH EXPERIENCE","تجربة TapWash")}</p><h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight md:text-5xl">{t("how_title")}</h2></div>
          <p className="max-w-md text-sm leading-7 text-muted-foreground">{pick("A seamless membership journey, from your first tap to the final finish.","رحلة عضوية سهلة ومتكاملة، من أول لمسة حتى استلام سيارتك.")}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">{steps.map((s)=><article key={s.n} className="classic-step-card group relative overflow-hidden rounded-2xl p-7 md:p-8"><div className="flex items-center justify-between"><span className="font-display text-xs tracking-[.25em] text-primary">{s.n}</span><s.icon className="size-6 text-primary"/></div><h3 className="mt-10 text-xl font-semibold">{s.title}</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">{s.description}</p><div className="mt-8 h-px w-full bg-gradient-to-r from-primary/60 to-transparent"/></article>)}</div>
      </section>

      <section className="classic-section-band">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-28">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-5"><div><p className="classic-eyebrow">{pick("MEMBERSHIP COLLECTION","مجموعة العضويات")}</p><h2 className="mt-3 text-3xl font-semibold md:text-5xl">{t("featured_packages")}</h2><p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">{pick("Choose the level of care that fits your lifestyle.","اختر مستوى العناية الذي يناسب أسلوب حياتك.")}</p></div><Button asChild variant="outline" className="rounded-full border-primary/40"><Link to="/packages">{pick("Explore all packages","استكشف كل الباقات")} <ArrowRight className="ms-2 size-4 rtl:rotate-180"/></Link></Button></div>
          {active.length > 0 && <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{active.slice(0,3).map((p,i)=><PackageCard key={p.id} pkg={p} featured={i===1}/>)}</div>}
          <div className={active.length ? "mt-12 border-t border-border/70 pt-10" : ""}><p className="classic-eyebrow mb-5">{pick("DESIGN CONCEPTS · PREVIEW ONLY","نماذج تصميمية · للمعاينة فقط")}</p><PreviewPackageCards/></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-28">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-5"><div><p className="classic-eyebrow">{pick("SELECTED PRIVILEGES","امتيازات مختارة")}</p><h2 className="mt-3 text-3xl font-semibold md:text-5xl">{t("featured_offers")}</h2><p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">{pick("Thoughtful extras and limited privileges for TapWash members.","مزايا إضافية وامتيازات محدودة لأعضاء TapWash.")}</p></div><Button asChild variant="ghost"><Link to="/offers">{t("view_all_offers")} <ArrowRight className="ms-2 size-4 rtl:rotate-180"/></Link></Button></div>
        {liveOffers.length > 0 && <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{liveOffers.map(o=><OfferCard key={o.id} offer={o}/>)}</div>}
        <div className={liveOffers.length ? "mt-12 border-t border-border/70 pt-10" : ""}><p className="classic-eyebrow mb-5">{pick("DESIGN CONCEPTS · PREVIEW ONLY","نماذج تصميمية · للمعاينة فقط")}</p><PreviewOfferCards/></div>
      </section>

      <section className="classic-membership-feature mx-auto my-8 grid max-w-7xl overflow-hidden rounded-[2rem] md:grid-cols-[.9fr_1.1fr]">
        <div className="flex flex-col justify-center p-8 sm:p-12 md:p-16"><p className="classic-eyebrow">{pick("YOUR MEMBERSHIP, REIMAGINED","عضويتك بشكل مختلف")}</p><h2 className="mt-4 text-3xl font-semibold leading-tight md:text-4xl">{pick("One tap. A more personal car-care experience.","لمسة واحدة. وتجربة عناية أكثر خصوصية.")}</h2><p className="mt-5 text-sm leading-7 text-muted-foreground">{pick("Your NFC card connects your membership to your own service history, remaining washes and current requests.","بطاقة NFC تربط عضويتك بسجل خدماتك وغسلاتك المتبقية وطلباتك الحالية.")}</p><Button asChild className="classic-gold-button mt-8 w-fit rounded-full px-7"><Link to="/login">{pick("Explore your membership","اكتشف عضويتك")}</Link></Button></div>
        <div className="relative min-h-[280px]"><img src={nfcKit} alt="TapWash NFC membership card and keychain" className="absolute inset-0 h-full w-full object-cover"/><div className="absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-black/10"/></div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8"><Reviews/></div>

      <section className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8">
        <div className="classic-final-cta flex flex-col gap-7 rounded-[2rem] p-8 sm:p-12 md:flex-row md:items-center md:justify-between"><div><p className="classic-eyebrow">{pick("THE NEXT LEVEL OF CAR CARE","المستوى التالي من العناية")}</p><h2 className="mt-3 text-3xl font-semibold md:text-4xl">{t("cta_title")}</h2><p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">{t("cta_sub")}</p></div><Button asChild size="lg" className="classic-gold-button h-12 rounded-full px-8"><Link to="/login">{t("get_started")}</Link></Button></div>
      </section>
    </SiteLayout>
  );
}
