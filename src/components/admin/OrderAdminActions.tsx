import { useState } from "react";
import { toast } from "sonner";
import { friendlyError } from "@/lib/friendly-error";
import { Button } from "@/components/ui/button";
import { CancelOrderDialog, type CancelTarget } from "@/components/admin/CancelOrderDialog";
import { OrderEditButton } from "@/components/admin/OrderEditDialog";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAdminTable } from "@/lib/data";

const cairoInput = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" }).format(new Date(iso)).replace(" ", "T");
const cairoToIso = (v: string) => {
  const g = new Date(v + ":00Z");
  const loc = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "medium" }).format(g).replace(" ", "T");
  return new Date(g.getTime() - (Date.parse(loc + "Z") - g.getTime())).toISOString();
};

export function OrderAdminActions({ task, onChanged }: { task: any; onChanged: () => void }) {
  const { pick } = useI18n();
  const { data: profiles = [] } = useAdminTable("profiles", "*", "created_at");
  const [cancelTarget, setCancelTarget] = useState<CancelTarget>(null);
  if (!task || task.status === "completed" || task.status === "cancelled") return null;

  const assign = async (employeeId: string) => {
    const { error } = await (supabase as any).rpc("assign_order", { p_task: task.id, p_employee: employeeId });
    if (error) { toast.error(friendlyError(error.message)); onChanged(); return; }
    toast.success(task.employee_id ? pick("Order transferred to the new employee.", "تم تحويل الأوردر للموظف الجديد.") : pick("Order converted to a task for the employee.", "تم تحويل الأوردر لمهمة للموظف."));
    onChanged();
  };

  const changeDate = async (value: string) => {
    if (!value) { toast.error(pick("Choose a date and time.", "اختر التاريخ والوقت.")); return; }
    const iso = cairoToIso(value);
    if (task.scheduled_at && iso === new Date(task.scheduled_at).toISOString()) { toast.message(pick("Same date, nothing changed.", "نفس الموعد، لم يتغير شيء.")); return; }
    const { error } = await (supabase as any).from("employee_tasks").update({ scheduled_at: iso }).eq("id", task.id).not("status", "in", "(completed,cancelled)");
    if (error) { toast.error(friendlyError(error.message)); return; }
    toast.success(pick("Order date changed.", "تم تغيير موعد الأوردر."));
    onChanged();
  };

  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-3 text-sm">
        <b>{task.employee_id ? pick("Transfer to another employee", "تحويل لموظف آخر") : pick("Assign employee", "تعيين موظف")}:</b>
        <select key={String(task.employee_id)} className="h-10 min-w-52 rounded-md border bg-background px-3" defaultValue="" onChange={(e) => { if (e.target.value) void assign(e.target.value); }}>
          <option value="">{pick("Choose employee", "اختر الموظف")}</option>
          {profiles.filter((p: any) => p.role === "employee" && p.status !== "suspended" && p.id !== task.employee_id).map((p: any) => <option key={p.id} value={p.id}>{p.full_name || p.email}</option>)}
        </select>
      </div>
      <form key={String(task.scheduled_at)} className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-3 text-sm" onSubmit={(e) => { e.preventDefault(); void changeDate(String(new FormData(e.currentTarget).get("d") || "")); }}>
        <b>{pick("Change date and time", "تغيير الموعد")}:</b>
        <input name="d" type="datetime-local" className="h-10 rounded-md border bg-background px-3" defaultValue={task.scheduled_at ? cairoInput(task.scheduled_at) : ""} />
        <Button size="sm" type="submit" variant="outline">{pick("Save date", "حفظ الموعد")}</Button>
      </form>
      <div className="flex flex-wrap gap-2"><OrderEditButton task={task} onDone={onChanged} /><Button size="sm" variant="destructive" onClick={() => setCancelTarget({ taskId: task.id, label: "#" + (task.serial_number || String(task.id).slice(0, 8)) })}>{pick("Cancel order", "إلغاء الأوردر")}</Button></div>
      <CancelOrderDialog target={cancelTarget} onClose={() => setCancelTarget(null)} onDone={() => { setCancelTarget(null); onChanged(); }} />
    </div>
  );
}
