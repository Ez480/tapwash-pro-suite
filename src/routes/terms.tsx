import { createFileRoute } from "@tanstack/react-router";

import { PageHero, SiteLayout } from "@/components/site/Chrome";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of use — TapWash" },
      { name: "description", content: "TapWash terms of use. The full text is being prepared." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  const { pick } = useI18n();
  return (
    <SiteLayout>
      <PageHero
        eyebrow={pick("Legal", "قانوني")}
        title={pick("Terms of use", "شروط الاستخدام")}
        subtitle={null}
      />
      <section className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
        <div className="panel p-6 sm:p-8">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {pick(
              "This page is under preparation. The full terms of use will be published here.",
              "هذه الصفحة تحت الإعداد. سيتم نشر شروط الاستخدام كاملة هنا.",
            )}
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
