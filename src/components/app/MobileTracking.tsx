import { useEffect, useRef } from "react";
import { CarFront, Check, Flag, MapPin, MessageCircle, Phone } from "lucide-react";
import { TrackMapGL } from "@/components/app/TrackMapGL";
import { formatDateTime } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

type TrackOrder = { id: string; latitude?: number | null; longitude?: number | null; address?: string | null; scheduled_at?: string | null; customer_name?: string | null; amount?: number | null; payment_method?: string | null; payment_status?: string | null };
type TrackContact = { employee_name: string | null; employee_phone: string | null } | null | undefined;

function point(o: TrackOrder) {
  const lat = Number(o.latitude), lng = Number(o.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0 ? { lat, lng } : null;
}

export function MobileTrackMap({ order }: { order: TrackOrder }) {
  const { pick } = useI18n();
  const dest = point(order);
  return <div className="tw-track-map-box sm:hidden">
    {dest ? <TrackMapGL orderId={order.id} destination={dest} /> : <div className="flex h-full flex-col items-center justify-center gap-2 bg-white/40 px-6 text-center text-sm text-muted-foreground"><MapPin className="size-6 text-primary" />{pick("The map appears once the order has a saved location.", "الخريطة هتظهر أول ما يكون للطلب موقع محفوظ.")}</div>}
  </div>;
}

export function MobileCourierCard({ order, contact }: { order: TrackOrder; contact: TrackContact }) {
  const { pick } = useI18n();
  const name = contact?.employee_name || null;
  const phone = contact?.employee_phone || null;
  const digits = phone ? phone.replace(/[^0-9]/g, "") : "";
  const initial = (name || "T").trim().slice(0, 1).toUpperCase();
  return <div className="tw-track-card sm:hidden mt-3">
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

  </div>;
}

export function MobileOrderTimes({ arrival, expected }: { arrival?: string | null; expected?: string | null }) {
  const { pick } = useI18n();
  const dash = "—";
  return <div className="tw-track-card order-5 sm:hidden mt-3">
    <div className="space-y-2 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">{pick("Expected arrival time", "الوقت المتوقع للوصول")}</span>
        <span className="font-semibold">{arrival || dash}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">{pick("Expected delivery time", "الوقت المتوقع للتسليم")}</span>
        <span className="font-semibold">{expected || dash}</span>
      </div>
    </div>
  </div>;
}

type TrackStage = { key: string; en: string; ar: string };

export function MobileTrackLine({ stages, index, pick, showOnDesktop = false }: { stages: TrackStage[]; index: number; pick: (en: string, ar: string) => string; showOnDesktop?: boolean }) {
  const cur = stages[Math.max(0, Math.min(index, stages.length - 1))];
  const list: TrackStage[] = [];
  for (const s of [stages[0], cur, stages[stages.length - 1]]) if (s && !list.some((x) => x.key === s.key)) list.push(s);
  return <div className={"tw-customer-trackline " + (showOnDesktop ? "" : "order-4 sm:hidden ") + "relative mt-4 flex items-start justify-between"}>
    <div className="absolute inset-x-8 top-[5px] h-px bg-border" />
    {list.map((s, stageIndex) => {
      const isCur = s.key === cur.key;
      const StageIcon = stageIndex === 0 ? Check : stageIndex === 1 ? CarFront : Flag;
      const done = stages.findIndex((x) => x.key === s.key) <= index;
      return <div key={s.key} className="relative z-10 flex flex-1 flex-col items-center gap-2">
        <span className={`size-2.5 rounded-full ring-2 ring-white ${isCur ? "bg-emerald-500 shadow-[0_0_0_4px_rgba(34,197,94,.18)]" : done ? "bg-primary" : "bg-muted-foreground/30"}`}><StageIcon className="size-5" /></span>
        <span className={`px-1 text-center text-[10px] leading-tight ${isCur || done ? "font-bold text-foreground" : "text-muted-foreground"}`}>{pick(s.en, s.ar)}</span>
      </div>;
    })}
  </div>;
}

export function MobileOrderDetails({ order, stage, payment }: { order: TrackOrder & { wash_type?: string | null }; stage: string; payment: string }) {
  const { pick, fmtMoney } = useI18n();
  const dash = "—";
  const row = (k: string, v: string) => <div className="flex items-start justify-between gap-4 border-t border-border/50 py-3 text-sm first:border-t-0"><span className="text-muted-foreground">{k}</span><span className="text-end font-bold">{v}</span></div>;
  const paidState = String(order.payment_status || "").toLowerCase();
  const method = String(order.payment_method || "").toLowerCase();
  const payValue = paidState === "paid" || paidState === "confirmed" || paidState === "completed"
    ? pick("Paid", "مدفوع")
    : paidState === "awaiting_proof"
      ? pick("Awaiting payment confirmation", "بانتظار تأكيد الدفع")
      : method === "cash"
        ? fmtMoney(order.amount)
        : payment;
  return <div className="tw-track-card order-6 sm:hidden mt-3">
    <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{stage}</span>
    <div className="mt-2">
      {row(pick("Service", "الخدمة"), order.wash_type || pick("TapWash service", "خدمة TapWash"))}
      {row(pick("Appointment", "الموعد"), order.scheduled_at ? formatDateTime(order.scheduled_at) : dash)}
      {row(pick("Address", "العنوان"), order.address || dash)}
      {row(pick("Payment", "الدفع"), payValue)}
    </div>
  </div>;
}

export function MobileStatusRow({ stage, expected }: { stage: string; expected?: string | null }) {
  const { pick } = useI18n();
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const row = ref.current;
    const sheet = row?.closest(".tw-track-sheet") as HTMLElement | null;
    if (!row || !sheet) return;
    const measure = () => {
      const peek = Math.round(row.offsetTop + row.offsetHeight + 12);
      if (document.documentElement.style.getPropertyValue("--tw-peek") !== peek + "px") {
        document.documentElement.style.setProperty("--tw-peek", peek + "px");
        window.dispatchEvent(new Event("tw-peek"));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    const first = sheet.firstElementChild;
    if (first) ro.observe(first);
    sheet.querySelectorAll(":scope > div").forEach((el) => ro.observe(el));
    let timer: number | undefined;
    const snap = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const open = Math.max(0, sheet.offsetTop - 24);
        const y = window.scrollY;
        if (y > 4 && y < open) window.scrollTo({ top: y < open * 0.4 ? 0 : open, behavior: "smooth" });
      }, 140);
    };
    window.addEventListener("scroll", snap, { passive: true });
    return () => { window.removeEventListener("scroll", snap); ro.disconnect(); window.clearTimeout(timer); document.documentElement.style.removeProperty("--tw-peek"); };
  }, []);
  return <div ref={ref} className="order-3 sm:hidden mt-3 flex items-center justify-between gap-3 border-t border-border/50 pt-3">
    {expected ? <span className="text-xs text-muted-foreground">{pick("Expected arrival", "الوصول المتوقع")} {expected}</span> : null}
  </div>;
}
