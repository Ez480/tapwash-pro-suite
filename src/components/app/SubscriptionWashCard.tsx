import { Droplets } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { shortOrderId } from "@/lib/order-status";

type Stage = { key: string; en: string; ar: string; icon: React.ElementType };
type Wash = { id: string; serial_number?: string | null; title?: string | null; stage?: string | null; scheduled_at?: string | null };

export function SubscriptionWashCard({ wash, stages, normalize }: { wash: Wash; stages: Stage[]; normalize: (s: string | null | undefined) => string }) {
  const { pick } = useI18n();
  const current = normalize(wash.stage);
  const index = Math.max(stages.findIndex((x) => x.key === current), 0);
  const stage = stages[index] ?? stages[0]!;
  return <section className="rounded-3xl border border-white/20 bg-white/10 p-5 shadow-xl backdrop-blur-2xl dark:bg-white/5 sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{pick("Order number", "رقم الطلب")}</p>
        <p className="font-mono text-sm font-bold">{wash.serial_number || shortOrderId(wash.id)}</p>
        <p className="mt-2 flex items-center gap-2 text-lg font-bold"><Droplets className="size-5 shrink-0 text-primary" />{wash.title || pick("Subscription wash", "غسلة من الاشتراك")}</p>
        {wash.scheduled_at ? <p className="mt-1 text-sm text-muted-foreground">{formatDateTime(wash.scheduled_at)}</p> : null}
      </div>
      <Badge className="rounded-full px-3 py-1">{pick(stage.en, stage.ar)}</Badge>
    </div>
    <div className="mt-7 space-y-1">{stages.map((x, i) => {
      const Icon = x.icon, done = i <= index, active = i === index;
      return <div key={x.key} className="flex items-start gap-3">
        <div className="flex w-8 shrink-0 flex-col items-center">
          <div className={"flex size-8 items-center justify-center rounded-full border " + (done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background/50 text-muted-foreground")}><Icon className="size-4" /></div>
          {i < stages.length - 1 && <div className={"my-1 h-8 w-px " + (i < index ? "bg-primary" : "bg-border")} />}
        </div>
        <div className={"pb-5 " + (active ? "font-bold" : done ? "text-foreground" : "text-muted-foreground")}>
          <p>{pick(x.en, x.ar)}</p>
          {active && <p className="mt-1 text-xs font-normal text-primary">{pick("Current status", "الحالة الحالية")}</p>}
        </div>
      </div>;
    })}</div>
  </section>;
}
