import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bell, Car, Check, ChevronRight, ClipboardList, Clock3, Droplets, Facebook, Instagram, Mail, MapPin,
  MessageCircle, Package, Phone, Receipt, Truck,
} from "lucide-react";
import "@/lux.css";
import "./customer-home-preview.css";
import { CustomerNfcGlassCard } from "@/components/app/CustomerNfcGlassCard";
import { MobileTabBar } from "@/components/app/MobileTabBar";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { useMyCards, useMySubscription, useMyWashes, useProfile, useSettings } from "@/lib/data";
import { type Body, type Paint, heroPhoto, paintVars, resolveBody, resolvePaint } from "./car-theme";

const LOGO = "/icons/tapwash-logo.svg";

const stages = [
  { key: "pending", ar: "تم استلام طلبك", icon: Package },
  { key: "confirmed", ar: "تم تأكيد طلبك", icon: Check },
  { key: "on_the_way", ar: "TapWash في الطريق", icon: Truck },
  { key: "arrived", ar: "تم الوصول", icon: MapPin },
  { key: "picked_up", ar: "تم استلام سيارتك", icon: Check },
  { key: "in_progress", ar: "بدء التنفيذ", icon: Droplets },
  { key: "completed", ar: "تم الانتهاء", icon: Check },
];

function normalize(status: unknown) {
  const v = String(status ?? "pending").toLowerCase();
  if (["new", "created", "pending", "requested"].includes(v)) return "pending";
  if (["approved", "confirmed", "accepted", "assigned"].includes(v)) return "confirmed";
  if (["on_the_way", "on-the-way", "out_for_delivery"].includes(v)) return "on_the_way";
  if (["arrived"].includes(v)) return "arrived";
  if (["picked_up", "picked-up", "pickup", "collected", "courier_picked_up"].includes(v)) return "picked_up";
  if (["delivered"].includes(v)) return "completed";
  if (["in_progress", "in-progress", "washing", "processing", "started"].includes(v)) return "in_progress";
  if (["completed", "complete", "finished", "closed"].includes(v)) return "completed";
  return "pending";
}

const fmtDate = (d?: string | null) => {
  if (!d) return null;
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? null : t.toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" });
};
const fmtTime = (d?: string | null) => {
  if (!d) return null;
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? null : t.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
};
const money = (v: unknown) => (v == null || v === "" ? null : `${Number(v).toFixed(2)} ج.م`);
const payMethod = (v?: string | null) => {
  if (!v) return null;
  const m: Record<string, string> = { cash: "كاش", instapay: "InstaPay", smart_wallet: "محفظة ذكية", bank_transfer: "تحويل بنكي" };
  return m[String(v).toLowerCase()] ?? v;
};
const payStatus = (v?: string | null) => {
  if (!v) return null;
  const m: Record<string, string> = { unpaid: "غير مدفوع", paid: "مدفوع", awaiting_proof: "بانتظار إثبات الدفع", rejected: "مرفوض", refunded: "مسترد" };
  return m[String(v).toLowerCase()] ?? v;
};

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="cp-row">
      <span>{label}</span>
      <b className={value ? "" : "is-empty"}>{value ?? "—"}</b>
    </div>
  );
}

// The customer hero: a shorter car band, the top bar blended straight onto the photo (no line),
// and the car's name as the home page's ghost word inside the band.
function TopBar({ name }: { name: string }) {
  const initial = String(name || "؟").trim().charAt(0);
  return (
    <div className="cp-topbar">
      <Link to="/" className="cp-glass cp-glass-logo" aria-label="TapWash"><img src={LOGO} alt="" /></Link>
      <div className="cp-topbar-tools">
        <Link to="/orders" className="cp-glass" aria-label="الإشعارات"><Bell size={17} strokeWidth={1.9} aria-hidden="true" /></Link>
        <Link to="/dashboard" className="cp-glass cp-ava" aria-label="البروفايل"><span>{initial}</span></Link>
      </div>
    </div>
  );
}

function HeroShell({ paint, body, word, name, children }: { paint: Paint | null; body: Body; word: string; name: string; children: React.ReactNode }) {
  const vars = paintVars(paint);
  const photo = heroPhoto(body);
  return (
    <section className="cp-hero2">
      <div className="cp-hero2-media" style={vars} aria-hidden="true">
        <div className="cp-hero2-photo"><img src={photo} alt="" width={1800} height={2060} /></div>
        {paint ? <span className="cp-tint" /> : null}
        {paint ? <span className="cp-tint-soft" /> : null}
        <span className="lux-ghost cp-ghost2" dir="auto">{word}</span>
        <span className="cp-hero2-scrim" />
      </div>
      <TopBar name={name} />
      <div className="cp-hero2-in">{children}</div>
    </section>
  );
}

function MapFrame({ live, label, sub }: { live: boolean; label: string; sub?: string }) {
  const pct = live ? 58 : 0;
  return (
    <div className="cp-route">
      <div className="cp-route-ends">
        <span>TapWash</span>
        <span>موقعك</span>
      </div>
      <div className="cp-route-track">
        <span className="cp-route-done" style={{ width: `${pct}%` }} />
        {live ? <span className="cp-route-pin" style={{ right: `${pct}%` }} /> : null}
      </div>
      <div className="cp-route-foot">
        <b>{label}</b>
        <span>{sub ? `${sub} · ${live ? "مباشر" : "غير نشط"}` : live ? "مباشر" : "غير نشط"}</span>
      </div>
    </div>
  );
}

function Header() {
  return (
    <header className="lux-head">
      <div className="lux-head-in">
        <Link to="/" className="lux-brand" aria-label="TapWash">
          <img src={LOGO} alt="" />
          <span className="lux-wordmark">TapWash</span>
        </Link>
        <nav className="lux-nav">
          <Link to="/">الرئيسية</Link>
          <Link to="/packages">الباقات</Link>
          <Link to="/offers">العروض</Link>
          <Link to="/contact">تواصل معنا</Link>
        </nav>
        <div className="lux-tools">
          <Link to="/dashboard" className="lux-head-cta">حسابي</Link>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { data: settings } = useSettings();
  const s: any = settings;
  const wa = String(s?.whatsapp || s?.phone || "").replace(/\D/g, "");
  return (
    <footer className="lux-foot">
      <div className="lux-foot-in">
        <div className="lux-foot-cols">
          <div className="lux-foot-col">
            <span className="lux-foot-brand"><img src={LOGO} alt="" />TapWash</span>
            <span>غسيل وعناية بالسيارات في القاهرة والجيزة.</span>
          </div>
          <div className="lux-foot-col">
            <p className="lux-foot-h">تواصل معنا</p>
            {s?.phone ? <a href={`tel:${s.phone}`} dir="ltr">{s.phone}</a> : <span className="lux-foot-missing">رقم الهاتف غير مضبوط</span>}
            {s?.email ? <a href={`mailto:${s.email}`} dir="ltr">{s.email}</a> : null}
            <div className="lux-foot-social">
              {wa ? <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" aria-label="WhatsApp"><MessageCircle size={16} strokeWidth={2} /></a> : <span className="lux-foot-social-off" role="img" aria-label="واتساب غير مضبوط بعد"><MessageCircle size={16} strokeWidth={2} /></span>}
              <span className="lux-foot-social-off" role="img" aria-label="فيسبوك غير مضبوط بعد"><Facebook size={16} strokeWidth={2} /></span>
              <span className="lux-foot-social-off" role="img" aria-label="إنستجرام غير مضبوط بعد"><Instagram size={16} strokeWidth={2} /></span>
              {s?.email ? <a href={`mailto:${s.email}`} aria-label="Gmail"><Mail size={16} strokeWidth={2} /></a> : <span className="lux-foot-social-off" role="img" aria-label="البريد غير مضبوط بعد"><Mail size={16} strokeWidth={2} /></span>}
            </div>
          </div>
          <div className="lux-foot-col">
            <p className="lux-foot-h">تصفح</p>
            <Link to="/packages">الباقات</Link>
            <Link to="/offers">العروض</Link>
            <Link to="/contact">اطلب كارت NFC</Link>
          </div>
          <div className="lux-foot-col">
            <p className="lux-foot-h">قانوني</p>
            <Link to="/privacy">سياسة الخصوصية</Link>
            <Link to="/terms">شروط الاستخدام</Link>
          </div>
        </div>
        <div className="lux-foot-base"><span>© {new Date().getFullYear()} TapWash</span></div>
      </div>
    </footer>
  );
}

// Preview-only picker: the deterministic model -> body -> image mapping the real form would need.
const PICKER: { brand: string; models: { name: string; body: Body }[] }[] = [
  { brand: "مرسيدس", models: [{ name: "GLE 450", body: "suv" }, { name: "C 200", body: "sedan" }, { name: "CLE 300", body: "coupe" }] },
  { brand: "تويوتا", models: [{ name: "RAV4", body: "suv" }, { name: "Corolla", body: "sedan" }] },
  { brand: "فيراري", models: [{ name: "Roma", body: "coupe" }] },
  { brand: "بورش", models: [{ name: "911", body: "coupe" }, { name: "Cayenne", body: "suv" }] },
  { brand: "Porsche", models: [{ name: "911", body: "coupe" }] },
];
const BODY_OPTIONS: { key: Body; label: string }[] = [
  { key: "suv", label: "SUV" },
  { key: "coupe", label: "كوبيه" },
  { key: "sedan", label: "سيدان" },
];

export function CustomerHomePreview() {
  const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const [screen] = useState(() => params.get("screen") ?? "dashboard");
  const sample = params.get("sample") === "1";

  const { user } = useSession();
  const { data: profile } = useProfile(user?.id);
  const { data: sub } = useMySubscription(user?.id);
  const { data: washes } = useMyWashes(user?.id);
  const { data: cards } = useMyCards(user?.id);
  const [orders, setOrders] = useState<any[]>([]);
  const [contact, setContact] = useState<{ employee_name: string | null; employee_phone: string | null } | null>(null);
  const [nextWash, setNextWash] = useState<string | null>(null);
  const [car, setCar] = useState<{ brand: string | null; model: string | null; color: string | null } | null>(null);
  const [pickBrand, setPickBrand] = useState("");
  const [pickModel, setPickModel] = useState("");
  const [pickBody, setPickBody] = useState<Body | "">("");

  useEffect(() => {
    if (!user?.id) return;
    let alive = true;
    void (async () => {
      const { data } = await (supabase as any)
        .from("booking_requests")
        .select("id,customer_name,customer_phone,wash_type,scheduled_at,amount,payment_method,payment_status,status,car_type,car_brand,car_model,car_color,plate_number,address,location_url,latitude,longitude,created_at,updated_at")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });
      if (!alive) return;
      const visible = (data ?? []).filter((o: any) => !["cancelled", "canceled", "rejected"].includes(String(o.status).toLowerCase()));
      setOrders(visible);
      const active = visible.find((o: any) => normalize(o.status) !== "completed");
      if (active) {
        const { data: c } = await (supabase as any).rpc("get_booking_delivery_contact", { p_booking_request_id: active.id });
        const row = Array.isArray(c) ? c[0] : c;
        if (alive) setContact(row ? { employee_name: row.employee_name ?? null, employee_phone: row.employee_phone ?? null } : null);
      }
      const { data: savedCar } = await (supabase as any)
        .from("cars")
        .select("brand,model,color")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      if (alive && savedCar && savedCar[0]) setCar({ brand: savedCar[0].brand ?? null, model: savedCar[0].model ?? null, color: savedCar[0].color ?? null });
      const { data: w } = await (supabase as any).rpc("customer_next_wash");
      if (alive) setNextWash(w?.scheduled_at ?? null);
    })();
    return () => { alive = false; };
  }, [user?.id]);

  const day = 86400000;
  const sampleSub = {
    status: "active", total_washes: 8, used_washes: 2,
    start_date: new Date(Date.now() - 10 * day).toISOString(),
    end_date: new Date(Date.now() + 50 * day).toISOString(),
    packages: { title_ar: "باقة بريميوم", title_en: "Premium" } as any,
  };
  const sampleOrder = {
    id: "4f8a21c9", wash_type: "غسيل سيارة كامل", status: "on_the_way",
    scheduled_at: new Date(Date.now() + 2 * 3600000).toISOString(),
    amount: 250, payment_method: "cash", payment_status: "paid",
    car_brand: null, car_model: null, car_color: null, plate_number: null, address: null,
    latitude: null, longitude: null,
  };

  const realActive = orders.find((o: any) => normalize(o.status) !== "completed") ?? null;
  const viewSub: any = sample ? sampleSub : sub;
  const viewOrder: any = sample ? sampleOrder : realActive;
  const viewContact = sample ? null : contact;

  const name = profile?.full_name || user?.email || "—";
  const total = Number(viewSub?.total_washes ?? 0);
  const used = Number(viewSub?.used_washes ?? 0);
  const remaining = Math.max(total - used, 0);
  const planName = viewSub?.packages ? (viewSub.packages.title_ar || viewSub.packages.title_en) : null;
  const expiry = fmtDate(viewSub?.end_date);
  const lastWash = fmtDate((washes ?? [])[0]?.washed_at ?? null);
  const viewNextWash = sample ? new Date(Date.now() + 3 * day).toISOString() : nextWash;
  const stageKey = viewOrder ? normalize(viewOrder.status) : null;
  const stageIndex = stageKey ? Math.max(stages.findIndex((s) => s.key === stageKey), 0) : -1;
  const stageLabel = stageKey ? stages[stageIndex].ar : null;
  const orderNo = viewOrder ? String(viewOrder.id).slice(0, 8).toUpperCase() : null;
  const vehicle = viewOrder ? [viewOrder.car_brand, viewOrder.car_model, viewOrder.car_color].filter(Boolean).join(" · ") || null : null;

  // car theme: the order's own snapshot first, then the car saved on the customer profile
  const pickerName = pickBrand && pickModel ? `${pickBrand} ${pickModel}` : null;
  const paintText = params.get("paint") ?? viewOrder?.car_color ?? car?.color ?? null;
  const modelText = params.get("model")
    ?? ([viewOrder?.car_brand ?? car?.brand, viewOrder?.car_model ?? car?.model].filter(Boolean).join(" ") || null);
  const paint = resolvePaint(paintText);
  const bodyParam = params.get("body");
  const storedBody: Body = bodyParam === "suv" || bodyParam === "coupe" || bodyParam === "sedan" ? bodyParam : resolveBody(modelText);
  const body: Body = pickBody || storedBody;
  // the ghost word behind the hero: the car on file, else the picker, else the home page's own word
  const ghostWord = pickerName ?? modelText ?? "رقيًا";
  const heroModel = pickerName ?? modelText;

  return (
    <div className="lux cp" dir="rtl">
      {screen !== "dashboard" && <Header />}

      {screen === "dashboard" && (
        <>
          <HeroShell paint={paint} body={body} word={ghostWord} name={name}>
            {sample && <span className="cp-chip cp-chip-photo">بيانات تجريبية للعرض فقط</span>}
            <p className="cp-hi" title={name}>أهلاً بعودتك، <b>{name}</b></p>
            <h1 className="cp-car" dir="auto">
              <Car size={17} strokeWidth={1.8} aria-hidden="true" />
              <span>{heroModel ?? "لسه مفيش عربية مسجلة"}</span>
            </h1>
          </HeroShell>

          <div className="cp-float-card">
            <CustomerNfcGlassCard cards={cards} customerName={profile?.full_name} remaining={viewSub ? remaining : null} />
          </div>

          <div className="cp-after">
            <p className="cp-after-note">{viewSub ? `${remaining} غسلة متبقية من ${total}` : "مفيش باقة نشطة على حسابك"}</p>
            <div className="lux-ctas">
              <Link to="/packages" className="lux-pill">تجديد الباقة<ChevronRight aria-hidden="true" /></Link>
              <a href="?screen=track" className="lux-ghost-btn">تتبع طلبك</a>
            </div>
            <div className="cp-pick">
              <span className="cp-pick-label">أداة معاينة فقط · الاختيار في الموقع بيحصل في فورم العربية</span>
              <div className="cp-pick-row">
                <select value={pickBrand} onChange={(e) => { setPickBrand(e.target.value); setPickModel(""); }} aria-label="الماركة">
                  <option value="">الماركة</option>
                  {PICKER.map((b) => <option key={b.brand} value={b.brand}>{b.brand}</option>)}
                </select>
                <select value={pickModel} onChange={(e) => {
                  setPickModel(e.target.value);
                  const found = PICKER.find((b) => b.brand === pickBrand)?.models.find((m) => m.name === e.target.value);
                  if (found) setPickBody(found.body);
                }} aria-label="الموديل" disabled={!pickBrand}>
                  <option value="">الموديل</option>
                  {(PICKER.find((b) => b.brand === pickBrand)?.models ?? []).map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
                </select>
                <select value={pickBody} onChange={(e) => setPickBody(e.target.value as Body)} aria-label="نوع الهيكل">
                  <option value="">نوع الهيكل</option>
                  {BODY_OPTIONS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          <MobileTabBar forceActive={3} />
        </>
      )}

      {screen === "track" && (
        <>
          <HeroShell paint={paint} body={body} word={ghostWord} name={name}>
            {sample && <span className="cp-chip cp-chip-photo">بيانات تجريبية للعرض فقط</span>}
            <p className="cp-hi">تتبع الطلب</p>
            <h1 className="cp-car" dir="auto">
              <Car size={17} strokeWidth={1.8} aria-hidden="true" />
              <span>{orderNo ? `#${orderNo}` : "لا يوجد طلب"}</span>
            </h1>
            <div className="lux-ctas">
              {viewOrder && <span className="cp-status"><span className="cp-dot" />{stageLabel}</span>}
              <Link to="/orders" className="lux-ghost-btn">كل الطلبات</Link>
            </div>
          </HeroShell>

          <section className="lux-sec">
            <div className="lux-sec-head">
              <p className="lux-eyebrow">الحالة الآن</p>
              <h2 className="lux-sec-h">الموقع والوقت</h2>
            </div>
            <div className="cp-grid">
              <article className="lux-card">
                <div className="lux-card-in">
                  <div className="lux-card-head">
                    <span className="lux-badge-ico"><MapPin aria-hidden="true" /></span>
                    <h3>{viewOrder?.address || "موقع الطلب"}</h3>
                  </div>
                  <MapFrame live={Boolean(viewOrder)} label={viewOrder ? stageLabel ?? "" : "لا يوجد طلب جارٍ"} sub={orderNo ?? undefined} />
                  <div className="cp-rows">
                    <Row label="الوقت المتوقع للوصول" value={null} />
                    <Row label="الوقت المتوقع للتسليم" value={null} />
                    <Row label="موعد الغسيل" value={viewOrder ? `${fmtDate(viewOrder.scheduled_at) ?? "—"} · ${fmtTime(viewOrder.scheduled_at) ?? "—"}` : null} />
                  </div>
                  <p className="cp-note"><Clock3 size={12} /> المسار مخطط توضيحي؛ تظهر المواقع الحقيقية عند توفرها.</p>
                </div>
              </article>

              <article className="lux-card">
                <div className="lux-card-in">
                  <div className="lux-card-head">
                    <span className="lux-badge-ico"><ClipboardList aria-hidden="true" /></span>
                    <h3>مراحل الطلب</h3>
                  </div>
                  <ol className="cp-time">
                    {stages.map((s, i) => {
                      const Icon = s.icon;
                      const state = viewOrder ? (i < stageIndex ? "done" : i === stageIndex ? "now" : "") : "";
                      return (
                        <li key={s.key} className={state}>
                          <span className="cp-step">{state === "done" ? <Check size={10} /> : <Icon size={11} />}</span>
                          <b>{s.ar}</b>
                          <em>{viewOrder ? (i === stageIndex ? "الآن" : i < stageIndex ? "تم" : "بالانتظار") : "—"}</em>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </article>

              <article className="lux-card">
                <div className="lux-card-in">
                  <div className="lux-card-head">
                    <span className="lux-badge-ico"><Phone aria-hidden="true" /></span>
                    <h3>الدليفري</h3>
                  </div>
                  <div className="cp-driver">
                    <span className="cp-avatar">{String(viewContact?.employee_name ?? "T").slice(0, 1)}</span>
                    <div className="cp-driver-meta">
                      <b>{viewContact?.employee_name ?? "دليفري TapWash"}</b>
                      <span dir={viewContact?.employee_phone ? "ltr" : undefined}>{viewContact?.employee_phone ?? "الرقم هيظهر أول ما يتم التعيين"}</span>
                    </div>
                    {viewContact?.employee_phone ? (
                      <>
                        <a className="cp-round gold" href={`tel:${viewContact.employee_phone}`} aria-label="اتصال"><Phone size={15} /></a>
                        <a className="cp-round" href={`https://wa.me/${viewContact.employee_phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" aria-label="محادثة"><MessageCircle size={15} /></a>
                      </>
                    ) : (
                      <>
                        <button className="cp-round gold" type="button" disabled aria-label="اتصال"><Phone size={15} /></button>
                        <button className="cp-round" type="button" disabled aria-label="محادثة"><MessageCircle size={15} /></button>
                      </>
                    )}
                  </div>
                </div>
              </article>

              <article className="lux-card">
                <div className="lux-card-in">
                  <div className="lux-card-head">
                    <span className="lux-badge-ico"><Receipt aria-hidden="true" /></span>
                    <h3>تفاصيل الطلب</h3>
                  </div>
                  <div className="cp-rows">
                    <Row label="السيارة" value={vehicle} />
                    <Row label="اللوحة" value={viewOrder?.plate_number || null} />
                    <Row label="المبلغ" value={viewOrder ? money(viewOrder.amount) : null} />
                    <Row label="طريقة الدفع" value={payMethod(viewOrder?.payment_method)} />
                    <Row label="حالة الدفع" value={payStatus(viewOrder?.payment_status)} />
                    <Row label="العنوان" value={viewOrder?.address || null} />
                  </div>
                  {viewOrder?.latitude && viewOrder?.longitude ? (
                    <div className="lux-card-foot">
                      <a className="lux-ghost-btn" href={`https://maps.google.com/?q=${viewOrder.latitude},${viewOrder.longitude}`} target="_blank" rel="noreferrer"><MapPin size={14} />فتح الموقع</a>
                    </div>
                  ) : null}
                </div>
              </article>
            </div>
          </section>
        </>
      )}

      {screen !== "dashboard" && <Footer />}
    </div>
  );
}
