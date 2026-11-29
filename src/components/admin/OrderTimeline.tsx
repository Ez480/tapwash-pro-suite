import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";

type EventRow = { id: string; action: string; from_value: string | null; to_value: string | null; actor: string | null; note: string | null; created_at: string };

export function OrderTimeline({ taskId }: { taskId: string }) {
  const { pick } = useI18n();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [events, setEvents] = useState<EventRow[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [cancelReason, setCancelReason] = useState<string | null>(null);

  const toggle = async () => {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (events || busy) return;
    setBusy(true);
    const { data } = await (supabase as any).from("order_events").select("id, action, from_value, to_value, actor, note, created_at").eq("task_id", taskId).order("created_at", { ascending: true });
    const rows: EventRow[] = data ?? [];
    const ids = new Set<string>();
    rows.forEach((r) => { if (r.actor) ids.add(r.actor); if ((r.action === "assigned" || r.action === "transferred")) { if (r.from_value) ids.add(r.from_value); if (r.to_value) ids.add(r.to_value); } });
    if (ids.size) {
      const { data: profs } = await (supabase as any).from("profiles").select("id, full_name").in("id", Array.from(ids));
      const map: Record<string, string> = {};
      (profs ?? []).forEach((p: any) => { map[String(p.id)] = String(p.full_name || p.id).slice(0, 40); });
      setNames(map);
    }
    const { data: taskRow } = await (supabase as any).from("employee_tasks").select("cancel_reason").eq("id", taskId).maybeSingle();
    setCancelReason(taskRow?.cancel_reason ?? null);
    setEvents(rows);
    setBusy(false);
  };

  const who = (id: string | null) => (id ? names[id] || String(id).slice(0, 8) : "—");
  const fieldLabel = (k: string | null) => (({ collection_amount: pick("Price", "السعر"), location_text: pick("Address", "العنوان"), notes: pick("Notes", "ملاحظات"), car_brand: pick("Car brand", "ماركة العربية"), car_model: pick("Car model", "الموديل"), car_color: pick("Car color", "اللون"), plate_number: pick("Plate number", "رقم اللوحة") } as any)[String(k)] ?? k ?? "—");
  const when = (v: string | null) => (v ? formatDateTime(v) : "—");
  const label = (e: EventRow) => {
    if (e.action === "created") return pick("Order created", "تم إنشاء الأوردر");
    if (e.action === "assigned") return pick("Assigned to ", "اتعيّن للموظف ") + who(e.to_value);
    if (e.action === "transferred") return pick("Transferred from ", "اتحوّل من ") + who(e.from_value) + pick(" to ", " إلى ") + who(e.to_value);
    if (e.action === "cancelled") return pick("Cancelled", "اتلغى") + (e.note ? " — " + e.note : "") + (cancelReason ? " — " + pick("Reason: ", "السبب: ") + cancelReason : "");
    if (e.action === "status_changed") return pick("Status: ", "الحالة: ") + (e.from_value || "—") + " ← " + (e.to_value || "—");
    if (e.action === "rescheduled") return pick("Date changed: ", "اتغيّر الموعد: ") + when(e.from_value) + " ← " + when(e.to_value);
    if (e.action === "payment_status_changed") return pick("Payment status: ", "حالة الدفع: ") + (e.from_value || "—") + " ← " + (e.to_value || "—");
    if (e.action === "payment_method_changed") return pick("Payment method: ", "طريقة الدفع: ") + (e.from_value || "—") + " ← " + (e.to_value || "—");
    if (e.action === "payment_hold") return e.to_value === "on" ? pick("Put on hold: payment rejected", "اتوقّف: الدفع مرفوض") : pick("Hold released", "اتفك الإيقاف");
    if (e.action === "edited") return pick("Edited ", "تعديل ") + fieldLabel(e.note) + ": " + (e.from_value || "—") + " ← " + (e.to_value || "—");
    return e.action;
  };

  return (
    <div className="mt-3">
      <Button size="sm" variant="outline" onClick={() => void toggle()}>{open ? pick("Hide order history", "إخفاء سجل الأوردر") : pick("Order history", "سجل الأوردر")}</Button>
      {open && (
        <div className="mt-3 space-y-2 border-s ps-4">
          {busy && <p className="text-sm text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</p>}
          {events && events.length === 0 && <p className="text-sm text-muted-foreground">{pick("No recorded events for this order yet.", "لا توجد أحداث مسجّلة لهذا الأوردر بعد.")}</p>}
          {(events ?? []).map((e) => (
            <div key={e.id} className="text-sm">
              <div className="font-semibold">{label(e)}</div>
              <div className="text-xs text-muted-foreground">{formatDateTime(e.created_at)} · {pick("By", "بواسطة")} {who(e.actor)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
