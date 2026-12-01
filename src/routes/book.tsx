import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Car, CheckCircle2, CreditCard, Headset, MapPin, MessageCircle, PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/auth";
import { useOffers, usePackages, useProfile, useSettings } from "@/lib/data";
import { GpsButton } from "@/components/app/GpsButton";
import { parseLatLng } from "@/lib/gps";
import { shortOrderId } from "@/lib/order-status";

export const Route = createFileRoute("/book")({
  validateSearch: (search) => ({
    type: typeof search.type === "string" ? search.type : "package",
    id: typeof search.id === "string" ? search.id : "",
  }),
  component: BookingPage,
});

type FormState = {
  date: string;
  time: string;
  wash_type: string;
  full_name: string;
  phone: string;
  email: string;
  car_type: string;
  brand: string;
  model: string;
  color: string;
  plate: string;
  address: string;
  location_url: string;
  notes: string;
  payment_method: string;
};

type WashChoice = { date: string; time: string };
type SavedCar = { id: string; brand: string | null; model: string | null; color: string | null; plate_number: string | null };

function plateKey(value: string) {
  return value.trim().replace(/\s+/g, "").replace(/[a-z]/gi, (letter) => letter.toUpperCase());
}

const today = new Date().toISOString().slice(0, 10);
const initial: FormState = {
  date: today,
  time: "",
  wash_type: "car_wash",
  full_name: "",
  phone: "",
  email: "",
  car_type: "",
  brand: "",
  model: "",
  color: "",
  plate: "",
  address: "",
  location_url: "",
  notes: "",
  payment_method: "cash",
};

function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function BookingPage() {
  const { pick, fmtMoney } = useI18n();
  const { type, id } = Route.useSearch();
  const { user } = useSession();
  const { data: profile } = useProfile(user?.id);
  const { data: settings } = useSettings();
  const { data: packages } = usePackages();
  const { data: offers } = useOffers();
  const s: any = settings;
  const isSubscription = type === "subscription";

  const [form, setForm] = useState<FormState>(initial);
  const [booked, setBooked] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [savedCars, setSavedCars] = useState<SavedCar[]>([]);
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);

  const item: any = type === "offer"
    ? (offers ?? []).find((x: any) => x.id === id && (!x.start_date || String(x.start_date).slice(0, 10) <= today) && (!x.end_date || String(x.end_date).slice(0, 10) >= today))
    : (packages ?? []).find((x: any) => x.id === id);
  const itemLoading = type === "offer" ? offers === undefined : packages === undefined;
  const price = type === "offer"
    ? Number(item?.new_price ?? item?.old_price ?? 0)
    : Number(item?.price ?? 0);
  const title = item
    ? pick(item.title_en, item.title_ar)
    : pick("Selected service", "الخدمة المختارة");
  const durationDays = Math.max(1, Number(item?.duration_days ?? 30));
  const maxSubscriptionDate = addDays(today, durationDays - 1);
  const start = (s?.booking_start_time ?? "09:00:00").slice(0, 5);
  const end = (s?.booking_end_time ?? "21:00:00").slice(0, 5);
  const step = Number(s?.booking_slot_minutes ?? 60);

  useEffect(() => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      full_name: profile.full_name ?? "",
      phone: profile.phone ?? "",
      email: profile.email ?? user?.email ?? "",
    }));
  }, [profile, user?.email]);

  useEffect(() => {
    if (!user?.id) {
      setSavedCars([]);
      setSelectedCarId(null);
      return;
    }
    let live = true;
    (async () => {
      const { data, error } = await (supabase as any)
        .from("cars")
        .select("id,brand,model,color,plate_number")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });
      if (!live) return;
      if (error) {
        toast.error(error.message);
        setSavedCars([]);
        setSelectedCarId(null);
        return;
      }
      const cars = (data ?? []) as SavedCar[];
      setSavedCars(cars);
      if (cars.length > 0) {
        const first = cars[0];
        setSelectedCarId(first.id);
        setForm((current) => ({
          ...current,
          brand: first.brand ?? "",
          model: first.model ?? "",
          color: first.color ?? "",
          plate: first.plate_number ?? "",
          car_type: `${first.brand ?? ""} ${first.model ?? ""}`.trim(),
        }));
      } else {
        setSelectedCarId(null);
      }
    })();
    return () => { live = false; };
  }, [user?.id]);

  useEffect(() => {
    if (isSubscription || !form.date) return;
    let live = true;
    (async () => {
      setLoading(true);
      const a = new Date(`${form.date}T00:00:00`).toISOString();
      const b = new Date(`${form.date}T23:59:59`).toISOString();
      const { data, error } = await (supabase as any).rpc("get_booked_booking_slots", {
        p_start: a,
        p_end: b,
      });
      if (!live) return;
      if (error) toast.error(error.message);
      setBooked((data ?? []).map((x: any) => new Date(x.scheduled_at).toTimeString().slice(0, 5)));
      setLoading(false);
    })();
    return () => { live = false; };
  }, [form.date, isSubscription]);

  const slots = useMemo(() => {
    const result: string[] = [];
    let [h, m] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    const stop = eh * 60 + em;
    while (h * 60 + m < stop) {
      result.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      m += step;
      h += Math.floor(m / 60);
      m %= 60;
    }
    return result;
  }, [start, end, step]);

  const set = (key: keyof FormState, value: string) => setForm((f) => {
    const updated = { ...f, [key]: value };
    if (key === "brand" || key === "model") updated.car_type = `${key === "brand" ? value : updated.brand} ${key === "model" ? value : updated.model}`.trim();
    return updated;
  });

  const chooseSavedCar = (car: SavedCar) => {
    setSelectedCarId(car.id);
    setForm((current) => ({
      ...current,
      brand: car.brand ?? "",
      model: car.model ?? "",
      color: car.color ?? "",
      plate: car.plate_number ?? "",
      car_type: `${car.brand ?? ""} ${car.model ?? ""}`.trim(),
    }));
  };

  const chooseManualCar = () => {
    setSelectedCarId(null);
    setForm((current) => ({ ...current, brand: "", model: "", color: "", plate: "", car_type: "" }));
  };

  const paymentConfigured = (method: string) =>
    method === "cash" ||
    (method === "smart_wallet" && !!s?.smart_wallet_number) ||
    (method === "instapay" && !!s?.instapay_number) ||
    (method === "bank_transfer" && !!s?.bank_account_number);

  const whatsappNumber = () => {
    const raw = String(s?.whatsapp ?? "").replace(/\D/g, "").replace(/^00/, "");
    return raw.startsWith("20") ? raw : raw.startsWith("0") ? `20${raw.slice(1)}` : raw;
  };

  const openWhatsApp = (message: string) => {
    if (typeof window === "undefined") return;
    const number = whatsappNumber();
    if (!number) return;
    const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.click();
  };

  const paymentConfirmMessage = (orderId: string) =>
    `مرحباً TapWash، أنا ${form.full_name}. رقم الطلب: #${shortOrderId(orderId)}. أريد تأكيد الدفع.`;

  const submit = async () => {
    if (!user || !item) return;
    if (!form.full_name || !form.phone || !form.brand.trim() || !form.model.trim() || !form.plate.trim() || !form.address) {
      return toast.error(pick("Complete all required customer and car details.", "اكمل بيانات العميل والسيارة المطلوبة."));
    }
    if (!paymentConfigured(form.payment_method)) {
      return toast.error(pick("This payment method is not configured yet.", "طريقة الدفع دي لسه مش متفعلة."));
    }

    if (isSubscription) {
      if (!form.date || !form.time) {
        return toast.error(pick("Choose the first wash date and time.", "اختار تاريخ ووقت أول غسلة."));
      }
      if (form.date < today || form.date > maxSubscriptionDate) {
        return toast.error(pick(`The first wash must be between ${today} and ${maxSubscriptionDate}.`, `ميعاد أول غسلة لازم يكون من ${today} إلى ${maxSubscriptionDate}.`));
      }
      if (booked.includes(form.time)) {
        return toast.error(pick("This wash time is already booked. Choose another time.", "موعد الغسلة ده محجوز بالفعل. اختار موعد تاني."));
      }
    }

    if (!isSubscription && (!form.date || !form.time)) {
      return toast.error(pick("Choose a date and time.", "اختار التاريخ والوقت."));
    }

    if (selectedCarId === null && savedCars.some((car) => plateKey(car.plate_number ?? "") === plateKey(form.plate))) {
      return toast.error(pick("You already have a car with this plate. Choose it from your saved cars.", "عندك عربية بنفس رقم اللوحة ده. اختارها من العربيات المحفوظة."));
    }

    setSaving(true);

    let carId: string | null = null;
    const normalizedPlate = form.plate.trim();

    if (normalizedPlate) {
      const { data: existingCar, error: existingCarError } = await (supabase as any)
        .from("cars")
        .select("id, customer_id")
        .eq("customer_id", user.id)
        .eq("plate_number", normalizedPlate)
        .limit(1)
        .maybeSingle();

      if (existingCarError) {
        setSaving(false);
        return toast.error(existingCarError.message);
      }

      if (existingCar) {
        carId = existingCar.id;
        const { error: updateCarError } = await (supabase as any).from("cars").update({
          brand: form.brand || null,
          model: form.model || null,
          color: form.color || null,
          notes: form.car_type,
        }).eq("id", carId);
        if (updateCarError) {
          setSaving(false);
          return toast.error(updateCarError.message);
        }
      }
    }

    if (!carId) {
      const { data: car, error: carError } = await (supabase as any).from("cars").insert({
        customer_id: user.id,
        brand: form.brand || null,
        model: form.model || null,
        color: form.color || null,
        plate_number: normalizedPlate || null,
        notes: form.car_type,
      }).select("id").single();

      if (carError) {
        setSaving(false);
        return toast.error(carError.code === "23505"
          ? pick("Could not save this plate number. Check the plate and try again.", "تعذر حفظ رقم اللوحة ده. راجع الرقم وحاول تاني.")
          : carError.message);
      }
      carId = car?.id ?? null;
    }

    if (isSubscription) {
      const requestedWashes = [{
        wash_number: 1,
        date: form.date,
        time: form.time,
        scheduled_at: new Date(`${form.date}T${form.time}:00`).toISOString(),
      }];

      const { data: createdRequest, error } = await (supabase as any).from("subscription_requests").insert({
        customer_id: user.id,
        package_id: id,
        car_id: carId,
        amount: price,
        payment_method: form.payment_method,
        payment_status: "pending",
        status: "pending",
        requested_washes: requestedWashes,
        notes: [form.address, form.location_url, form.notes].filter(Boolean).join(" | ") || null,
      }).select("id").single();

      setSaving(false);
      if (error) {
        return toast.error(error.message);
      }
      setCreatedId(createdRequest?.id ?? null);
      setDone(true);
      return;
    }

    const when = new Date(`${form.date}T${form.time}:00`);
    const { data: exists } = await (supabase as any).rpc("get_booked_booking_slots", {
      p_start: new Date(when.getTime() - 1000).toISOString(),
      p_end: new Date(when.getTime() + 1000).toISOString(),
    });
    if ((exists ?? []).length) {
      setSaving(false);
      return toast.error(pick("This time is already booked.", "الموعد ده اتحجز، اختار موعد تاني."));
    }

    const { data: createdBooking, error } = await (supabase as any).from("booking_requests").insert({
      customer_id: user.id,
      package_id: type === "package" ? id : null,
      offer_id: type === "offer" ? id : null,
      car_id: carId,
      wash_type: form.wash_type,
      scheduled_at: when.toISOString(),
      customer_name: form.full_name,
      customer_phone: form.phone,
      customer_email: form.email || user.email,
      car_type: form.car_type,
      car_brand: form.brand,
      car_model: form.model,
      car_color: form.color,
      plate_number: form.plate,
      address: form.address,
      location_url: form.location_url || null,
      latitude: parseLatLng(form.location_url)?.[0] ?? null,
      longitude: parseLatLng(form.location_url)?.[1] ?? null,
      notes: form.notes || null,
      amount: price,
      payment_method: form.payment_method,
      payment_status: form.payment_method === "cash" ? "unpaid" : "awaiting_proof",
      status: "pending",
    }).select("id").single();

    setSaving(false);
    if (error) {
      return toast.error(error.code === "23505" ? pick("This time was just booked.", "الموعد اتحجز للتو.") : error.message);
    }
    setCreatedId(createdBooking?.id ?? null);
    setDone(true);
  };

  if (!user) {
    return (
      <div className="booking-page-glass mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">{pick("Login required", "لازم تسجل دخول")}</h1>
        <Button asChild className="mt-6"><Link to="/login">{pick("Login", "تسجيل الدخول")}</Link></Button>
      </div>
    );
  }

  if (!itemLoading && !item) {
    return (
      <div className="booking-page-glass mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">{pick("This service is not available", "الخدمة دي مش متاحة")}</h1>
        <p className="mt-3 text-muted-foreground">{pick("The link may be old or the offer has ended. Browse the current services and offers.", "اللينك قد يكون قديمًا أو العرض انتهى. تصفح الخدمات والعروض الحالية.")}</p>
        <Button asChild className="mt-6"><Link to="/services">{pick("Browse services", "تصفح الخدمات")}</Link></Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="booking-page-glass mx-auto max-w-2xl px-4 py-20">
        <div className="panel p-8 text-center">
          <CheckCircle2 className="mx-auto size-14 text-primary" />
          <h1 className="mt-4 text-2xl font-bold">{isSubscription ? pick("Subscription request sent", "تم إرسال طلب الاشتراك") : pick("Booking request sent", "تم إرسال طلب الحجز")}</h1>
          <p className="mt-3 text-muted-foreground">
            {isSubscription ? pick("Your package request is now with management. Payment must be confirmed before the subscription is activated.", "طلب الباقة وصل للإدارة، ولا يتم تفعيل الاشتراك إلا بعد تأكيد الدفع.") : pick("The request is now visible to management for confirmation.", "الطلب ظهر للمدير لمراجعته وتأكيده.")}
          </p>
          {isSubscription && (
            <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
              <PackageCheck className="mx-auto mb-2 size-6 text-primary" />
              <p>{pick("Your first wash date and time were sent with the request. The remaining washes will be scheduled by management/system after activation.", "ميعاد ووقت أول غسلة اتبعتوا مع الطلب. باقي الغسلات هيتم تنظيمها بعد تفعيل الاشتراك.")}</p>
            </div>
          )}
          {form.payment_method !== "cash" && createdId && (
            <div className="mt-5 rounded-xl border p-4 text-sm">
              <p className="font-bold">{pick("Confirm your payment", "أكّد الدفع")}</p>
              <p className="mt-1 text-muted-foreground">{pick("Choose how to send your payment confirmation. Your order number is attached automatically.", "اختار طريقة تأكيد الدفع. رقم طلبك هيتبعت تلقائي.")}</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
                  <Link to="/support" search={{ order: createdId, pay: "1" }}>
                    <Headset className="size-6 text-primary" />
                    <span>{pick("Customer service", "خدمة العملاء")}</span>
                  </Link>
                </Button>
                <Button variant="outline" className="h-auto flex-col gap-2 py-4" onClick={() => openWhatsApp(paymentConfirmMessage(createdId))}>
                  <MessageCircle className="size-6 text-primary" />
                  <span>{pick("WhatsApp", "واتساب")}</span>
                </Button>
              </div>
            </div>
          )}
          <Button asChild className="mt-6"><Link to="/dashboard">{pick("Back to dashboard", "العودة للوحة العميل")}</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-page-glass min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <Badge>{isSubscription ? pick("Subscription", "اشتراك") : type === "offer" ? pick("Offer", "عرض") : pick("Package", "باقة")}</Badge>
          <h1 className="mt-3 text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-muted-foreground">{item?.description_en ? pick(item.description_en, item.description_ar) : ""}</p>
          <p className="mt-4 text-3xl font-extrabold text-primary">{fmtMoney(price)}</p>
          {isSubscription && (
            <p className="mt-2 text-sm text-muted-foreground">
              {pick(`${item?.washes_count ?? 0} washes over ${durationDays} days. Choose the first wash date and time.`, `اختار تاريخ ووقت أول غسلة من الباقة خلال ${durationDays} يوم.`)}
            </p>
          )}
        </div>

        {isSubscription ? (
          <section className="panel mb-6 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays className="size-5 text-primary" />{pick("Choose first wash date and time", "اختار تاريخ ووقت أول غسلة")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{pick("Only the first wash date and time are required. The remaining washes are handled after activation.", "مطلوب منك ميعاد ووقت أول غسلة فقط، وباقي الغسلات يتم تنظيمها بعد التفعيل.")}</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div>
                <Label>{pick("Date", "التاريخ")}</Label>
                <Input className="mt-2" type="date" min={today} max={maxSubscriptionDate} value={form.date} onChange={(e) => set("date", e.target.value)} />
              </div>
              <div>
                <Label>{pick("Available time", "الوقت المتاح")}</Label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {slots.map((x) => <Button key={x} type="button" disabled={booked.includes(x)} variant={form.time === x ? "default" : "outline"} onClick={() => set("time", x)}>{x}</Button>)}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="panel mb-6 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays className="size-5 text-primary" />{pick("Choose appointment", "اختار موعد الغسيل")}</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div><Label>{pick("Date", "التاريخ")}</Label><Input className="mt-2" type="date" min={today} value={form.date} onChange={(e) => set("date", e.target.value)} /></div>
              <div><Label>{pick("Available time", "الوقت المتاح")}</Label><div className="mt-2 grid grid-cols-3 gap-2">{loading ? <span className="col-span-3 text-sm text-muted-foreground">{pick("Loading...", "جاري التحميل...")}</span> : slots.map((x) => <Button key={x} type="button" disabled={booked.includes(x)} variant={form.time === x ? "default" : "outline"} onClick={() => set("time", x)}>{x}</Button>)}</div></div>
            </div>
          </section>
        )}

        <section className="panel p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Car className="size-5 text-primary" />{pick("Customer & car", "بيانات العميل والسيارة")}</h2>
          {savedCars.length > 0 && (
            <div className="mt-5">
              <p className="mb-3 text-sm font-semibold">{pick("Choose a saved car", "اختار عربية محفوظة")}</p>
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                {savedCars.map((car) => {
                  const selected = selectedCarId === car.id;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => chooseSavedCar(car)}
                      className={`flex items-start gap-3 min-w-0 rounded-xl border p-4 text-start transition-colors ${selected ? "border-primary bg-[color-mix(in_oklch,var(--color-primary)_8%,transparent)] ring-1 ring-primary" : "border-border hover:border-primary/50"}`}
                    >
                      <span className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#2f7bff]" : "border-muted-foreground/50"}`}>
                        {selected && <span className="size-2.5 rounded-full bg-[#2f7bff]" />}
                      </span>
                      <div className="min-w-0 flex-1 text-start">
                        <p dir="ltr" className="break-words text-start font-semibold">{car.plate_number || "—"}</p>
                        <p className="mt-1 break-words font-medium">{[car.brand, car.model].filter(Boolean).join(" ") || "—"}</p>
                        <p className="mt-1 break-words text-sm text-muted-foreground">{car.color || pick("Color not specified", "اللون غير محدد")}</p>
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={selectedCarId === null}
                  onClick={chooseManualCar}
                  className={`flex items-start gap-3 min-h-24 min-w-0 rounded-xl border border-dashed p-4 text-start text-sm font-semibold transition-colors ${selectedCarId === null ? "border-primary bg-[color-mix(in_oklch,var(--color-primary)_8%,transparent)] ring-1 ring-primary" : "border-border hover:border-primary/50"}`}
                >
                  <span className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${selectedCarId === null ? "border-[#2f7bff]" : "border-muted-foreground/50"}`}>
                    {selectedCarId === null && <span className="size-2.5 rounded-full bg-[#2f7bff]" />}
                  </span>
                  <span className="min-w-0 flex-1 text-start">{pick("Enter a new car manually", "إدخال عربية جديدة يدوي")}</span>
                </button>
              </div>
            </div>
          )}
          <div className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2">
            {([['full_name','Full name','الاسم'],['phone','Contact phone','رقم التواصل']] as const).map(([key, en, ar]) => (
              <div key={key} className="min-w-0 space-y-2"><Label>{pick(en, ar)}</Label><Input value={form[key]} onChange={(e) => set(key, e.target.value)} /></div>
            ))}
            {(!selectedCarId) && (
              <>
                {([['brand','Brand','الماركة'],['model','Model','الموديل'],['color','Color','اللون'],['plate','Plate number','رقم اللوحة']] as const).map(([key, en, ar]) => (
                  <div key={key} className="min-w-0 space-y-2"><Label>{pick(en, ar)}{key !== "color" ? " *" : ""}</Label><Input value={form[key]} onChange={(e) => set(key, e.target.value)} /></div>
                ))}
              </>
            )}
            <div className="min-w-0 space-y-2 sm:col-span-2"><Label>{pick("Address", "العنوان")}</Label><div className="flex min-w-0 gap-2"><MapPin className="mt-2 size-5 shrink-0 text-primary" /><Input value={form.address} onChange={(e) => set("address", e.target.value)} /></div></div>
            <div className="space-y-2 sm:col-span-2"><Label>{pick("Location", "اللوكيشن")}</Label><div className="flex min-w-0 flex-wrap gap-2"><Input className="min-w-0 flex-1" value={form.location_url} onChange={(e) => set("location_url", e.target.value)} placeholder="https://maps.google.com/..." /><GpsButton onLocation={(url) => set("location_url", url)} /></div></div>
            <div className="space-y-2 sm:col-span-2"><Label>{pick("Notes", "ملاحظات")}</Label><Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} /></div>
          </div>
        </section>

        <section className="panel mt-6 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><CreditCard className="size-5 text-primary" />{pick("Payment method", "طريقة الدفع")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{pick("Choose how you want to pay. Management confirms the payment before activation.", "اختار طريقة الدفع، والإدارة بتأكد الدفع قبل تفعيل الاشتراك.")}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Button type="button" variant={form.payment_method === "cash" ? "default" : "outline"} onClick={() => set("payment_method", "cash")}>{pick("Cash", "كاش")}</Button>
            <Button type="button" variant={form.payment_method === "smart_wallet" ? "default" : "outline"} onClick={() => set("payment_method", "smart_wallet")}>{pick("Smart Wallet", "محفظة ذكية")}</Button>
            <Button type="button" variant={form.payment_method === "instapay" ? "default" : "outline"} onClick={() => set("payment_method", "instapay")}>InstaPay</Button>
            <Button type="button" variant={form.payment_method === "bank_transfer" ? "default" : "outline"} onClick={() => set("payment_method", "bank_transfer")}>{pick("Bank transfer", "تحويل بنكي")}</Button>
          </div>
          {form.payment_method !== "cash" && (
            <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
              <b>{pick("Transfer details", "بيانات التحويل")}</b>
              {form.payment_method === "smart_wallet" && <p className="mt-2">{s?.smart_wallet_number || pick("Not configured yet.", "الإدارة لم تضف الرقم حتى الآن.")}</p>}
              {form.payment_method === "instapay" && <p className="mt-2">{s?.instapay_number || pick("Not configured yet.", "الإدارة لم تضف بيانات InstaPay حتى الآن.")}</p>}
              {form.payment_method === "bank_transfer" && <div className="mt-2 space-y-1"><p>{s?.bank_name || ""}</p><p>{s?.bank_account_name || ""}</p><p>{s?.bank_account_number || ""}</p><p>{s?.bank_iban || ""}</p></div>}
              <p className="mt-3 text-muted-foreground">{pick("Send the payment proof to the WhatsApp number listed on the site.", "ابعت إثبات التحويل على رقم واتساب الموجود في الموقع.")}</p>
            </div>
          )}
          <Button size="lg" className="mt-6 w-full" onClick={submit} disabled={saving || (!isSubscription && !form.time)}>{saving ? pick("Sending...", "جاري الإرسال...") : isSubscription ? pick("Request subscription", "طلب الاشتراك") : pick("Confirm booking", "تأكيد الحجز")}</Button>
        </section>
      </div>
    </div>
  );
}
