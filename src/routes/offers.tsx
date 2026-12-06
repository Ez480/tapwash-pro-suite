import { createFileRoute } from "@tanstack/react-router";
import { PageHero, SiteLayout } from "@/components/site/Chrome";
import { OfferCard, PreviewOfferCards } from "@/components/site/Cards";
import { useI18n } from "@/lib/i18n";
import { useOffers } from "@/lib/data";

export const Route = createFileRoute("/offers")({
  head: () => ({ meta: [{ title: "Current Car Wash Offers — TapWash" }, { name: "description", content: "Exclusive TapWash privileges and premium car care offers." }] }),
  component: Offers,
});

function Offers() {
  const { t, pick } = useI18n();
  const { data, isLoading } = useOffers();
  const todayStr = new Date().toISOString().slice(0, 10);
  const live = (data ?? []).filter((o) => o.status === "active" && (!o.start_date || String(o.start_date).slice(0, 10) <= todayStr) && (!o.end_date || String(o.end_date).slice(0, 10) >= todayStr));
  return (
    <SiteLayout>
      <PageHero eyebrow={pick("TAPWASH PRIVILEGES","امتيازات TapWash")} title={t("featured_offers")} subtitle={pick("A considered collection of privileges, seasonal experiences and member-only extras.","مجموعة مختارة من الامتيازات والتجارب الموسمية والمزايا الخاصة بالأعضاء.")}/>
      <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4"><div><p className="classic-eyebrow">{pick("CURATED FOR MEMBERS","مختارة لأعضاء TapWash")}</p><h2 className="mt-3 text-2xl font-semibold md:text-3xl">{pick("Current privileges","الامتيازات الحالية")}</h2></div><span className="text-xs text-muted-foreground">{live.length ? pick(`${live.length} active offers`, `${live.length} عروض متاحة`) : pick("Preview collection","مجموعة تجريبية للمعاينة")}</span></div>
        {isLoading ? <p className="text-muted-foreground">{t("loading")}</p> : live.length > 0 && <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{live.map((o)=><OfferCard key={o.id} offer={o}/>)}</div>}
        <div className={live.length ? "mt-14 border-t border-border/70 pt-10" : ""}><p className="classic-eyebrow mb-5">{pick("DESIGN CONCEPTS · PREVIEW ONLY","نماذج تصميمية · للمعاينة فقط")}</p><PreviewOfferCards/></div>
      </section>
    </SiteLayout>
  );
}
