import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { solidDialogStyle } from "@/components/admin/solidDialog";
import { ResetLinkButton } from "@/components/admin/ResetLinkButton";

type Row = any;
type Tab = "summary" | "orders" | "shifts" | "edits" | "account";

const FIELD_AR: Record<string, string> = { full_name: "الاسم", job_title: "الوظيفة", branch: "الفرع", status: "الحالة", email: "الإيميل", phone: "الموبايل", national_id: "الرقم القومي", employee_id: "كود الموظف", user_id: "حساب الدخول", card_number: "رقم الكارت" };
const FIELD_EN: Record<string, string> = { full_name: "Name", job_title: "Job title", branch: "Branch", status: "Status", email: "Email", phone: "Phone", national_id: "National ID", employee_id: "Employee code", user_id: "Login account", card_number: "Card number" };

const DONE = ["completed", "cancelled"];

export function EmployeeProfileDialog({ employee, onClose }: { employee: Row | null; onClose: () => void }) {
  const { pick, fmtDate } = useI18n();
  const db = supabase as any;
  const [tab, setTab] = useState<Tab>("summary");
  const [tasks, setTasks] = useState<Row[]>([]);
  const [shifts, setShifts] = useState<Row[]>([]);
  const [log, setLog] = useState<Row[]>([]);
  const [logReady, setLogReady] = useState(true);
  const [loading, setLoading] = useState(false);
  const rowId = employee ? String(employee.id) : "";
  const userId = employee && employee.user_id ? String(employee.user_id) : "";

  useEffect(() => {
    if (!rowId) return;
    let alive = true;
    setTab("summary"); setLoading(true);
    void (async () => {
      const empty = Promise.resolve({ data: [], error: null });
      const [t, s, l] = await Promise.all([
        userId ? db.from("employee_tasks").select("*").eq("employee_id", userId).order("created_at", { ascending: false }).limit(60) : empty,
        userId ? db.from("employee_shifts").select("*").eq("employee_id", userId).order("started_at", { ascending: false }).limit(40) : empty,
        db.from("employee_change_log").select("*").eq("employee_row_id", rowId).order("created_at", { ascending: false }).limit(100),
      ]);
      if (!alive) return;
      setTasks(t.data ?? []); setShifts(s.data ?? []); setLog(l.data ?? []);
      setLogReady(!l.error);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [rowId, userId, db]);

  const label = (k: string) => pick(FIELD_EN[k] ?? k, FIELD_AR[k] ?? k);
  const who = (role: string) => role === "admin" ? pick("Admin", "الإدارة") : role === "employee" ? pick("Employee", "الموظف") : pick("System", "النظام");
  const val = (v: any) => v === null || v === undefined || v === "" ? "—" : String(v);
  const actionLabel = (a: string) => a === "insert" ? pick("Employee added", "تمت إضافة الموظف") : a === "delete" ? pick("Employee removed", "تم حذف الموظف") : pick("Employee updated", "تعديل بيانات الموظف");
  const details = (e: Row) => e.action === "update" ? Object.entries(e.changes ?? {}).map(([k, v]: [string, any]) => ({ k, from: v?.from, to: v?.to })) : [];
  const amountOf = (t: Row) => Number(t.collection_amount ?? t.amount ?? 0);
  const doneTasks = tasks.filter((t) => String(t.status ?? "").toLowerCase() === "completed");
  const openTasks = tasks.filter((t) => !DONE.includes(String(t.status ?? "").toLowerCase()));
  const collected = doneTasks.reduce((sum, t) => sum + amountOf(t), 0);
  const activeShift = shifts.find((s) => !s.ended_at);
  const tabs: { id: Tab; label: string }[] = [
    { id: "summary", label: pick("Summary", "ملخص") },
    { id: "orders", label: pick("Orders", "الأوردرات") },
    { id: "shifts", label: pick("Shifts", "الورديات") },
    { id: "edits", label: pick("Edits log", "التعديلات") },
    { id: "account", label: pick("Account", "الحساب") },
  ];
  const empty = (txt: string) => <p className="rounded-xl bg-muted p-4 text-center text-sm text-muted-foreground">{txt}</p>;
  const taskRow = (t: Row) => <div key={String(t.id)} className="rounded-xl border p-3 text-sm"><div className="flex items-center justify-between gap-2"><b>#{t.serial_number ?? String(t.id).slice(0, 8)} {t.title ?? ""}</b><Badge variant="outline">{String(t.status ?? "pending")}</Badge></div><div className="mt-1 text-muted-foreground">{t.created_at ? fmtDate(String(t.created_at)) : "—"} · {amountOf(t).toFixed(2)} EGP · {t.payment_method ?? "—"}</div></div>;
  const mins = (s: Row) => {
    const end = s.ended_at ? new Date(s.ended_at).getTime() : Date.now();
    const m = Math.max(0, Math.round((end - new Date(s.started_at).getTime()) / 60000));
    return Math.floor(m / 60) + pick("h ", "س ") + (m % 60) + pick("m", "د");
  };
  const stat = (n: string | number, l: string) => <div className="rounded-xl bg-muted p-2.5 text-center"><div className="text-lg font-bold">{n}</div><div className="text-[11px] text-muted-foreground">{l}</div></div>;

  return <Dialog open={Boolean(employee)} onOpenChange={(o) => { if (!o) onClose(); }}>
    <DialogContent style={solidDialogStyle} className="max-h-[90vh] overflow-y-auto border sm:max-w-2xl">
      {employee ? <>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary">{String(employee.full_name ?? "—").trim().charAt(0) || "—"}</span>
            <span className="min-w-0 flex-1 text-start"><span className="block truncate text-lg">{employee.full_name || "—"}</span><span className="block truncate text-xs font-normal text-muted-foreground" dir="ltr">{[employee.phone, employee.email].filter(Boolean).join(" · ") || "—"}</span></span>
            <Badge variant={String(employee.status ?? "active") === "active" ? "default" : "destructive"}>{String(employee.status ?? "active") === "active" ? pick("Active", "نشط") : pick("Inactive", "موقوف")}</Badge>
          </DialogTitle>
          <DialogDescription className="text-start">{[employee.job_title, employee.branch, employee.employee_id ? "#" + employee.employee_id : ""].filter(Boolean).join(" · ") || "—"}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {stat(openTasks.length, pick("Open orders", "أوردر مفتوح"))}
          {stat(doneTasks.length, pick("Completed", "اتنفذ"))}
          {stat(activeShift ? pick("On shift", "في وردية") : "—", pick("Shift", "الوردية"))}
        </div>
        <div className="grid grid-cols-5 gap-1 rounded-xl bg-muted p-1">{tabs.map((x) => <button key={x.id} type="button" onClick={() => setTab(x.id)} className={tab === x.id ? "rounded-lg bg-primary px-1 py-2 text-xs font-bold text-primary-foreground" : "rounded-lg px-1 py-2 text-xs font-semibold text-foreground"}>{x.label}</button>)}</div>
        {loading ? <p className="text-sm text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</p> : null}
        {tab === "summary" ? <div className="space-y-2 text-sm">
          {!userId ? empty(pick("No login account is linked to this employee, so orders and shifts are not available.", "الموظف ده مش مربوط بحساب دخول، فالأوردرات والورديات مش متاحة.")) : null}
          <div className="rounded-xl border p-3"><div className="text-muted-foreground">{pick("Collected on completed orders", "المحصّل من الأوردرات المنفذة")}</div><div className="text-lg font-bold">{collected.toFixed(2)} EGP</div></div>
          <div className="rounded-xl border p-3"><div className="text-muted-foreground">{pick("Last order", "آخر أوردر")}</div><div>{tasks[0] && tasks[0].created_at ? fmtDate(String(tasks[0].created_at)) : "—"}</div></div>
          <div className="rounded-xl border p-3"><div className="text-muted-foreground">{pick("National ID", "الرقم القومي")}</div><div dir="ltr" className="text-start">{val(employee.national_id)}</div></div>
        </div> : null}
        {tab === "orders" ? <div className="space-y-2">{tasks.length === 0 && !loading ? empty(pick("No orders.", "مفيش أوردرات.")) : null}{tasks.map(taskRow)}</div> : null}
        {tab === "shifts" ? <div className="space-y-2">{shifts.length === 0 && !loading ? empty(pick("No shifts.", "مفيش ورديات.")) : null}{shifts.map((s) => <div key={String(s.id)} className="rounded-xl border p-3 text-sm"><div className="flex items-center justify-between gap-2"><b>{s.started_at ? new Date(s.started_at).toLocaleString() : "—"}</b><Badge variant={s.ended_at ? "outline" : "default"}>{s.ended_at ? pick("Ended", "انتهت") : pick("Open", "مفتوحة")}</Badge></div><div className="mt-1 text-muted-foreground">{pick("Length", "المدة")}: {s.started_at ? mins(s) : "—"}</div></div>)}</div> : null}
        {tab === "edits" ? <div className="space-y-3">
          {!logReady ? empty(pick("The edit log is not switched on yet. Edits will appear here once it is.", "سجل التعديلات لسه متفعلش. التعديلات هتظهر هنا أول ما يتفعل.")) : null}
          {logReady && log.length === 0 && !loading ? empty(pick("No edits recorded yet.", "مفيش تعديلات متسجلة لسه.")) : null}
          {log.map((e) => <div key={String(e.id)} className="rounded-xl border border-s-4 border-s-primary p-3 text-sm"><div className="flex items-center justify-between gap-2"><b>{actionLabel(String(e.action))}</b><span className="text-xs text-muted-foreground">{who(String(e.actor_role))}</span></div><div className="mt-1 text-xs text-muted-foreground">{e.created_at ? new Date(e.created_at).toLocaleString() : "—"}</div>
            {details(e).map((d) => <div key={d.k} className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span className="font-semibold">{label(d.k)}:</span><span className="text-muted-foreground line-through">{val(d.from)}</span><span>→</span><span>{val(d.to)}</span></div>)}
          </div>)}
        </div> : null}
        {tab === "account" ? <div className="space-y-2">
          {userId ? <ResetLinkButton email={employee.email as string | null} /> : empty(pick("No login account is linked to this employee.", "مفيش حساب دخول مربوط بالموظف ده."))}
        </div> : null}
      </> : null}
    </DialogContent>
  </Dialog>;
}
