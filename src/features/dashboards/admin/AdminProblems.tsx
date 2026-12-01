import { Link } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

type Row = any;
type Data = { tasks: Row[]; payments: Row[]; requests: Row[]; support: Row[]; messages: Row[]; presence: Row[]; roles: Row[]; profiles: Row[]; bookings: Row[]; visitors: Row[]; events: Row[]; siteVisits: Row[]; siteVisitsTotal: number };
type Kind = "orders" | "payments" | "support" | "staff";
type Problem = { key: string; kind: Kind; title: string; sub: string; to: string; toLabel: string; urgent?: boolean };

const STUCK_MINUTES = 45;
const FAILED = ["failed", "rejected", "declined"];
const OPEN_TASK = ["pending", "accepted", "in_progress"];

export function AdminProblems() {
  const { pick } = useI18n();
  const db = supabase as any;
  const [filter, setFilter] = useState<"all" | Kind>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<Data>({ tasks: [], payments: [], requests: [], support: [], messages: [], presence: [], roles: [], profiles: [], bookings: [], visitors: [], events: [], siteVisits: [], siteVisitsTotal: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    const names = ["tasks", "payments", "requests", "support", "messages", "presence", "roles", "profiles", "bookings", "visitors", "events", "siteVisits", "siteVisitsTotal"];
    const results = await Promise.all([
      db.from("employee_tasks").select("*").order("updated_at", { ascending: false }).limit(300),
      db.from("payments").select("*").order("created_at", { ascending: false }).limit(300),
      db.from("subscription_requests").select("*").order("created_at", { ascending: false }).limit(300),
      db.from("support_messages").select("*").order("created_at", { ascending: false }).limit(2000),
      db.from("customer_messages").select("*").eq("is_read", false).order("created_at", { ascending: false }).limit(200),
      db.from("employee_presence").select("*").limit(500),
      db.from("user_roles").select("user_id").eq("role", "employee"),
      db.from("profiles").select("id,full_name,created_at").limit(2000),
      db.from("booking_requests").select("id,status,payment_status,payment_method,created_at").order("created_at", { ascending: false }).limit(300),
      db.from("user_presence").select("user_id,last_seen_at").limit(500),
      db.from("order_events").select("id,task_id,action,from_value,to_value,note,created_at").order("created_at", { ascending: false }).limit(12),
      db.from("site_visits").select("visitor_key,created_at").order("created_at", { ascending: false }).limit(2000),
      db.from("site_visits").select("*", { count: "exact", head: true }),
    ]);
    const next: any = { tasks: [], payments: [], requests: [], support: [], messages: [], presence: [], roles: [], profiles: [], bookings: [], visitors: [], events: [], siteVisits: [], siteVisitsTotal: 0 };
    const errors: string[] = [];
    results.forEach((r: any, i: number) => { next[names[i]!] = names[i] === "siteVisitsTotal" ? (r.count ?? 0) : (r.data ?? []); if (r.error) errors.push(String(r.error.message)); });
    setData(next);
    setError(errors.join(" | "));
    setLoading(false);
  }, [db]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const problems = useMemo<Problem[]>(() => {
    const out: Problem[] = [];
    const now = Date.now();
    const nameOf = (id: any) => (data.profiles ?? []).find((p: Row) => String(p.id) === String(id))?.full_name || "—";
    (data.tasks ?? []).forEach((task: Row) => {
      if (!OPEN_TASK.includes(String(task.status ?? "").toLowerCase())) return;
      if (task.scheduled_at && new Date(task.scheduled_at).getTime() > now) return;
      const age = Math.round((now - new Date(task.updated_at || task.created_at).getTime()) / 60000);
      if (!Number.isFinite(age) || age < STUCK_MINUTES) return;
      out.push({ key: `o-${task.id}`, kind: "orders", urgent: age >= 120, title: pick(`Order #${task.serial_number ?? String(task.id).slice(0, 8)} stuck for ${age} min`, `أوردر #${task.serial_number ?? String(task.id).slice(0, 8)} واقف من ${age} دقيقة`), sub: `${pick("Customer", "العميل")}: ${task.customer_name || "—"} · ${pick("Employee", "الموظف")}: ${task.employee_id ? nameOf(task.employee_id) : pick("not assigned", "غير معيّن")}`, to: "/admin/live-orders", toLabel: pick("Open live orders", "فتح متابعة الأوردرات") });
    });
    (data.payments ?? []).forEach((p: Row) => {
      if (!FAILED.includes(String(p.status ?? "").toLowerCase())) return;
      out.push({ key: `p-${p.id}`, kind: "payments", title: pick("Failed payment", "دفع فاشل"), sub: `${pick("Customer", "العميل")}: ${nameOf(p.customer_id)} · ${Number(p.amount ?? 0).toFixed(2)} EGP`, to: "/admin/payments", toLabel: pick("Open payments", "فتح المدفوعات") });
    });
    (data.requests ?? []).forEach((r: Row) => {
      if (!FAILED.includes(String(r.payment_status ?? "").toLowerCase())) return;
      out.push({ key: `r-${r.id}`, kind: "payments", title: pick("Subscription payment rejected", "دفع اشتراك مرفوض"), sub: `${pick("Customer", "العميل")}: ${nameOf(r.customer_id)} · ${Number(r.amount ?? 0).toFixed(2)} EGP`, to: "/admin/daily", toLabel: pick("Open today", "فتح صفحة اليوم") });
    });
    const unreadByEmployee = new Map<string, { n: number; last: string }>();
    (data.support ?? []).forEach((m: Row) => { if (m.sender_role === "employee" && !m.read_at) { const cur = unreadByEmployee.get(String(m.employee_id)); unreadByEmployee.set(String(m.employee_id), { n: (cur?.n ?? 0) + 1, last: cur?.last ?? m.created_at }); } });
    unreadByEmployee.forEach((v, id) => out.push({ key: `s-${id}`, kind: "support", title: pick(`${v.n} unread support message(s)`, `${v.n} رسالة دعم لم تُقرأ`), sub: `${pick("Employee", "الموظف")}: ${nameOf(id)}`, to: "/admin/support", toLabel: pick("Open support", "فتح الدعم") }));
    (data.messages ?? []).forEach((m: Row) => out.push({ key: `m-${m.id}`, kind: "support", title: pick("Unread customer message", "رسالة عميل لم تُقرأ"), sub: `${m.customer_name || "—"} · ${String(m.message ?? "").slice(0, 60)}`, to: "/admin/messages", toLabel: pick("Open messages", "فتح الرسائل") }));
    const employeeIds = (data.roles ?? []).map((r: Row) => String(r.user_id));
    employeeIds.forEach((id: string) => {
      const row = (data.presence ?? []).find((p: Row) => String(p.employee_id) === id);
      const fresh = Boolean(row?.is_online && now - new Date(row.updated_at).getTime() < 2 * 60 * 1000);
      if (fresh) return;
      const task = (data.tasks ?? []).find((t: Row) => String(t.employee_id) === id && OPEN_TASK.includes(String(t.status ?? "").toLowerCase()));
      if (!task) return;
      out.push({ key: `e-${id}`, kind: "staff", title: pick("Employee offline with an open order", "موظف أوفلاين ومعه أوردر"), sub: `${nameOf(id)} · #${task.serial_number ?? String(task.id).slice(0, 8)}`, to: "/admin/employees", toLabel: pick("Open employees", "فتح الموظفين") });
    });
    return out;
  }, [data, pick]);

  const cairoToday = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
  const isToday = (v: any) => Boolean(v) && new Date(String(v)).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }) === cairoToday;
  const nowMs = Date.now();
  const in10Days = nowMs + 10 * 24 * 60 * 60 * 1000;
  const openTasks = (data.tasks ?? []).filter((t: Row) => OPEN_TASK.includes(String(t.status ?? "").toLowerCase()));
  const todayVisits = (data.siteVisits ?? []).filter((v: Row) => isToday(v.created_at));
  const uniqueToday = new Set(todayVisits.map((v: Row) => String(v.visitor_key ?? ""))).size;
  const tilesVisitors: { n: number; label: string }[] = [
    { n: data.siteVisitsTotal || 0, label: pick("Total site visits", "إجمالي زيارات الموقع") },
    { n: todayVisits.length, label: pick("Visits today", "زيارات اليوم") },
    { n: uniqueToday, label: pick("Unique visitors today", "زوار فريدون اليوم") },
  ];
  const tilesAction: { n: number; label: string; to: string; tone: string }[] = [
    { n: (data.bookings ?? []).filter((b: Row) => String(b.status) === "pending").length, label: pick("Pending booking requests", "طلبات حجز معلقة"), to: "/admin/booking-requests", tone: "hot" },
    { n: (data.bookings ?? []).filter((b: Row) => String(b.payment_status) === "awaiting_proof").length + (data.payments ?? []).filter((p: Row) => String(p.status) === "pending").length, label: pick("Payments to confirm", "مدفوعات تحتاج تأكيد"), to: "/admin/payments", tone: "amber" },
    { n: (data.requests ?? []).filter((r: Row) => String(r.status) === "pending").length, label: pick("Subscription requests", "طلبات اشتراك"), to: "/admin/payments", tone: "amber" },
    { n: (data.messages ?? []).length, label: pick("Support messages", "رسائل دعم"), to: "/admin/messages", tone: "blue" },
  ];
  const tilesToday: { n: number; label: string; to: string; tone: string }[] = [
    { n: (data.tasks ?? []).filter((t: Row) => String(t.status ?? "").toLowerCase() === "completed" && isToday(t.updated_at ?? t.created_at)).length, label: pick("Completed today", "تم اليوم"), to: "/admin/live-orders", tone: "green" },
    { n: openTasks.filter((t: Row) => t.scheduled_at && isToday(t.scheduled_at)).length, label: pick("Executing today", "قيد التنفيذ اليوم"), to: "/admin/live-orders", tone: "blue" },
    { n: openTasks.filter((t: Row) => t.scheduled_at && new Date(String(t.scheduled_at)).getTime() > nowMs && new Date(String(t.scheduled_at)).getTime() <= in10Days).length, label: pick("Scheduled in 10 days", "مجدولة خلال 10 أيام"), to: "/admin/scheduled-orders", tone: "" },
    { n: openTasks.filter((t: Row) => String(t.status ?? "").toLowerCase() === "in_progress").length, label: pick("In progress now", "جارية الآن"), to: "/admin/live-orders", tone: "blue" },
  ];
  const tilesCustomers: { n: number; label: string; to: string; tone: string }[] = [
    { n: (data.profiles ?? []).filter((p: Row) => isToday(p.created_at)).length, label: pick("New customers today", "عملاء جدد اليوم"), to: "/admin/customers", tone: "" },
    { n: (data.visitors ?? []).filter((v: Row) => nowMs - new Date(String(v.last_seen_at)).getTime() < 5 * 60 * 1000).length, label: pick("Active now", "نشطون الآن"), to: "/admin/customer-monitor", tone: "green" },
  ];
  const tileTone = (tone: string) => tone === "hot" ? "border-destructive/40 bg-destructive/5 text-destructive" : tone === "amber" ? "text-amber-600" : tone === "blue" ? "text-primary" : tone === "green" ? "text-green-600" : "";
  const tile = (t: { n: number; label: string; to: string; tone: string }) => <Link key={t.label} to={t.to as any} className={`panel block p-4 transition hover:border-primary/40 ${t.tone === "hot" ? "border-destructive/40 bg-destructive/5" : ""}`}><div className={`text-3xl font-bold ${tileTone(t.tone)}`}>{t.n}</div><div className="mt-1 text-sm text-muted-foreground">{t.label}</div></Link>;
  const sectionHead = (title: string, n?: number) => <div className="mt-6 mb-2 flex items-center gap-2"><h3 className="text-sm font-bold">{title}</h3>{n !== undefined ? <Badge variant="secondary">{n}</Badge> : null}<div className="h-px flex-1 bg-border" /></div>;
  const eventText = (e: Row) => { const note = e.note ? ` · ${e.note}` : ""; return pick(`${e.action ?? "update"}${e.to_value ? " → " + e.to_value : ""}`, `${e.action ?? "تحديث"}${e.to_value ? " → " + e.to_value : ""}`) + note; };
  const activityText = (e: Row) => { const who = (id: any) => (data.profiles ?? []).find((p: Row) => String(p.id) === String(id))?.full_name || "—"; const note = e.note ? " · " + e.note : ""; const a = String(e.action ?? ""); const labels: Record<string, [string, string]> = { pending: ["Pending", "قيد الانتظار"], accepted: ["Accepted", "تم الاستلام"], in_progress: ["In progress", "جاري التنفيذ"], completed: ["Completed", "مكتمل"], confirmed: ["Confirmed", "تم التأكيد"], assigned: ["Assigned", "تم التكليف"], scheduled: ["Scheduled", "مجدول"], cancelled: ["Cancelled", "ملغي"], rejected: ["Rejected", "مرفوض"], paid: ["Paid", "مدفوع"], awaiting_proof: ["Awaiting confirmation", "في انتظار التأكيد"], failed: ["Failed", "فاشل"], cash: ["Cash", "كاش"], instapay: ["InstaPay", "InstaPay"], smart_wallet: ["Smart Wallet", "محفظة ذكية"], bank_transfer: ["Bank transfer", "تحويل بنكي"] }; const v = (x: any) => (x ? (labels[String(x)] ? pick(labels[String(x)]![0], labels[String(x)]![1]) : String(x)) : "—"); const d = (x: any) => { const t = x ? new Date(String(x)) : null; return t && !isNaN(t.getTime()) ? t.toLocaleString() : "—"; }; if (a === "created") return pick("Order created", "تم إنشاء أوردر") + note; if (a === "assigned") return pick("Assigned to ", "اتعيّن للموظف ") + who(e.to_value) + note; if (a === "transferred") return pick("Transferred to ", "اتحوّل إلى ") + who(e.to_value) + note; if (a === "cancelled") return pick("Cancelled", "اتلغى") + note; if (a === "status_changed") return pick("Status: ", "الحالة: ") + v(e.to_value) + note; if (a === "rescheduled") return pick("Date changed: ", "اتغيّر الموعد: ") + d(e.to_value) + note; if (a === "payment_status_changed") return pick("Payment status: ", "حالة الدفع: ") + v(e.to_value) + note; if (a === "payment_method_changed") return pick("Payment method: ", "طريقة الدفع: ") + v(e.to_value) + note; return pick("Update", "تحديث") + (e.to_value ? " → " + e.to_value : "") + note; };
  const count = (k: Kind) => problems.filter((p) => p.kind === k).length;
  const shown = problems.filter((p) => filter === "all" || p.kind === filter);
  const tabs: { id: "all" | Kind; label: string }[] = [
    { id: "all", label: pick("All", "الكل") },
    { id: "orders", label: pick("Orders", "أوردرات") },
    { id: "payments", label: pick("Payments", "مدفوعات") },
    { id: "support", label: pick("Support", "دعم") },
    { id: "staff", label: pick("Staff", "موظفين") },
  ];
  const cards: { kind: Kind; label: string; color: string }[] = [
    { kind: "orders", label: pick("Stuck orders", "أوردرات واقفة"), color: "text-amber-500" },
    { kind: "payments", label: pick("Failed payments", "دفع فاشل"), color: "text-destructive" },
    { kind: "support", label: pick("Open support", "دعم مفتوح"), color: "text-primary" },
    { kind: "staff", label: pick("Offline staff with orders", "موظف أوفلاين بأوردر"), color: "text-muted-foreground" },
  ];

  return <div>
    <div className="mb-6"><h2 className="font-display text-2xl font-bold">{pick("Dashboard", "لوحة الإدارة")}</h2><p className="mt-1 text-sm text-muted-foreground">{pick("Live status of requests, orders and customers. Tap any number to open its list.", "حالة الطلبات والأوردرات والعملاء لحظة بلحظة. اضغط على أي رقم لفتح قائمته.")}</p></div>
    {sectionHead(pick("Needs action", "يحتاج إجراء"), tilesAction.reduce((a, t) => a + t.n, 0))}
    <div className="grid grid-cols-2 gap-3">{tilesAction.map(tile)}</div>
    {sectionHead(pick("Today", "حركة اليوم"))}
    <div className="grid grid-cols-2 gap-3">{tilesToday.map(tile)}</div>
    {sectionHead(pick("Customers", "العملاء"))}
    <div className="grid grid-cols-2 gap-3">{tilesCustomers.map(tile)}</div>
    {sectionHead(pick("Site visitors", "زوار الموقع"))}
    <div className="grid grid-cols-3 gap-3">{tilesVisitors.map((t) => <div key={t.label} className="panel p-4"><div className="text-3xl font-bold text-primary">{t.n}</div><div className="mt-1 text-sm text-muted-foreground">{t.label}</div></div>)}</div>
    {sectionHead(pick("Latest activity", "آخر الأحداث"))}
    <div className="panel divide-y">{data.events.length === 0 && !loading ? <p className="p-4 text-center text-sm text-muted-foreground">{pick("No activity yet.", "لا توجد أحداث بعد.")}</p> : null}{data.events.map((e: Row) => <div key={String(e.id)} className="flex items-start justify-between gap-3 p-3 text-sm"><span className="min-w-0 flex-1"><b>{activityText(e)}</b></span><span className="shrink-0 text-xs text-muted-foreground">{e.created_at ? new Date(String(e.created_at)).toLocaleString() : "—"}</span></div>)}</div>
    <div className="mt-10 mb-6 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-display text-2xl font-bold">{pick("Problems", "المشاكل")}</h2><p className="mt-1 text-sm text-muted-foreground">{pick(`Orders count as stuck after ${STUCK_MINUTES} minutes without an update. Refreshes every minute.`, `الأوردر يعتبر واقف بعد ${STUCK_MINUTES} دقيقة بدون تحديث. بتتحدث كل دقيقة.`)}</p></div><Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={`me-1.5 size-4 ${loading ? "animate-spin" : ""}`} />{pick("Refresh", "تحديث")}</Button></div>
    {error ? <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</div> : null}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map((c) => <div key={c.kind} className="panel p-4"><div className={`text-3xl font-bold ${c.color}`}>{count(c.kind)}</div><div className="mt-1 text-sm text-muted-foreground">{c.label}</div></div>)}</div>
    <div className="mt-5 flex gap-2 overflow-x-auto pb-1">{tabs.map((tab) => <button key={tab.id} type="button" onClick={() => setFilter(tab.id)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${filter === tab.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>{tab.label}</button>)}</div>
    <div className="mt-4 space-y-3">
      {!loading && shown.length === 0 ? <div className="panel p-6 text-center text-sm text-muted-foreground">{pick("No problems right now.", "مفيش مشاكل دلوقتي.")}</div> : null}
      {shown.map((p) => <div key={p.key} className="panel p-4"><div className="flex items-start justify-between gap-3"><b>{p.title}</b>{p.urgent ? <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-500">{pick("Urgent", "عاجل")}</span> : null}</div><p className="mt-1 text-sm text-muted-foreground">{p.sub}</p><div className="mt-3"><Button asChild size="sm"><Link to={p.to as any}>{p.toLabel}</Link></Button></div></div>)}
    </div>
  </div>;
}
