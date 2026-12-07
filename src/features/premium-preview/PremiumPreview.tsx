import { useEffect, useState } from "react";
import {
  Bell, Car, Check, ChevronLeft, ClipboardList, Clock3, Crown, Home, MapPin, Menu,
  MessageCircle, Navigation, Nfc, Package, Phone, Receipt, Sparkles, Truck,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { useMyCards, useMySubscription, useMyWashes, usePackages, useProfile } from "@/lib/data";
import { CustomerNfcGlassCard } from "@/components/app/CustomerNfcGlassCard";
import "./premium.css";

const LOGO = "/icons/tapwash-logo.svg";

const stages = [
  { key: "pending", ar: "تم استلام طلبك", icon: Package },
  { key: "confirmed", ar: "تم تأكيد طلبك", icon: Check },
  { key: "on_the_way", ar: "TapWash في الطريق", icon: Truck },
  { key: "arrived", ar: "تم الوصول", icon: MapPin },
  { key: "picked_up", ar: "تم استلام سيارتك", icon: Check },
  { key: "in_progress", ar: "بدء التنفيذ", icon: Sparkles },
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
  if (Number.isNaN(t.getTime())) return null;
  return t.toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" });
};
const fmtTime = (d?: string | null) => {
  if (!d) return null;
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return null;
  return t.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
};
const money = (v: unknown) => (v == null || v === "" ? null : `${Number(v).toFixed(2)} ج.م`);
const payMethod = (v?: string | null) => {
  if (!v) return null;
  const map: Record<string, string> = { cash: "كاش", instapay: "InstaPay", smart_wallet: "محفظة ذكية", bank_transfer: "تحويل بنكي" };
  return map[String(v).toLowerCase()] ?? v;
};
const payStatus = (v?: string | null) => {
  if (!v) return null;
  const map: Record<string, string> = { unpaid: "غير مدفوع", paid: "مدفوع", awaiting_proof: "بانتظار إثبات الدفع", rejected: "مرفوض", refunded: "مسترد" };
  return map[String(v).toLowerCase()] ?? v;
};

function MapStrip({ live, label, sub }: { live: boolean; label: string; sub?: string }) {
  return (
    <div className="pp-map">
      <svg viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden="true">
        <rect width="400" height="160" fill="#0a1424" />
        <g stroke="rgba(255,255,255,.06)" strokeWidth="1">
          {[24, 62, 100, 138].map((y) => <line key={y} x1="0" y1={y} x2="400" y2={y} />)}
          {[52, 118, 186, 254, 322].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="160" />)}
        </g>
        <g stroke="rgba(255,255,255,.11)" strokeWidth="3" fill="none">
          <path d="M-10 108 C 80 108, 96 44, 180 44 S 300 96, 410 62" />
          <path d="M40 -10 C 40 40, 120 60, 150 160" />
        </g>
        <path d="M-10 108 C 80 108, 96 44, 180 44 S 300 96, 410 62" fill="none"
          stroke={live ? "rgba(217,189,141,.85)" : "rgba(217,189,141,.24)"} strokeWidth="3"
          strokeDasharray={live ? "0" : "6 8"} strokeLinecap="round" />
        <circle cx="180" cy="44" r="7" fill={live ? "#2563eb" : "#1e2d47"} stroke="rgba(217,189,141,.9)" strokeWidth="2" />
        <circle cx="330" cy="80" r="4" fill="rgba(217,189,141,.75)" />
      </svg>
      <div className="pp-map-label">
        <span><b>{label}</b>{sub ? ` · ${sub}` : ""}</span>
        <span>{live ? "مباشر" : "غير نشط"}</span>
      </div>
    </div>
  );
}

function TabBar({ active }: { active: "home" | "subs" | "track" }) {
  return (
    <nav className="pp-tabs" aria-label="القائمة الرئيسية">
      <a className={"pp-tab" + (active === "home" ? " on" : "")} href="?screen=dashboard"><Home size={20} /><span>الرئيسية</span></a>
      <a className={"pp-tab" + (active === "subs" ? " on" : "")} href="?screen=subscription"><Package size={20} /><span>الاشتراك</span></a>
      <button className="pp-nfc" type="button" aria-label="Tap NFC TapWash"><Nfc size={26} /></button>
      <a className={"pp-tab" + (active === "track" ? " on" : "")} href="?screen=track"><ClipboardList size={20} /><span>تتبع</span></a>
      <button className="pp-tab" type="button"><Menu size={20} /><span>القائمة</span></button>
    </nav>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="pp-row">
      <span className="pp-row-label">{label}</span>
      <b className={value ? "" : "is-empty"}>{value ?? "—"}</b>
    </div>
  );
}

export function PremiumPreview() {
  const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const [screen] = useState(() => params.get("screen") ?? "dashboard");
  const sample = params.get("sample") === "1";
  const cardFace = params.get("card") === "black" ? "black" : "blue";

  const { user } = useSession();
  const { data: profile } = useProfile(user?.id);
  const { data: sub } = useMySubscription(user?.id);
  const { data: washes } = useMyWashes(user?.id);
  const { data: cards } = useMyCards(user?.id);
  const { data: packages } = usePackages();
  const [orders, setOrders] = useState<any[]>([]);
  const [contact, setContact] = useState<{ employee_name: string | null; employee_phone: string | null } | null>(null);
  const [nextWash, setNextWash] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    let alive = true;
    void (async () => {
      const { data } = await (supabase as any)
        .from("booking_requests")
        .select("id,customer_name,customer_phone,wash_type,scheduled_at,amount,payment_method,payment_status,status,car_type,car_brand,car_model,car_color,plate_number,address,location_url,latitude,longitude,notes,created_at,updated_at")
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
      const { data: w } = await (supabase as any).rpc("customer_next_wash");
      if (alive) setNextWash(w?.scheduled_at ?? null);
    })();
    return () => { alive = false; };
  }, [user?.id]);

  const day = 86400000;
  const sampleOrder = {
    id: "4f8a21c9", wash_type: "غسيل سيارة كامل", status: "on_the_way",
    scheduled_at: new Date(Date.now() + 2 * 3600000).toISOString(),
    amount: 250, payment_method: "cash", payment_status: "paid",
    car_brand: "—", car_model: "—", car_color: "—", plate_number: "—",
    address: "—", latitude: null, longitude: null,
  };
  const sampleSub = {
    status: "active", total_washes: 8, used_washes: 2,
    start_date: new Date(Date.now() - 10 * day).toISOString(),
    end_date: new Date(Date.now() + 50 * day).toISOString(),
    packages: { title_ar: "باقة بريميوم", title_en: "Premium" } as any,
  };

  const realActive = orders.find((o: any) => normalize(o.status) !== "completed") ?? null;
  const viewSub: any = sample ? sampleSub : sub;
  const viewOrder: any = sample ? sampleOrder : realActive;
  const viewContact = sample ? null : contact;

  const name = profile?.full_name || user?.email || "—";
  const active = String(viewSub?.status ?? "").toLowerCase() === "active";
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

  const benefitSource = (packages ?? []).find((p: any) => p.is_active !== false) ?? (packages ?? [])[0];
  const clip = (v: string) => {
    const first = v.split(/[.\-–]/)[0].trim();
    return first.length > 44 ? first.slice(0, 44).trimEnd() + "…" : first;
  };
  const benefits: string[] = String(benefitSource?.features_ar ?? benefitSource?.features_en ?? "")
    .split(",").map((v) => clip(v.trim())).filter(Boolean).slice(0, 5);

  const vehicle = viewOrder
    ? [viewOrder.car_brand, viewOrder.car_model, viewOrder.car_color].filter((v) => v && v !== "—").join(" · ") || null
    : null;
  const plate = viewOrder?.plate_number && viewOrder.plate_number !== "—" ? viewOrder.plate_number : null;
  const orderNo = viewOrder ? String(viewOrder.id).slice(0, 8).toUpperCase() : null;

  const tier = active ? "عضو بريميوم" : "بدون اشتراك";

  return (
    <div className="pp" dir="rtl">
      <div className="pp-shell">
        <header className="pp-top">
          <div className="pp-brand">
            <img src={LOGO} alt="TapWash" />
            <b>TapWash</b>
            <div className="pp-nav">
              <a className={screen === "dashboard" ? "on" : ""} href="?screen=dashboard">الرئيسية</a>
              <a className={screen === "subscription" ? "on" : ""} href="?screen=subscription">الاشتراك</a>
              <a className={screen === "track" ? "on" : ""} href="?screen=track">تتبع الطلب</a>
            </div>
          </div>
          <div className="pp-top-actions">
            <span className={"pp-tier" + (active ? "" : " off")}><Crown size={13} />{tier}</span>
            <span className="pp-icon-btn"><Bell size={17} /></span>
          </div>
        </header>

        {sample && <div className="pp-hello"><span className="pp-sample">بيانات تجريبية للعرض فقط · الطلب والسيارة نموذج، بيانات الدليفري غير مُختلقة</span></div>}

        {screen === "dashboard" && (
          <>
            <div className="pp-hello">
              <p>أهلاً بعودتك</p>
              <h1>{name}</h1>
            </div>
            <div className="pp-grid">
              <div className="pp-col">
                <section className="pp-hero">
                  <p className="pp-eyebrow">الغسلات المتبقية</p>
                  <div className="pp-figure">
                    <b>{remaining}</b>
                    <span>من {total || "—"} غسلة</span>
                  </div>
                  <div className="pp-bar"><i style={{ width: `${total ? Math.min((remaining / total) * 100, 100) : 0}%` }} /></div>
                  <div className="pp-hero-foot">
                    <span>الاشتراك ينتهي: <b>{expiry ?? "—"}</b></span>
                    <span>{planName ?? "بدون باقة نشطة"}</span>
                  </div>
                </section>

                <div className={"pp-cardwrap " + cardFace}>
                  <CustomerNfcGlassCard cards={cards} customerName={profile?.full_name} remaining={viewSub ? remaining : null} />
                </div>
              </div>

              <div className="pp-col">
                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>طلبك الحالي</h3><small>{viewOrder ? stageLabel : "لا يوجد طلب"}</small></div>
                  {viewOrder ? (
                    <>
                      <div className="pp-order">
                        <span className="pp-order-ico"><Car size={20} /></span>
                        <div className="pp-order-meta">
                          <b><span className="pp-dot" />{viewOrder.wash_type || "خدمة TapWash"}</b>
                          <span dir="ltr" className="pp-mono">{orderNo}</span>
                        </div>
                        <ChevronLeft size={18} color="#8fa2bd" />
                      </div>
                      <div className="pp-actions">
                        <a className="pp-btn blue wide" href="?screen=track"><Navigation size={15} />تتبع مباشر</a>
                      </div>
                      <MapStrip live label={stageLabel ?? ""} sub={orderNo ?? undefined} />
                    </>
                  ) : (
                    <>
                      <div className="pp-order">
                        <span className="pp-order-ico idle"><Car size={20} /></span>
                        <div className="pp-order-meta">
                          <b><span className="pp-dot idle" />لا يوجد طلب جارٍ</b>
                          <span>سيظهر طلبك هنا لحظة الحجز</span>
                        </div>
                      </div>
                      <div className="pp-actions">
                        <a className="pp-btn ghost wide" href="/book">احجز غسلة</a>
                      </div>
                      <MapStrip live={false} label="لا يوجد طلب جارٍ" />
                    </>
                  )}
                </section>

                <div className="pp-dates">
                  <div className="pp-date"><small>الغسلة القادمة</small><b>{fmtDate(viewNextWash) ?? "غير محددة"}</b></div>
                  <div className="pp-date"><small>تاريخ الانتهاء</small><b>{expiry ?? "—"}</b></div>
                </div>
              </div>
            </div>
          </>
        )}

        {screen === "subscription" && (
          <>
            <div className="pp-hello"><p>الاشتراك</p><h1>باقتك ومزاياها</h1></div>
            <div className="pp-grid">
              <div className="pp-col">
                <section className="pp-hero">
                  <p className="pp-eyebrow">الغسلات المتبقية</p>
                  <div className="pp-figure"><b>{remaining}</b><span>من {total || "—"} غسلة</span></div>
                  <div className="pp-bar"><i style={{ width: `${total ? Math.min((remaining / total) * 100, 100) : 0}%` }} /></div>
                  <div className="pp-hero-foot">
                    <span>البداية: <b>{fmtDate(viewSub?.start_date) ?? "—"}</b></span>
                    <span>الانتهاء: <b>{expiry ?? "—"}</b></span>
                  </div>
                </section>
                <div className={"pp-cardwrap " + cardFace}>
                  <CustomerNfcGlassCard cards={cards} customerName={profile?.full_name} remaining={viewSub ? remaining : null} />
                </div>
              </div>
              <div className="pp-col">
                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>الباقة</h3><small>التفاصيل</small></div>
                  <div className="pp-package">
                    <div>
                      <b>{planName ?? "لا توجد باقة مسندة"}</b>
                      <span>{viewSub ? `${used} مستخدمة من ${total}` : "لم يتم تفعيل باقة على هذا الحساب"}</span>
                    </div>
                    <span className={"pp-badge" + (active ? "" : " off")}>{active ? <><Check size={12} />نشط</> : "غير نشط"}</span>
                  </div>
                  <div className="pp-tiles">
                    <div className="pp-tile"><b>{remaining}</b><span>غسلات متبقية</span></div>
                    <div className="pp-tile"><b>{fmtDate(viewSub?.end_date) ?? "—"}</b><span>الانتهاء</span></div>
                    <div className="pp-tile"><b>{benefits.length || "—"}</b><span>مزايا</span></div>
                  </div>
                  <div className="pp-panel-head" style={{ marginTop: 18 }}><h3>المزايا</h3><small>{benefitSource?.title_ar ?? ""}</small></div>
                  {benefits.length ? (
                    <ul className="pp-benefits">
                      {benefits.map((b) => <li key={b}><span className="pp-check"><Check size={12} /></span>{b}</li>)}
                    </ul>
                  ) : <p className="pp-empty">لا توجد مزايا مسجلة لهذه الباقة.</p>}
                  <div className="pp-actions">
                    <a className="pp-btn gold" href="/packages"><Sparkles size={15} />تجديد الاشتراك</a>
                    <a className="pp-btn ghost" href="?screen=dashboard">عرض التفاصيل</a>
                  </div>
                </section>
              </div>
            </div>
          </>
        )}

        {screen === "track" && (
          <>
            <div className="pp-hello">
              <p>تتبع الطلب</p>
              <h1>{viewOrder ? (viewOrder.wash_type || "خدمة TapWash") : "لا يوجد طلب جارٍ"}</h1>
            </div>
            <div className="pp-grid">
              <div className="pp-col">
                <section className="pp-panel">
                  <div className="pp-panel-head">
                    <h3 dir="ltr" className="pp-mono">{orderNo ? `#${orderNo}` : "—"}</h3>
                    <small>{viewOrder ? stageLabel : "بدون طلب"}</small>
                  </div>
                  <MapStrip live={Boolean(viewOrder)} label={viewOrder ? stageLabel ?? "" : "لا يوجد طلب جارٍ"} sub={viewOrder?.address && viewOrder.address !== "—" ? viewOrder.address : undefined} />
                  <div className="pp-times">
                    <Row label="الوقت المتوقع للوصول" value={null} />
                    <Row label="الوقت المتوقع للتسليم" value={null} />
                    <Row label="موعد الغسيل" value={viewOrder ? `${fmtDate(viewOrder.scheduled_at) ?? "—"} · ${fmtTime(viewOrder.scheduled_at) ?? "—"}` : null} />
                  </div>
                </section>

                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>الدليفري</h3><small>TapWash</small></div>
                  <div className="pp-driver">
                    <span className="pp-avatar">{String(viewContact?.employee_name ?? "T").slice(0, 1)}</span>
                    <div className="pp-driver-meta">
                      <b>{viewContact?.employee_name ?? "دليفري TapWash"}</b>
                      <span dir={viewContact?.employee_phone ? "ltr" : undefined}>
                        {viewContact?.employee_phone ?? "الرقم هيظهر أول ما يتم التعيين"}
                      </span>
                    </div>
                    <div className="pp-driver-actions">
                      {viewContact?.employee_phone ? (
                        <>
                          <a className="pp-round primary" href={`tel:${viewContact.employee_phone}`} aria-label="اتصال"><Phone size={17} /></a>
                          <a className="pp-round" href={`https://wa.me/${viewContact.employee_phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" aria-label="محادثة"><MessageCircle size={17} /></a>
                        </>
                      ) : (
                        <>
                          <button className="pp-round primary" type="button" disabled aria-label="اتصال"><Phone size={17} /></button>
                          <button className="pp-round" type="button" disabled aria-label="محادثة"><MessageCircle size={17} /></button>
                        </>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              <div className="pp-col">
                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>مراحل الطلب</h3><small>{viewOrder ? "الحالة الحالية" : "بدون طلب"}</small></div>
                  <ol className="pp-time">
                    {stages.map((s, i) => {
                      const Icon = s.icon;
                      const state = viewOrder ? (i < stageIndex ? "done" : i === stageIndex ? "now" : "") : "";
                      return (
                        <li key={s.key} className={state}>
                          <span className="pp-step">{state === "done" ? <Check size={10} /> : <Icon size={11} />}</span>
                          <b>{s.ar}</b>
                          <span>{viewOrder ? (i === stageIndex ? "الآن" : i < stageIndex ? "تم" : "بالانتظار") : "—"}</span>
                        </li>
                      );
                    })}
                  </ol>
                </section>

                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>تفاصيل الطلب</h3><Receipt size={16} color="#8fa2bd" /></div>
                  <div className="pp-times">
                    <Row label="السيارة" value={vehicle} />
                    <Row label="اللوحة" value={plate} />
                    <Row label="المبلغ" value={viewOrder ? money(viewOrder.amount) : null} />
                    <Row label="طريقة الدفع" value={payMethod(viewOrder?.payment_method)} />
                    <Row label="حالة الدفع" value={payStatus(viewOrder?.payment_status)} />
                    <Row label="العنوان" value={viewOrder?.address && viewOrder.address !== "—" ? viewOrder.address : null} />
                  </div>
                  {viewOrder && viewOrder.latitude && viewOrder.longitude ? (
                    <a className="pp-btn ghost wide" style={{ marginTop: 12 }} href={`https://maps.google.com/?q=${viewOrder.latitude},${viewOrder.longitude}`} target="_blank" rel="noreferrer"><MapPin size={15} />فتح الموقع</a>
                  ) : (
                    <p className="pp-note"><Clock3 size={12} /> الخريطة هتظهر أول ما يكون للطلب موقع محفوظ.</p>
                  )}
                </section>
              </div>
            </div>
          </>
        )}

        <p className="pp-note">
          معاينة تصميم فقط · الكارت هو نفس كارت الموقع بدون أي تعديل على وجهه · الخريطة رسم توضيحي وليست تتبعاً مباشراً.
        </p>
      </div>
      <TabBar active={screen === "subscription" ? "subs" : screen === "track" ? "track" : "home"} />
    </div>
  );
}
