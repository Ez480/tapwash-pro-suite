import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BriefcaseBusiness, CalendarClock, ChevronLeft, Droplets, Package, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AppTopbar } from "@/components/app/Shell";
import { ProfileEditor } from "@/components/app/ProfileEditor";
import { CustomerNfcGlassCard } from "@/components/app/CustomerNfcGlassCard";
import { MyCars } from "@/components/app/MyCars";
import { MobileTrackLine } from "@/components/app/MobileTracking";
import { TrackMapGL } from "@/components/app/TrackMapGL";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useSession, useUserRoles } from "@/lib/auth";
import "@/customer-mobile.css";
import { useMyCards, useMyEmployee, useMySubscription, useMyWashes, useProfile } from "@/lib/data";

type CurrentOrder = Record<string, any>;
type EmployeeInfo = { employee_id: string | null; job_title: string | null; full_name: string | null };

const orderStages = [
  { key: "pending", en: "Your order has been received", ar: "تم استلام طلبك", icon: "📥" },
  { key: "confirmed", en: "Your order has been confirmed", ar: "تم تأكيد طلبك", icon: "✅" },
  { key: "on_the_way", en: "TapWash is on the way", ar: "TapWash في الطريق", icon: "🚗" },
  { key: "arrived", en: "TapWash has arrived", ar: "تم الوصول", icon: "📍" },
  { key: "picked_up", en: "Your car has been received", ar: "تم استلام سيارتك", icon: "🔑" },
  { key: "in_progress", en: "Service has started", ar: "بدء التنفيذ", icon: "✨" },
  { key: "completed", en: "Finished", ar: "تم الانتهاء", icon: "🏁" },
];
const activationStages = [
  { key: "received", en: "Your request has been received", ar: "تم استلام طلبك", icon: "📥" },
  { key: "payment", en: "Payment is being confirmed", ar: "جاري تأكيد الدفع", icon: "💳" },
  { key: "confirmed", en: "Order confirmed", ar: "تأكيد الطلب", icon: "✅" },
  { key: "activated", en: "Package activation", ar: "تفعيل الباقة", icon: "🎉" },
];
const requestStages = [
  { key: "payment", en: "Payment is being confirmed", ar: "جاري تأكيد المدفوعات", icon: "💳" },
  { key: "confirmed", en: "Request confirmed", ar: "تم تأكيد الطلب", icon: "✅" },
  { key: "activated", en: "Activated", ar: "تم التفعيل", icon: "🎉" },
];
function ProfileRow({ label, value, ltr = false }: { label: string; value: string; ltr?: boolean }) {
  return <div className="flex items-start justify-between gap-3 border-b border-border/50 pb-2 last:border-0 last:pb-0">
    <span className="text-xs text-muted-foreground">{label}</span>
    <span dir={ltr ? "ltr" : undefined} className={"max-w-[62%] font-semibold" + (ltr ? "" : " text-end")}>{value}</span>
  </div>;
}

function MobileProfilePage({ profile, user, pick }: { profile: any; user: any; pick: (en: string, ar: string) => string }) {
  const name = profile?.full_name || user?.email || "";
  const initial = String(name).trim().slice(0, 1).toUpperCase();
  return <div className="px-4 pb-4 pt-4 sm:hidden">
    <h1 className="mb-4 text-xl font-black">{pick("My profile", "ملفي الشخصي")}</h1>
    <div className="rounded-3xl border border-white/60 bg-white/70 p-5 shadow-[0_18px_38px_-28px_rgba(15,23,42,.6)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06]">
      <div className="flex flex-col items-center text-center">
        {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="size-20 rounded-full object-cover" /> : <div className="flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 text-2xl font-bold text-white shadow-[0_12px_26px_-12px_rgba(37,99,235,.8)]">{initial}</div>}
        <p className="mt-3 text-lg font-black">{name}</p>
        <p className="text-xs text-muted-foreground">{user?.email}</p>
        <div className="mt-4 w-full"><ProfileEditor /></div>
      </div>
      <div className="mt-5 space-y-2.5 border-t border-border/60 pt-4 text-sm">
        <ProfileRow label={pick("Name", "الاسم")} value={profile?.full_name || "—"} />
        <ProfileRow label={pick("Phone", "رقم التليفون")} value={profile?.phone || "—"} ltr={Boolean(profile?.phone)} />
        <ProfileRow label={pick("Address", "العنوان")} value={profile?.address_text || "—"} />
      </div>
    </div>
    <div className="mt-5"><MyCars customerId={user?.id} /></div>
  </div>;
}

function RequestTracker({ title, stageIndex, stages, pick }: { title: string; stageIndex: number; stages: { key: string; en: string; ar: string; icon: string }[]; pick: (en: string, ar: string) => string }) {
  return <section className="panel mt-6 overflow-hidden p-0"><div className="border-b bg-primary/5 p-6"><p className="text-xs uppercase tracking-widest text-muted-foreground">{title}</p></div><div className="space-y-3 p-6">{stages.map((stage, i) => { const done = i <= stageIndex; const activeStage = i === stageIndex; return <div key={stage.key} className="flex items-center gap-3"><div className={`flex size-9 shrink-0 items-center justify-center rounded-full border ${done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>{stage.icon}</div><div className={`flex-1 rounded-xl px-3 py-2 ${activeStage ? "bg-primary/10 font-bold" : done ? "text-foreground" : "text-muted-foreground"}`}><p>{pick(stage.en, stage.ar)}</p>{activeStage && <p className="mt-0.5 text-xs font-normal text-primary">{pick("Current status", "الحالة الحالية")}</p>}</div></div>; })}</div></section>;
}
function normalizeOrderStatus(status: string | null | undefined) { const value = String(status ?? "pending").toLowerCase(); if (["new", "created", "pending", "requested"].includes(value)) return "pending"; if (["approved", "confirmed", "accepted", "assigned"].includes(value)) return "confirmed"; if (["on_the_way", "on-the-way", "out_for_delivery"].includes(value)) return "on_the_way"; if (["picked_up", "picked-up", "pickup", "collected", "courier_picked_up"].includes(value)) return "picked_up"; if (["arrived"].includes(value)) return "arrived"; if (["delivered"].includes(value)) return "completed"; if (["in_progress", "in-progress", "washing", "processing", "started"].includes(value)) return "in_progress"; if (["completed", "complete", "finished", "closed"].includes(value)) return "completed"; return "pending"; }

function MembershipGlassCard({ sub, total, remaining, used, statusLabel, pick, t }: { sub: any; total: number; remaining: number; used: number; statusLabel: (s?: string | null) => string; pick: (en: string, ar: string) => string; t: (key: string) => string }) {
  const packageName = sub?.packages ? pick(sub.packages.title_en, sub.packages.title_ar) : t("none");
  const status = String(sub?.status ?? "").toLowerCase();
  const statusDot = status === "active" ? "bg-blue-500" : status === "pending" ? "bg-amber-400" : "bg-red-500";
  return <section className="panel relative mt-6 overflow-hidden p-0 shadow-xl">
    <div className="absolute -left-16 -top-20 size-48 rounded-full bg-primary/10 blur-2xl" />
    <div className="absolute -bottom-20 -right-16 size-52 rounded-full bg-cyan-400/10 blur-2xl" />
    <div className="relative p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/80">TapWash Membership</p><h3 className="mt-1 text-xl font-black">{t("package")}</h3></div><Badge variant={status === "active" ? "default" : status === "pending" ? "secondary" : "destructive"} className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5"><span className={`size-2 rounded-full ${statusDot} ${status === "active" ? "animate-pulse" : ""}`} />{statusLabel(sub?.status)}</Badge></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/35 bg-white/20 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.05]"><div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Package className="size-5" /></div><p className="text-xs text-muted-foreground">{t("package")}</p><p className="mt-1 font-bold">{packageName}</p></div>
        <div className="rounded-2xl border border-white/35 bg-white/20 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.05]"><div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Droplets className="size-5" /></div><p className="text-xs text-muted-foreground">{t("remaining_washes")}</p><p className="mt-1 text-2xl font-black">{remaining}</p><p className="text-xs text-muted-foreground">{used} {pick("used", "مستخدمة")} / {total}</p></div>
        <div className="rounded-2xl border border-white/35 bg-white/20 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.05]"><div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles className="size-5" /></div><p className="text-xs text-muted-foreground">{t("subscription_status")}</p><p className="mt-1 font-bold">{statusLabel(sub?.status)}</p></div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-primary/10"><Progress value={total ? (used / total) * 100 : 0} className="h-full" /></div>
    </div>
  </section>;
}

function WashDateCards({ lastWash, nextWash, fmtDate, pick }: { lastWash: string | null; nextWash: string | null; fmtDate: (date: string | null) => string; pick: (en: string, ar: string) => string }) {
  const items = [{ icon: Droplets, title: pick("Last wash", "آخر غسلة"), value: fmtDate(lastWash), tone: "bg-blue-500/10 text-blue-500" }, { icon: CalendarClock, title: pick("Next wash", "الغسلة القادمة"), value: nextWash ? fmtDate(nextWash) : pick("Not scheduled", "غير محددة"), tone: "bg-cyan-500/10 text-cyan-500" }];
  return <div className="mt-4 grid gap-4 sm:grid-cols-2">{items.map(({ icon: Icon, title, value, tone }) => <div key={title} className="panel flex items-center gap-4 p-5"><div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${tone}`}><Icon className="size-6" /></div><div className="min-w-0"><p className="text-xs text-muted-foreground">{title}</p><p className="mt-1 truncate font-bold">{value}</p></div></div>)}</div>;
}

// deploy trigger 2026-12-05: rebuild after merge 35d658e
export function CustomerDashboard() {
  const { t, pick, fmtDate, lang, setLang } = useI18n(); const { user } = useSession(); const { data: profile } = useProfile(user?.id); const { data: sub } = useMySubscription(user?.id); const { data: washes } = useMyWashes(user?.id); const { data: cards } = useMyCards(user?.id); const { data: roles } = useUserRoles(user?.id); const { data: employeeData, isLoading: employeeQueryLoading, refetch: refetchEmployee } = useMyEmployee(user?.id);
  const [currentOrder, setCurrentOrder] = useState<CurrentOrder | null>(null); const [nextSubscriptionWash, setNextSubscriptionWash] = useState<string | null>(null); const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo | null>(null); const [employeeLoading, setEmployeeLoading] = useState(false);
  useEffect(() => { if (profile?.language && (profile.language === "ar" || profile.language === "en") && profile.language !== lang) setLang(profile.language); }, [profile?.language, lang, setLang]); useEffect(() => { setEmployeeInfo((employeeData as EmployeeInfo | null) ?? null); }, [employeeData]);
  const isAdmin = (roles ?? []).includes("admin"); const isEmployee = !isAdmin && (roles ?? []).includes("employee"); const total = sub?.total_washes ?? 0; const used = sub?.used_washes ?? 0; const remaining = Math.max(total - used, 0); const activeSubscription = String(sub?.status ?? "").toLowerCase() === "active"; const pendingSub = String(sub?.status ?? "").toLowerCase() === "pending"; const lastWash = activeSubscription ? (washes ?? []).find((wash: any) => wash.subscription_id === sub?.id)?.washed_at ?? null : null;
  const loadEmployee = async () => { if (!user?.id) return; setEmployeeLoading(true); try { const result = await refetchEmployee(); const employee = (result.data as EmployeeInfo | null) ?? null; setEmployeeInfo(employee); if (!employee && isEmployee) toast.error(pick("No employee record is linked to this account.", "لا يوجد سجل موظف مرتبط بهذا الحساب.")); } catch (error) { console.error("Employee load failed", error); setEmployeeInfo(null); if (isEmployee) toast.error(pick("Could not load employee information.", "تعذر تحميل بيانات الموظف.")); } finally { setEmployeeLoading(false); } };
  useEffect(() => { if (!user?.id) return; const channel = supabase.channel(`employee-data-${user.id}`).on("postgres_changes", { event: "*", schema: "public", table: "employees" }, () => void refetchEmployee()).subscribe(); return () => { void supabase.removeChannel(channel); }; }, [user?.id, refetchEmployee]);
  useEffect(() => { if (!user?.id || !activeSubscription || !sub?.id) { setNextSubscriptionWash(null); return; } let mounted = true; const loadNextWash = async () => { const { data } = await (supabase as any).rpc("customer_next_wash"); if (mounted) setNextSubscriptionWash(data?.scheduled_at ?? null); }; void loadNextWash(); const nextTimer = window.setInterval(() => void loadNextWash(), 30000); const channel = supabase.channel(`subscription-washes-${sub.id}`).on("postgres_changes", { event: "*", schema: "public", table: "employee_tasks", filter: `subscription_id=eq.${sub.id}` }, () => void loadNextWash()).subscribe(); return () => { mounted = false; window.clearInterval(nextTimer); void supabase.removeChannel(channel); }; }, [user?.id, sub?.id, activeSubscription]);
  const [pendingRequest, setPendingRequest] = useState<any>(null);
  useEffect(() => { if (!user?.id) return; let mounted = true; const loadRequest = async () => { const { data } = await (supabase as any).from("subscription_requests").select("*").eq("customer_id", user.id).eq("status", "pending").order("requested_at", { ascending: false }).limit(1).maybeSingle(); if (mounted) setPendingRequest(data ?? null); }; void loadRequest(); const channel = supabase.channel(`customer-sub-request-${user.id}`).on("postgres_changes", { event: "*", schema: "public", table: "subscription_requests", filter: `customer_id=eq.${user.id}` }, () => void loadRequest()).subscribe(); return () => { mounted = false; void supabase.removeChannel(channel); }; }, [user?.id]);
  useEffect(() => { if (!user?.id) return; let mounted = true; const loadOrder = async () => { const { data } = await (supabase as any).from("booking_requests").select("*").eq("customer_id", user.id).not("status", "in", "(closed,rejected,cancelled)").or("status.neq.completed,updated_at.gte." + new Date(Date.now() - 2 * 3600 * 1000).toISOString()).order("updated_at", { ascending: false }).limit(1).maybeSingle(); if (mounted) setCurrentOrder((cur: CurrentOrder | null) => data ?? (cur && cur["__sub"] ? cur : null)); }; void loadOrder(); const channel = supabase.channel(`customer-booking-order-${user.id}`).on("postgres_changes", { event: "*", schema: "public", table: "booking_requests", filter: `customer_id=eq.${user.id}` }, () => void loadOrder()).subscribe(); return () => { mounted = false; void supabase.removeChannel(channel); }; }, [user?.id]);
  useEffect(() => { if (!user?.id) return; let mounted = true; const loadSubWash = async () => { const { data: w } = await (supabase as any).rpc("customer_current_wash"); if (!mounted) return; setCurrentOrder((cur: CurrentOrder | null) => { if (cur && !cur["__sub"]) return cur; if (w && w.id) return { __sub: true, id: w.id, serial_number: w.serial_number, title: w.title, status: w.stage, scheduled_at: w.scheduled_at, updated_at: w.updated_at, payment_method: "cash", payment_status: "paid" }; return null; }); }; void loadSubWash(); const timer = window.setInterval(() => void loadSubWash(), 30000); const ch = supabase.channel("customer-order-notices-" + user.id).on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: "customer_id=eq." + user.id }, () => void loadSubWash()).subscribe(); return () => { mounted = false; window.clearInterval(timer); void supabase.removeChannel(ch); }; }, [user?.id]);
  const statusLabel = (s?: string | null) => s === "active" ? t("active") : s === "expired" ? t("expired") : s === "cancelled" ? t("cancelled") : s === "pending" ? t("pending") : t("none"); const currentStage = orderStages.find(s => s.key === normalizeOrderStatus(currentOrder?.status)) ?? orderStages[0]; const currentIndex = Math.max(orderStages.findIndex(s => s.key === currentStage.key), 0);
  const mapDestination = currentOrder && !currentOrder["__sub"] && Number.isFinite(Number(currentOrder.latitude)) && Number.isFinite(Number(currentOrder.longitude)) && Number(currentOrder.latitude) !== 0 && Number(currentOrder.longitude) !== 0 ? { lat: Number(currentOrder.latitude), lng: Number(currentOrder.longitude) } : null;
  const dashHash = useRouterState({ select: (st) => st.location.hash }); const mobileProfile = String(dashHash).replace("#", "") === "profile";
  const onlineOrderAwaiting = Boolean(currentOrder && String(currentOrder["payment_method"] ?? "cash") !== "cash" && String(currentOrder["payment_status"] ?? "") !== "paid");
  const onlineOrderStageIndex = currentOrder && String(currentOrder["payment_status"] ?? "") === "paid" ? 1 : 0;
  const requestStageIndex = pendingRequest ? (String(pendingRequest["payment_status"] ?? "") === "paid" ? 2 : 1) : 0;
  // the card floats over the seam between the photo and the page: it stays still, the shine
  // is a CSS animation on its face, and scrolling only shrinks it and pins it under the top.
  // Phone only - the desktop layout keeps its own column.
  const dashRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = dashRef.current;
    if (!root) return;
    const phone = window.matchMedia("(max-width: 639px)");
    const slot = root.querySelector<HTMLElement>(".cp-card-slot");
    const card = root.querySelector<HTMLElement>(".cp-float-card");
    if (!slot || !card) return;
    let anchor = 0;
    const measure = () => {
      if (card.classList.contains("is-pinned")) return;
      anchor = slot.getBoundingClientRect().top + window.scrollY;
    };
    const onScroll = () => {
      if (!phone.matches) {
        card.classList.remove("is-pinned");
        slot.style.height = "";
        root.style.removeProperty("--cp-p");
        return;
      }
      const y = window.scrollY || 0;
      const p = Math.min(1, Math.max(0, (y - anchor + 150) / 150));
      root.style.setProperty("--cp-p", p.toFixed(3));
      const pinned = card.classList.contains("is-pinned");
      if (!pinned && anchor > 0 && y >= anchor - 8) {
        slot.style.height = card.getBoundingClientRect().height + "px";
        card.classList.add("is-pinned");
      } else if (pinned && y < anchor - 8) {
        card.classList.remove("is-pinned");
        slot.style.height = "";
      }
    };
    const onResize = () => { measure(); onScroll(); };
    measure();
    const settle = window.setTimeout(onResize, 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(settle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <div className="customer-dashboard min-h-screen bg-background"><AppTopbar title={t("my_membership")} extra={isAdmin ? <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex"><Link to="/admin"><ShieldCheck className="me-1.5 size-4" />{t("nav_admin")}</Link></Button> : null} />{mobileProfile ? <MobileProfilePage profile={profile} user={user} pick={pick} /> : null}
    <div className={"mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:grid lg:grid-cols-5 lg:items-start lg:gap-x-6" + (mobileProfile ? " hidden sm:grid" : "")}>
    <div className="tw-cust-welcome px-1 pb-3 pt-1 sm:hidden"><p className="text-xl font-medium text-muted-foreground">{pick("Welcome back", "مرحبا بعودتك")}</p><h2 className="text-3xl font-black leading-tight" dir="auto">{profile?.full_name || user?.email}</h2></div>
    <div className="panel animate-fade-up hidden flex-wrap items-center gap-5 p-6 sm:flex lg:col-span-5">{profile?.avatar_url ? <img src={profile.avatar_url} alt={profile.full_name || "avatar"} className="size-16 rounded-2xl object-cover" /> : <div className="surface-blue flex size-16 items-center justify-center rounded-2xl font-display text-xl font-bold shadow-luxe">{(profile?.full_name || user?.email || "T").slice(0, 1).toUpperCase()}</div>}<div className="min-w-0"><p className="text-xs uppercase tracking-widest text-muted-foreground">{t("welcome_back")}</p><h2 className="truncate text-2xl font-bold">{profile?.full_name || user?.email}</h2><div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Badge variant={profile?.status === "active" ? "default" : "destructive"}>{profile?.status === "active" ? t("active") : t("suspended")}</Badge>{isEmployee && <Badge variant="secondary">{pick("Employee", "موظف")}</Badge>}{isAdmin && <Badge variant="secondary">{pick("Admin", "مدير")}</Badge>}{profile?.phone && <span>{profile.phone}</span>}</div></div><div className="ms-auto flex flex-wrap gap-2"><ProfileEditor /></div></div>
    <CustomerNfcGlassCard cards={cards} customerName={profile?.full_name} remaining={pendingSub ? null : remaining} />
    {currentOrder && mapDestination ? <section className="tw-customer-live-section lg:col-span-5" aria-label={pick("Live order tracking", "تتبع الطلب المباشر")}>
      <div className="tw-customer-live-map-shell">
        <div className="tw-customer-live-map"><TrackMapGL orderId={String(currentOrder.id)} destination={mapDestination} /></div>
        <div className="tw-customer-live-map-label">
          <span className="tw-customer-live-pulse" />
          <div><p>{pick("TAPWASH LIVE", "تاب واش مباشر")}</p><strong>{pick(currentStage.en, currentStage.ar)}</strong></div>
        </div>
        <div className="tw-customer-live-map-caption">
          <span>{pick("Your delivery destination", "موقع استلام سيارتك")}</span>
          <strong>{currentOrder.address || pick("Saved order location", "الموقع المسجل للطلب")}</strong>
        </div>
      </div>
      <div className="tw-customer-live-stages">
        <div className="tw-customer-live-heading"><div><span>{pick("ORDER JOURNEY", "رحلة طلبك")}</span><h3>{pick("Follow every step", "تابع كل خطوة")}</h3></div><span className="tw-customer-live-number">#{String(currentOrder.serial_number || currentOrder.id).slice(0, 8).toUpperCase()}</span></div>
        <div className="tw-customer-live-steps">{orderStages.map((stage, index) => <div key={stage.key} className={index < currentIndex ? "is-done" : index === currentIndex ? "is-current" : ""}><span>{index < currentIndex ? "✓" : String(index + 1).padStart(2, "0")}</span><small>{pick(stage.en, stage.ar)}</small></div>)}</div>
        <p className="tw-customer-live-hint">{pick("Courier location refreshes automatically when a live GPS signal is available.", "موقع الدليفري بيتحدث تلقائيًا عند توفر إشارة GPS مباشرة.")}</p>
      </div>
    </section> : null}
    <div className="lg:col-span-3">
    {sub && !pendingSub && <MembershipGlassCard sub={sub} total={total} remaining={remaining} used={used} statusLabel={statusLabel} pick={pick} t={t} />}
    {(pendingSub || (pendingRequest && !sub)) ? <RequestTracker title={pick("Confirmation stages", "مراحل تأكيد طلبك")} stageIndex={requestStageIndex} stages={activationStages} pick={pick} /> : null}
    <div className="hidden sm:block"><MyCars customerId={user?.id} /></div>
    {activeSubscription && <WashDateCards lastWash={lastWash} nextWash={nextSubscriptionWash} fmtDate={fmtDate} pick={pick} />}
    {(isEmployee || employeeInfo) && <section className="panel mt-6 p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><BriefcaseBusiness className="size-5 text-primary" /><div><h3 className="text-lg font-bold">{pick("Employee information", "بيانات الموظف")}</h3><p className="text-sm text-muted-foreground">{pick("Managed by management and read-only for employees.", "هذه البيانات يتم تعديلها من المدير فقط.")}</p></div></div><Button variant="outline" size="sm" onClick={() => void loadEmployee()} disabled={employeeLoading || employeeQueryLoading}><RefreshCw className={`me-1.5 size-4 ${(employeeLoading || employeeQueryLoading) ? "animate-spin" : ""}`} />{pick("Refresh", "تحديث")}</Button></div>{employeeInfo ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><div className="rounded-xl border p-4"><span className="text-xs text-muted-foreground">{pick("Employee ID", "رقم ID الموظف")}</span><p className="mt-1 font-semibold">{employeeInfo.employee_id || "—"}</p></div><div className="rounded-xl border p-4"><span className="text-xs text-muted-foreground">{pick("Full name", "الاسم كامل")}</span><p className="mt-1 font-semibold">{employeeInfo.full_name || "—"}</p></div><div className="rounded-xl border p-4"><span className="text-xs text-muted-foreground">{pick("Job title", "المسمى الوظيفي")}</span><p className="mt-1 font-semibold">{employeeInfo.job_title || "—"}</p></div></div> : <div className="rounded-xl border p-5 text-sm text-muted-foreground">{employeeLoading || employeeQueryLoading ? pick("Loading employee information...", "جاري تحميل بيانات الموظف...") : pick("No employee information is linked to this account yet.", "لا توجد بيانات موظف مرتبطة بهذا الحساب حتى الآن.")}</div>}</section>}
    {currentOrder && onlineOrderAwaiting ? <Link to="/orders" className="block sm:pointer-events-none"><RequestTracker title={pick("Current order", "الطلب الحالي")} stageIndex={onlineOrderStageIndex} stages={requestStages} pick={pick} /></Link> : currentOrder ? <Link to="/orders" className="block sm:pointer-events-none"><div className="mt-4 rounded-2xl bg-white p-4 shadow-[0_10px_28px_-18px_rgba(15,23,42,.4)] dark:bg-white/[0.07] sm:hidden"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="size-3 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(34,197,94,.18)]" /><span className="text-base font-bold">{pick("Your order", "طلبك")} {currentOrder.serial_number ? `#${currentOrder.serial_number}` : ""}</span></div><ChevronLeft className="size-5 text-muted-foreground ltr:rotate-180" /></div><MobileTrackLine stages={orderStages} index={currentIndex} pick={pick} /></div><section className="panel mt-6 hidden overflow-hidden p-0 sm:block"><div className="border-b bg-primary/5 p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-muted-foreground">{pick("Current order", "الطلب الحالي")}</p><h3 className="mt-1 text-xl font-bold">{currentOrder.title || pick("Car wash order", "طلب غسيل سيارة")}</h3></div><Badge className="px-3 py-1">{pick(currentStage.en, currentStage.ar)}</Badge></div></div><div className="p-6"><div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><div><span className="text-xs text-muted-foreground">{pick("Order number", "رقم الطلب")}</span><p className="mt-1 font-semibold">{currentOrder.serial_number ? `#${currentOrder.serial_number}` : String(currentOrder.id).slice(0, 8)}</p></div><div><span className="text-xs text-muted-foreground">{pick("Scheduled", "الموعد")}</span><p className="mt-1 font-semibold">{currentOrder.scheduled_at ? fmtDate(currentOrder.scheduled_at) : "—"}</p></div><div><span className="text-xs text-muted-foreground">{pick("Payment", "الدفع")}</span><p className="mt-1 font-semibold">{currentOrder.payment_status || "—"}</p></div><div><span className="text-xs text-muted-foreground">{pick("Last update", "آخر تحديث")}</span><p className="mt-1 font-semibold">{currentOrder.updated_at ? fmtDate(currentOrder.updated_at) : "—"}</p></div></div><div className="space-y-3">{orderStages.map((stage, i) => { const done = i <= currentIndex; const activeStage = i === currentIndex; return <div key={stage.key} className="flex items-center gap-3"><div className={`flex size-9 shrink-0 items-center justify-center rounded-full border ${done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>{stage.icon}</div><div className={`flex-1 rounded-xl px-3 py-2 ${activeStage ? "bg-primary/10 font-bold" : done ? "text-foreground" : "text-muted-foreground"}`}><p>{pick(stage.en, stage.ar)}</p>{activeStage && <p className="mt-0.5 text-xs font-normal text-primary">{pick("Current status", "الحالة الحالية")}</p>}</div></div>; })}</div></div></section></Link> : null}
    {sub && pendingSub ? null : sub ? <div className="panel mt-6 p-6"><div className="flex items-center justify-between text-sm"><span className="font-semibold">{t("used_washes")}</span><span className="text-muted-foreground">{used} / {total}</span></div><Progress value={total ? used / total * 100 : 0} className="mt-3" /><div className="mt-6 grid gap-4 sm:grid-cols-2"><div><p className="text-xs uppercase tracking-widest text-muted-foreground">{t("start_date")}</p><p className="mt-1 font-semibold">{fmtDate(sub.start_date)}</p></div><div><p className="text-xs uppercase tracking-widest text-muted-foreground">{t("end_date")}</p><p className="mt-1 font-semibold">{fmtDate(sub.end_date)}</p></div></div></div> : <div className="panel mt-6 p-8 text-center"><h3 className="text-xl font-bold">{t("no_subscription")}</h3><p className="mt-2 text-sm text-muted-foreground">{t("no_subscription_d")}</p><Button asChild className="mt-5"><Link to="/packages">{t("hero_cta")}</Link></Button></div>}
    </div>
  </div></div>;
}
