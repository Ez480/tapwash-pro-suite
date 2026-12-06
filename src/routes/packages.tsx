import { createFileRoute } from "@tanstack/react-router";
import { PageHero, SiteLayout } from "@/components/site/Chrome";
import { PackageCard, PreviewPackageCards } from "@/components/site/Cards";
import { useI18n } from "@/lib/i18n";
import { usePackages } from "@/lib/data";

export const Route = createFileRoute("/packages")({
  head: () => ({ meta: [{ title: "Membership Packages & Prices — TapWash" }, { name: "description", content: "Compare premium TapWash car care memberships." }] }),
  component: Packages,
});

function Packages() {
  const { t, pick } = useI18n();
  const { data, isLoading } = usePackages();
  const active = (data ?? []).filter((p) => p.status === "active");
  return (
    <SiteLayout>
      <PageHero eyebrow={pick("MEMBERSHIP COLLECTION","مجموعة العضويات")} title={t("featured_packages")} subtitle={pick("A membership for every standard of care. Discover the experience that suits your vehicle and your lifestyle.","عضوية لكل مستوى من العناية. اكتشف التجربة التي تناسب سيارتك وأسلوب حياتك.")}/>
      <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4"><div><p className="classic-eyebrow">{pick("CHOOSE YOUR EXPERIENCE","اختر تجربتك")}</p><h2 className="mt-3 text-2xl font-semibold md:text-3xl">{pick("Membership levels","مستويات العضوية")}</h2></div><span className="text-xs text-muted-foreground">{active.length ? pick("Official available packages","الباقات المتاحة رسمياً") : pick("Visual preview collection","مجموعة تصورية للمعاينة")}</span></div>
        {isLoading ? <p className="text-muted-foreground">{t("loading")}</p> : active.length > 0 && <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">{active.map((p,i)=><PackageCard key={p.id} pkg={p} featured={active.length===3&&i===1}/>)}</div>}
        <div className={active.length ? "mt-14 border-t border-border/70 pt-10" : ""}><p className="classic-eyebrow mb-5">{pick("DESIGN CONCEPTS · PREVIEW ONLY","نماذج تصميمية · للمعاينة فقط")}</p><PreviewPackageCards/></div>
        <div className="classic-package-note mt-12 rounded-2xl p-6 sm:p-8"><h3 className="text-lg font-semibold">{pick("Every membership is personal","كل عضوية مصممة لتجربتك")}</h3><p className="mt-2 max-w-3xl text-sm leading-7 text-muted-foreground">{pick("Your NFC card, keychain or sticker is connected to your account, so your membership activity and remaining washes stay personal and easy to follow.","بطاقة NFC أو الميدالية أو الستيكر مرتبطة بحسابك، لتظل تفاصيل عضويتك وغسلاتك المتبقية خاصة بك وسهلة المتابعة.")}</p></div>
      </section>
    </SiteLayout>
  );
}
