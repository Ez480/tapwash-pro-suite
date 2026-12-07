import { useEffect, useMemo, useState } from "react";
import {
  Bell, Car, Check, ChevronLeft, ClipboardList, Crown,
  Home, Menu, MessageCircle, Navigation, Nfc, Package, Phone, Sparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { useMyEmployee, useMySubscription, useMyWashes, usePackages, useProfile } from "@/lib/data";
import "./premium.css";

const LOGO = "/icons/tapwash-logo.svg";

const orderStages = [
  { key: "pending", ar: "تم استلام طلبك" },
  { key: "confirmed", ar: "تم تأكيد الطلب" },
  { key: "on_the_way", ar: "TapWash في الطريق إليك" },
  { key: "arrived", ar: "تم الوصول" },
  { key: "picked_up", ar: "تم استلام سيارتك" },
  { key: "in_progress", ar: "جاري تنفيذ الغسلة" },
  { key: "completed", ar: "تم الانتهاء" },
];

function stageIndex(status: unknown) {
  const v = String(status ?? "").toLowerCase();
  if (["new", "created", "pending", "requested"].includes(v)) return 0;
  if (["approved", "confirmed", "accepted", "assigned"].includes(v)) return 1;
  if (["on_the_way", "on-the-way", "out_for_delivery"].includes(v)) return 2;
  if (["arrived"].includes(v)) return 3;
  if (["picked_up", "picked-up", "pickup", "collected"].includes(v)) return 4;
  if (["in_progress", "washing", "processing", "started"].includes(v)) return 5;
  if (["completed", "delivered", "finished", "closed"].includes(v)) return 6;
  return 0;
}

const fmtShort = (d?: string | null) => {
  if (!d) return null;
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return null;
  return t.toLocaleDateString("ar-EG", { day: "numeric", month: "short" });
};
const fmt = (d?: string | null) => {
  if (!d) return null;
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return null;
  return t.toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" });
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
        <path
          d="M-10 108 C 80 108, 96 44, 180 44 S 300 96, 410 62"
          fill="none"
          stroke={live ? "rgba(217,189,141,.85)" : "rgba(217,189,141,.28)"}
          strokeWidth="3"
          strokeDasharray={live ? "0" : "6 8"}
          strokeLinecap="round"
        />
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

export function PremiumPreview() {
  const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const [screen] = useState(() => params.get("screen") ?? "dashboard");
  const sample = params.get("sample") === "1";
  const { user } = useSession();
  const { data: profile } = useProfile(user?.id);
  const { data: sub } = useMySubscription(user?.id);
  const { data: washes } = useMyWashes(user?.id);
  const { data: packages } = usePackages();
  const { data: employee } = useMyEmployee(user?.id);
  const [order, setOrder] = useState<any>(null);
  const [nextWash, setNextWash] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    let alive = true;
    void (async () => {
      const { data } = await (supabase as any)
        .from("booking_requests")
        .select("*")
        .eq("customer_id", user.id)
        .not("status", "in", "(closed,rejected,cancelled)")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (alive) setOrder(data ?? null);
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
    id: "sample", serial_number: "TW-4821", title: "غسيل سيارة كامل", status: "on_the_way",
    scheduled_at: new Date(Date.now() + 2 * 3600000).toISOString(), payment_status: "مدفوع",
  };
  const sampleEmployee = { full_name: "فريق TapWash", job_title: "فريق التنفيذ" };

  const viewSub: any = sample ? sampleSub : sub;
  const viewOrder: any = sample ? sampleOrder : order;
  const viewEmployee: any = sample ? sampleEmployee : employee;
  const viewNextWash = sample ? new Date(Date.now() + 3 * day).toISOString() : nextWash;
  const viewLastWash = sample ? new Date(Date.now() - 6 * day).toISOString() : (washes ?? [])[0]?.washed_at ?? null;

  const name = profile?.full_name || user?.email || "—";
  const active = String(viewSub?.status ?? "").toLowerCase() === "active";
  const total = Number(viewSub?.total_washes ?? 0);
  const used = Number(viewSub?.used_washes ?? 0);
  const remaining = Math.max(total - used, 0);
  const planName = viewSub?.packages ? (viewSub.packages.title_ar || viewSub.packages.title_en) : null;
  const expiry = fmt(viewSub?.end_date);
  const lastWash = fmt(viewLastWash);
  const currentStage = viewOrder ? stageIndex(viewOrder.status) : -1;

  const benefitSource = (packages ?? []).find((p: any) => p.is_active !== false) ?? (packages ?? [])[0];
  const clip = (v: string) => {
    const first = v.split(/[.\-–]/)[0].trim();
    return first.length > 44 ? first.slice(0, 44).trimEnd() + "…" : first;
  };
  const benefits: string[] = String(benefitSource?.features_ar ?? benefitSource?.features_en ?? "")
    .split(",").map((v) => clip(v.trim())).filter(Boolean).slice(0, 5);
  const benefitOwner = benefitSource?.title_ar || benefitSource?.title_en || null;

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

        {screen === "dashboard" && (
          <>
            <div className="pp-hello">
              {sample && <span className="pp-sample">بيانات تجريبية للعرض فقط</span>}
              <p>أهلاً بعودتك</p>
              <h1>{name}</h1>
            </div>
            <div className="pp-grid">
              <div className="pp-col">
                <section className="pp-card">
                  <div className="pp-card-top">
                    <div>
                      <small>TapWash Membership</small>
                      <div className="pp-plan">{planName ?? "بدون باقة نشطة"}</div>
                    </div>
                    <span className="pp-crown"><Crown size={17} /></span>
                  </div>
                  <div className="pp-big">
                    <b>{remaining}</b>
                    <span>غسلة متبقية</span>
                  </div>
                  <div className="pp-card-foot">
                    <div>الاشتراك ينتهي<b>{expiry ?? "—"}</b></div>
                    <div>آخر غسلة<b>{lastWash ?? "—"}</b></div>
                    <span className="pp-nfc-mark"><Nfc size={14} /> NFC</span>
                  </div>
                </section>
                <div className="pp-dates">
                  <div className="pp-date"><small>الغسلة القادمة</small><b>{fmt(viewNextWash) ?? "غير محددة"}</b></div>
                  <div className="pp-date"><small>تاريخ الانتهاء</small><b>{expiry ?? "—"}</b></div>
                </div>
              </div>

              <div className="pp-col">
                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>طلبك الحالي</h3><small>تتبع مباشر</small></div>
                  {viewOrder ? (
                    <>
                      <div className="pp-order">
                        <span className="pp-order-ico"><Car size={20} /></span>
                        <div className="pp-order-meta">
                          <b><span className="pp-dot" />{viewOrder.title || "طلب غسيل سيارة"} {viewOrder.serial_number ? <span dir="ltr">{" #" + viewOrder.serial_number}</span> : ""}</b>
                          <span>{orderStages[currentStage]?.ar ?? "—"}</span>
                        </div>
                        <ChevronLeft size={18} color="#8fa2bd" />
                      </div>
                      <div className="pp-actions">
                        <a className="pp-btn blue wide" href="?screen=track"><Navigation size={15} />تتبع مباشر</a>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="pp-order">
                        <span className="pp-order-ico" style={{ background: "rgba(255,255,255,.05)", borderColor: "rgba(255,255,255,.10)", color: "#8fa2bd" }}><Car size={20} /></span>
                        <div className="pp-order-meta">
                          <b><span className="pp-dot idle" />لا يوجد طلب جارٍ</b>
                          <span>سيظهر طلبك هنا لحظة الحجز</span>
                        </div>
                      </div>
                      <div className="pp-actions">
                        <a className="pp-btn ghost wide" href="/book">احجز غسلة</a>
                      </div>
                    </>
                  )}
                  <MapStrip live={Boolean(viewOrder)} label={viewOrder ? orderStages[currentStage]?.ar ?? "طلبك" : "لا يوجد طلب جارٍ"} sub={viewOrder?.serial_number ? viewOrder.serial_number : undefined} />
                </section>
              </div>
            </div>
          </>
        )}

        {screen === "subscription" && (
          <>
            <div className="pp-hello">{sample && <span className="pp-sample">بيانات تجريبية للعرض فقط</span>}<p>الاشتراك</p><h1>باقتك ومزاياها</h1></div>
            <div className="pp-grid">
              <div className="pp-col">
                <section className="pp-card">
                  <div className="pp-card-top">
                    <div><small>TapWash Membership</small><div className="pp-plan">{planName ?? "بدون باقة نشطة"}</div></div>
                    <span className="pp-crown"><Crown size={17} /></span>
                  </div>
                  <div className="pp-big"><b>{remaining}</b><span>غسلة متبقية</span></div>
                  <div className="pp-card-foot">
                    <div>تاريخ البدء<b>{fmt(viewSub?.start_date) ?? "—"}</b></div>
                    <div>تاريخ الانتهاء<b>{expiry ?? "—"}</b></div>
                    <span className="pp-nfc-mark"><Nfc size={14} /> NFC</span>
                  </div>
                </section>
                <div className="pp-tiles">
                  <div className="pp-tile"><b>{remaining}</b><span>غسلات متبقية</span></div>
                  <div className="pp-tile"><b>{fmtShort(viewSub?.end_date) ?? "—"}</b><span>الانتهاء</span></div>
                  <div className="pp-tile"><b>{benefits.length || "—"}</b><span>مزايا</span></div>
                </div>
              </div>
              <div className="pp-col">
                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>الباقة</h3><small>التفاصيل</small></div>
                  <div className="pp-row">
                    <div className="pp-row-main">
                      <b>{planName ?? "لا توجد باقة مسندة"}</b>
                      <span>{viewSub ? `${used} مستخدمة من ${total}` : "لم يتم تفعيل باقة على هذا الحساب"}</span>
                    </div>
                    <span className={"pp-badge" + (active ? "" : " off")}>
                      {active ? <><Check size={12} />نشط</> : "غير نشط"}
                    </span>
                  </div>
                  <div className="pp-panel-head" style={{ marginTop: 18 }}>
                    <h3>المزايا</h3>
                    {benefitOwner ? <small>{benefitOwner}</small> : null}
                  </div>
                  {benefits.length ? (
                    <ul className="pp-benefits">
                      {benefits.map((b) => <li key={b}><span className="pp-check"><Check size={12} /></span>{b}</li>)}
                    </ul>
                  ) : (
                    <p className="pp-empty">لا توجد مزايا مسجلة لهذه الباقة.</p>
                  )}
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
            <div className="pp-hello">{sample && <span className="pp-sample">بيانات تجريبية للعرض فقط</span>}<p>تتبع الطلب</p><h1>{viewOrder ? (viewOrder.title || "طلب غسيل سيارة") : "لا يوجد طلب جارٍ"}</h1></div>
            <div className="pp-grid">
              <div className="pp-col">
                <section className="pp-panel">
                  <div className="pp-panel-head">
                    <h3 dir="auto">{viewOrder ? <span dir="ltr">{"#" + (viewOrder.serial_number ?? String(viewOrder.id).slice(0, 6))}</span> : "الخريطة"}</h3>
                    <small>{viewOrder ? orderStages[currentStage]?.ar : "غير نشط"}</small>
                  </div>
                  <MapStrip live={Boolean(viewOrder)} label={viewOrder ? orderStages[currentStage]?.ar ?? "" : "لا يوجد طلب جارٍ"} sub={viewOrder?.scheduled_at ? fmt(viewOrder.scheduled_at) ?? undefined : undefined} />
                  <div className="pp-dates">
                    <div className="pp-date"><small>الموعد</small><b>{fmt(viewOrder?.scheduled_at) ?? "—"}</b></div>
                    <div className="pp-date"><small>الدفع</small><b>{viewOrder?.payment_status ?? "—"}</b></div>
                  </div>
                </section>
                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>الفريق المسؤول</h3><small>TapWash</small></div>
                  <div className="pp-driver">
                    <span className="pp-avatar">{String(viewEmployee?.full_name ?? "T").slice(0, 1)}</span>
                    <div className="pp-driver-meta">
                      <b>{viewEmployee?.full_name ?? "غير معيّن"}</b>
                      <span>{viewEmployee?.job_title ?? "لم يُسند مسؤول لهذا الطلب"}</span>
                    </div>
                    <div className="pp-driver-actions">
                      <button className="pp-round primary" type="button" disabled={!viewEmployee} aria-label="اتصال"><Phone size={17} /></button>
                      <button className="pp-round" type="button" disabled={!viewEmployee} aria-label="محادثة"><MessageCircle size={17} /></button>
                    </div>
                  </div>
                  <p className="pp-note">أزرار الاتصال والمحادثة معطلة في هذه المعاينة.</p>
                </section>
              </div>
              <div className="pp-col">
                <section className="pp-panel">
                  <div className="pp-panel-head"><h3>مراحل الطلب</h3><small>{viewOrder ? "الحالة الحالية" : "بدون طلب"}</small></div>
                  <ol className="pp-time">
                    {orderStages.map((s, i) => (
                      <li key={s.key} className={viewOrder ? (i < currentStage ? "done" : i === currentStage ? "now" : "") : ""}>
                        <span className="pp-step">{i < currentStage ? <Check size={10} /> : i + 1}</span>
                        <b>{s.ar}</b>
                        <span>{viewOrder ? (i === currentStage ? "الآن" : i < currentStage ? "تم" : "بالانتظار") : "—"}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            </div>
          </>
        )}

        <p className="pp-note">
          معاينة تصميم فقط - البيانات المعروضة حقيقية من الحساب، والخريطة رسم توضيحي وليست تتبعاً مباشراً.
        </p>
      </div>
      <TabBar active={screen === "subscription" ? "subs" : screen === "track" ? "track" : "home"} />
    </div>
  );
}
