import { Clock3, MapPin, MessageCircle, Phone } from "lucide-react";
import { DeliveryMap } from "@/components/app/DeliveryMap";
import { formatDateTime } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

type TrackOrder = { id: string; latitude?: number | null; longitude?: number | null; address?: string | null; scheduled_at?: string | null; customer_name?: string | null };
type TrackContact = { employee_name: string | null; employee_phone: string | null } | null | undefined;

function point(o: TrackOrder) {
  const lat = Number(o.latitude), lng = Number(o.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0 ? { lat, lng } : null;
}

export function MobileTrackMap({ order }: { order: TrackOrder }) {
  const { pick } = useI18n();
  const dest = point(order);
  return <div className="sm:hidden -mx-5 -mt-5 mb-5 overflow-hidden rounded-t-3xl border-b border-white/40">
    {dest ? <DeliveryMap destination={dest} height="300px" /> : <div className="flex h-[220px] flex-col items-center justify-center gap-2 bg-white/40 px-6 text-center text-sm text-muted-foreground"><MapPin className="size-6 text-primary" />{pick("The map appears once the order has a saved location.", "الخريطة هتظهر أول ما يكون للطلب موقع محفوظ.")}</div>}
  </div>;
}

export function MobileCourierCard({ order, contact }: { order: TrackOrder; contact: TrackContact }) {
  const { pick } = useI18n();
  const name = contact?.employee_name || null;
  const phone = contact?.employee_phone || null;
  const digits = phone ? phone.replace(/[^0-9]/g, "") : "";
  const initial = (name || "T").trim().slice(0, 1).toUpperCase();
  return <div className="sm:hidden mt-5 rounded-3xl border border-white/55 bg-white/70 p-4 shadow-[0_16px_36px_-24px_rgba(15,23,42,.55)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06]">
    <p className="mb-3 text-sm font-bold">{pick("Courier details", "بيانات الدليفري")}</p>
    <div className="flex items-center gap-3">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 text-base font-bold text-white shadow-[0_10px_22px_-10px_rgba(37,99,235,.7)]">{initial}</div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-bold">{name || pick("TapWash courier", "دليفري TapWash")}</p>
        <p className="text-xs text-muted-foreground">{phone || pick("Number appears once assigned", "الرقم هيظهر أول ما يتم التعيين")}</p>
      </div>
      {phone ? <div className="flex shrink-0 items-center gap-2">
        <a href={"tel:" + phone} aria-label={pick("Call the courier", "اتصل بالدليفري")} className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"><Phone className="size-4" /></a>
        <a href={"https://wa.me/" + digits} target="_blank" rel="noreferrer" aria-label={pick("Message the courier", "راسل الدليفري")} className="flex size-10 items-center justify-center rounded-full border border-primary/30 bg-white/80 text-primary shadow-sm dark:bg-white/10"><MessageCircle className="size-4" /></a>
      </div> : null}
    </div>
    <div className="mt-4 space-y-2 border-t border-border/60 pt-3 text-sm">
      <div className="flex items-start gap-2"><Clock3 className="mt-0.5 size-4 shrink-0 text-primary" /><div className="min-w-0"><p className="text-xs text-muted-foreground">{pick("Delivery time", "وقت التسليم")}</p><p className="font-semibold">{order.scheduled_at ? formatDateTime(order.scheduled_at) : pick("Not set yet", "لسه متحددش")}</p></div></div>
      <div className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" /><div className="min-w-0"><p className="text-xs text-muted-foreground">{pick("Your address", "عنوانك")}</p><p className="font-semibold">{order.address || pick("Not set yet", "لسه متحددش")}</p></div></div>
    </div>
  </div>;
}

export function MobileOrderTimes({ expected, pickup }: { expected?: string | null; pickup?: string | null }) {
  const { pick } = useI18n();
  const dash = "—";
  return <div className="order-3 sm:hidden mt-5 rounded-3xl border border-white/55 bg-white/70 p-4 shadow-[0_16px_36px_-24px_rgba(15,23,42,.55)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06]">
    <div className="space-y-2 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">{pick("Expected delivery time", "الوقت المتوقع للتسليم")}</span>
        <span className="font-semibold">{expected || dash}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">{pick("Courier pickup time", "وقت استلام الدليفري للطلب")}</span>
        <span className="font-semibold">{pickup || dash}</span>
      </div>
    </div>
  </div>;
}

type TrackStage = { key: string; en: string; ar: string };

export function MobileTrackLine({ stages, index, pick }: { stages: TrackStage[]; index: number; pick: (en: string, ar: string) => string }) {
  const cur = stages[Math.max(0, Math.min(index, stages.length - 1))];
  const list: TrackStage[] = [];
  for (const s of [stages[0], cur, stages[stages.length - 1]]) if (s && !list.some((x) => x.key === s.key)) list.push(s);
  return <div className="order-4 sm:hidden relative mt-5 flex items-start justify-between">
    <div className="absolute inset-x-8 top-[5px] h-px bg-border" />
    {list.map((s) => {
      const isCur = s.key === cur.key;
      const done = stages.findIndex((x) => x.key === s.key) <= index;
      return <div key={s.key} className="relative z-10 flex flex-1 flex-col items-center gap-2">
        <span className={`size-2.5 rounded-full ring-2 ring-white ${isCur ? "bg-emerald-500 shadow-[0_0_0_4px_rgba(34,197,94,.18)]" : done ? "bg-primary" : "bg-muted-foreground/30"}`} />
        <span className={`px-1 text-center text-[10px] leading-tight ${isCur || done ? "font-bold text-foreground" : "text-muted-foreground"}`}>{pick(s.en, s.ar)}</span>
      </div>;
    })}
  </div>;
}
