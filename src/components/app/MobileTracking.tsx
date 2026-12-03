import { Clock3, MapPin, MessageCircle, Phone } from "lucide-react";
import { DeliveryMap } from "@/components/app/DeliveryMap";
import { formatDateTime } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

type TrackOrder = { id: string; latitude?: number | null; longitude?: number | null; address?: string | null; scheduled_at?: string | null; customer_name?: string | null };
type TrackContact = { employee_name: string | null; employee_phone: string | null } | null | undefined;
type DriverPoint = { lat: number; lng: number; updatedAt?: string | null; accuracy?: number | null } | null;

function point(o: TrackOrder) {
  const lat = Number(o.latitude), lng = Number(o.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0 ? { lat, lng } : null;
}

export function MobileTrackMap({ order, driver }: { order: TrackOrder; driver?: DriverPoint }) {
  const { pick } = useI18n();
  const dest = point(order);
  return <div className="mb-5 overflow-hidden rounded-2xl border border-sky-200/50 bg-white/35 shadow-sm backdrop-blur-xl dark:border-sky-300/10 dark:bg-slate-950/25">
    {dest ? <DeliveryMap destination={dest} driver={driver} height="clamp(260px, 38vw, 420px)" /> : <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 bg-white/40 px-6 text-center text-sm text-muted-foreground dark:bg-slate-950/25"><MapPin className="size-6 text-primary" />{pick("The map appears once the order has a saved location.", "الخريطة هتظهر أول ما يكون للطلب موقع محفوظ.")}</div>}
  </div>;
}

export function MobileCourierCard({ order, contact }: { order: TrackOrder; contact: TrackContact }) {
  const { pick } = useI18n();
  const name = contact?.employee_name || null;
  const phone = contact?.employee_phone || null;
  const digits = phone ? phone.replace(/[^0-9]/g, "") : "";
  const initial = (name || "T").trim().slice(0, 1).toUpperCase();
  return <div className="mt-5 rounded-2xl border border-white/55 bg-white/65 p-4 shadow-[0_16px_36px_-24px_rgba(15,23,42,.45)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/35">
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
