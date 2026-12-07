import { createFileRoute } from "@tanstack/react-router";

import { PageHero, SiteLayout } from "@/components/site/Chrome";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy — TapWash" },
      { name: "description", content: "TapWash privacy policy. The full text is being prepared." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const { pick } = useI18n();
  return (
    <SiteLayout>
      <PageHero
        eyebrow={pick("Legal", "قانوني")}
        title={pick("Privacy policy", "سياسة الخصوصية")}
        subtitle={null}
      />
      <section className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
        <div className="panel p-6 sm:p-8">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {pick(
              "This page is under preparation. The full privacy policy will be published here.",
              "هذه الصفحة تحت الإعداد. سيتم نشر سياسة الخصوصية كاملة هنا.",
            )}
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
