import { formatTime, formatDateTime } from "@/lib/format";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, CarFront, Clock3, Search, UserRound } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CancelOrderDialog, type CancelTarget } from "@/components/admin/CancelOrderDialog";
import { OrderEditButton } from "@/components/admin/OrderEditDialog";
import { toast } from "sonner";
import { friendlyError } from "@/lib/friendly-error";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAdminTable } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/admin/scheduled-orders")({ validateSearch: (search: Record<string, unknown>) => ({ q: typeof search["q"] === "string" ? search["q"] : undefined, date: typeof search["date"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search["date"]) ? search["date"] : undefined }), component: AdminScheduledOrders });

function cairoToday() {
  return new Intl.DateTimeFormat("en-CA", { numberingSystem: "latn", timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function cairoDayBounds(date: string) {
  const start = new Date(`${date}T00:00:00+03:00`);
  const end = new Date(`${date}T23:59:59.999+03:00`);
  return { start: start.toISOString(), end: end.toISOString() };
}

function AdminScheduledOrders() {
  const { pick, fmtDate } = useI18n();
  const initialSearch = (Route.useSearch as any)();
  const [selectedDate, setSelectedDate] = useState(initialSearch.date ?? cairoToday());
  const [tasks, setTasks] = useState<any[]>([]);
  const [search, setSearch] = useState<string>(initialSearch.q ?? "");
  const [loading, setLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<CancelTarget>(null);
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { data: profiles = [] } = useAdminTable("profiles", "*", "created_at");
  const { data: cars = [] } = useAdminTable("cars", "*", "created_at");

  const load = async () => {
    setLoading(true);
    try {
      const { start, end } = cairoDayBounds(selectedDate);
      const { data, error } = await (supabase as any)
        .from("employee_tasks")
        .select("*")
        .not("scheduled_at", "is", null)
        .gte("scheduled_at", start)
        .lte("scheduled_at", end)
        .order("scheduled_at", { ascending: true });
      if (error) throw error;
      setTasks(data ?? []);
    } finally {
      setLoading(false);
    }
  };

  const assignEmployee = async (task: any, employeeId: string) => {
    const { error } = await (supabase as any).rpc("assign_order", { p_task: task.id, p_employee: employeeId });
    if (error) { toast.error(friendlyError(error.message)); void load(); return; }
    toast.success(task.employee_id ? pick("Order transferred to the new employee.", "تم تحويل الأوردر للموظف الجديد.") : pick("Order converted to a task for the employee.", "تم تحويل الأوردر لمهمة للموظف."));
    void load();
  };

  const cairoInput = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" }).format(new Date(iso)).replace(" ", "T");
  const cairoToIso = (v: string) => { const g = new Date(v + ":00Z"); const loc = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "medium" }).format(g).replace(" ", "T"); return new Date(g.getTime() - (Date.parse(loc + "Z") - g.getTime())).toISOString(); };
  const changeDate = async (task: any, value: string) => {
    if (!value) { toast.error(pick("Choose a date and time.", "اختر التاريخ والوقت.")); return; }
    const iso = cairoToIso(value);
    if (iso === new Date(task.scheduled_at).toISOString()) { toast.message(pick("Same date, nothing changed.", "نفس الموعد، لم يتغير شيء.")); return; }
    const { error } = await (supabase as any).from("employee_tasks").update({ scheduled_at: iso }).eq("id", task.id).not("status", "in", "(completed,cancelled)");
    if (error) { toast.error(friendlyError(error.message)); return; }
    toast.success(pick("Order date changed.", "تم تغيير موعد الأوردر."));
    void load();
  };
  useEffect(() => { void load(); }, [selectedDate]);
  useEffect(() => {
    const scheduleReload = () => {
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
      reloadTimer.current = setTimeout(() => { reloadTimer.current = null; void load(); }, 250);
    };
    const channel = supabase.channel("admin-scheduled-orders-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "employee_tasks" }, scheduleReload)
      .subscribe();
    return () => {
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
      void supabase.removeChannel(channel);
    };
  }, [selectedDate]);

  const q = search.trim().toLowerCase();
  const filteredTasks = useMemo(() => tasks.filter((task: any) => !q || JSON.stringify(task).toLowerCase().includes(q)), [tasks, q]);
  const employee = (task: any) => profiles.find((p: any) => p.id === task.employee_id);
  const car = (task: any) => cars.find((c: any) => c.id === task.car_id);
  const carLabel = (c: any) => c ? [c.brand, c.model, c.color, c.plate_number].filter(Boolean).join(" · ") || "—" : "—";
  const orderType = (task: any) => task.subscription_id ? pick("Subscription", "اشتراك") : task.offer_id ? pick("Offer", "عرض") : pick("Service order", "أوردر خدمة");

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><span className="inline-flex size-11 items-center justify-center rounded-2xl border border-white/50 bg-white/35 text-primary shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/10"><CalendarDays className="size-5"/></span><div><h1 className="text-2xl font-bold">{pick("Scheduled orders", "أوردارات مجدولة")}</h1><p className="text-sm text-muted-foreground">{pick("Orders scheduled for the selected execution date.", "كل الأوردرات التي حدد المدير لها موعد تنفيذ في التاريخ المختار.")}</p></div></div>
      <div className="flex items-center gap-2"><label htmlFor="scheduled-date" className="text-sm font-semibold">{pick("Execution date", "تاريخ التنفيذ")}</label><Input id="scheduled-date" type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)} className="w-auto"/></div>
    </div>

    <div className="relative"><Search className="absolute start-3 top-3 size-4 text-muted-foreground"/><Input className="ps-9" value={search} onChange={e=>setSearch(e.target.value)} placeholder={pick("Search scheduled orders", "ابحث في الأوردرات المجدولة")}/></div>

    <div className="grid gap-4 sm:grid-cols-3"><div className="panel p-5"><p className="text-sm text-muted-foreground">{pick("Selected date", "التاريخ المحدد")}</p><p className="mt-2 text-lg font-bold">{selectedDate}</p></div><div className="panel p-5"><p className="text-sm text-muted-foreground">{pick("Scheduled orders", "الأوردرات المجدولة")}</p><p className="mt-2 text-3xl font-bold">{filteredTasks.length}</p></div><div className="panel p-5"><p className="text-sm text-muted-foreground">{pick("Completed", "تم التنفيذ")}</p><p className="mt-2 text-3xl font-bold">{filteredTasks.filter((x:any)=>x.status==="completed").length}</p></div></div>

    <CancelOrderDialog target={cancelTarget} onClose={() => setCancelTarget(null)} onDone={() => void load()} />
    <section className="panel p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">{pick("Orders for this execution date", "أوردرات تاريخ التنفيذ")}</h2>{loading&&<span className="text-sm text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</span>}</div>
      <div className="space-y-4">
        {filteredTasks.map((x:any)=>{const emp=employee(x);const c=car(x);return <article key={x.id} className="rounded-2xl border border-border p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><b className="text-lg">#{x.serial_number || x.id.slice(0,8)}</b><Badge variant={x.subscription_id ? "default" : "secondary"}>{orderType(x)}</Badge><Badge variant="outline">{x.status || "pending"}</Badge>{x.payment_hold && <Badge variant="destructive">{pick("On hold: payment rejected", "معلّق: الدفع مرفوض")}</Badge>}</div><div className="mt-2 font-semibold">{x.customer_name || "—"}</div><div className="text-sm text-muted-foreground">{x.customer_phone || "—"} · {x.customer_email || "—"}</div></div><div className="rounded-xl border bg-muted/30 px-3 py-2 text-sm font-semibold"><Clock3 className="me-1 inline size-4"/>{x.scheduled_at ? `${fmtDate(x.scheduled_at)} · ${formatTime(x.scheduled_at)}` : "—"}</div></div>
          <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><b>{pick("Order number", "رقم الأوردر")}:</b> {x.serial_number || x.id}</div>
            <div><b>{pick("Customer name", "اسم العميل")}:</b> {x.customer_name || "—"}</div>
            <div><b>{pick("Customer phone", "رقم العميل")}:</b> {x.customer_phone || "—"}</div>
            <div><b>Email:</b> {x.customer_email || "—"}</div>
            <div><b>{pick("Order type", "نوع الأوردر")}:</b> {orderType(x)}</div>
            <div><b>{pick("Package / offer", "الباقة / العرض")}:</b> {x.offer_name || x.package_name || x.wash_type || "—"}</div>
            <div><b>{pick("Amount", "المبلغ")}:</b> {Number(x.collection_amount ?? x.amount ?? 0).toFixed(2)} EGP</div>
            <div><b>{pick("Payment", "الدفع")}:</b> {x.payment_method || "—"} · {x.payment_status || "—"}</div>
            <div className="sm:col-span-2"><b>{pick("Car details", "تفاصيل العربية")}:</b> {c ? <span className="inline-flex items-center gap-1"><CarFront className="ms-1 inline size-4"/>{carLabel(c)}</span> : "—"}</div>
            <div className="sm:col-span-2"><b>{pick("Employee", "الموظف")}:</b> <span className="inline-flex items-center gap-1"><UserRound className="ms-1 inline size-4"/>{emp?.full_name || emp?.email || x.employee_name || "—"} · ID: {x.employee_id || "—"}</span></div>
            <div className="sm:col-span-2"><b>{pick("Address", "العنوان")}:</b> {x.location_text || x.address || "—"}</div>
            <div className="sm:col-span-2 lg:col-span-4"><b>{pick("Notes", "ملاحظات")}:</b> {x.notes || "—"}</div>
          </div>
          {x.status !== "completed" && x.status !== "cancelled" && <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-3 text-sm"><b>{x.employee_id ? pick("Transfer to another employee", "تحويل لموظف آخر") : pick("Convert to task", "تحويل إلى مهمة")}:</b><select key={String(x.employee_id)} className="h-10 min-w-52 rounded-md border bg-background px-3" defaultValue="" onChange={e => { if (e.target.value) void assignEmployee(x, e.target.value); }}><option value="">{pick("Choose employee", "اختر الموظف")}</option>{profiles.filter((p: any) => p.role === "employee" && p.status !== "suspended" && p.id !== x.employee_id).map((p: any) => <option key={p.id} value={p.id}>{p.full_name || p.email}</option>)}</select></div>}
          {x.status !== "completed" && x.status !== "cancelled" && x.scheduled_at && <form key={String(x.scheduled_at)} className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-3 text-sm" onSubmit={e => { e.preventDefault(); void changeDate(x, String(new FormData(e.currentTarget).get("d") || "")); }}><b>{pick("Change date and time", "تغيير الموعد")}:</b><input name="d" type="datetime-local" className="h-10 rounded-md border bg-background px-3" defaultValue={cairoInput(x.scheduled_at)} /><Button size="sm" type="submit" variant="outline">{pick("Save date", "حفظ الموعد")}</Button></form>}
          {x.status !== "completed" && x.status !== "cancelled" && <div className="mt-3 flex flex-wrap gap-2"><OrderEditButton task={x} onDone={() => void load()} /><Button size="sm" variant="destructive" onClick={() => setCancelTarget({ taskId: x.id, label: "#" + (x.serial_number || String(x.id).slice(0, 8)) })}>{pick("Cancel order", "إلغاء الأوردر")}</Button></div>}
          <div className="mt-4 text-xs text-muted-foreground">{x.created_at ? `${pick("Order created", "وقت إنشاء الأوردر")}: ${formatDateTime(x.created_at)}` : ""}</div>
        </article>})}
        {!loading&&!filteredTasks.length&&<div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{pick("No scheduled orders for this date.", "لا توجد أوردرات مجدولة في هذا التاريخ.")}</div>}
      </div>
    </section>
  </div>;
}
