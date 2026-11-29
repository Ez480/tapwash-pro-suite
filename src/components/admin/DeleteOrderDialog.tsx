import { useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export function DeleteOrderDialog({ target, onClose, onDone }: { target: { taskId: string; label?: string } | null; onClose: () => void; onDone: () => void }) {
  const { pick } = useI18n();
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  if (!target || typeof document === "undefined") return null;

  const close = () => { setReason(""); setPassword(""); onClose(); };
  const submit = async () => {
    if (busy) return;
    if (!reason.trim()) { toast.error(pick("Write the deletion reason.", "اكتب سبب الحذف.")); return; }
    if (!password) { toast.error(pick("Enter the cancel password.", "اكتب كلمة السر.")); return; }
    setBusy(true);
    const { data, error } = await (supabase as any).rpc("delete_order_record", { p_task: target.taskId, p_password: password, p_reason: reason.trim() });
    setBusy(false);
    if (error) { toast.error(pick("Could not delete the order.", "تعذر حذف الأوردر.")); return; }
    if (data === "ok") { toast.success(pick("Order deleted permanently. The deletion was logged.", "تم حذف الأوردر نهائيا وتسجيل الحذف.")); close(); onDone(); return; }
    if (data === "wrong_password") { toast.error(pick("Wrong password.", "كلمة السر غلط.")); setPassword(""); return; }
    if (data === "locked") { toast.error(pick("Too many wrong attempts. Try again in 10 minutes.", "محاولات غلط كتير. جرّب بعد 10 دقايق.")); return; }
    if (data === "no_password") { toast.error(pick("Set the cancel password first from Settings.", "حدد كلمة سر الإلغاء الأول من الإعدادات.")); return; }
    if (data === "reason_required") { toast.error(pick("Write the deletion reason.", "اكتب سبب الحذف.")); return; }
    if (data === "not_in_archive") { toast.error(pick("Only completed or cancelled orders can be deleted.", "الحذف للأوردرات المكتملة أو الملغاة فقط.")); return; }
    if (data === "not_found") { toast.error(pick("The order was already deleted.", "الأوردر اتحذف قبل كده.")); close(); onDone(); return; }
    toast.error(pick("Could not delete the order.", "تعذر حذف الأوردر."));
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={close}>
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border bg-background p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-destructive">{pick("Delete order permanently", "حذف الأوردر نهائيا")}</h3>
        {target.label ? <p className="mt-1 text-sm text-muted-foreground">{target.label}</p> : null}
        <p className="mt-2 text-sm">{pick("This cannot be undone. Only the order number, reason, your name and the time are kept in the deletion log.", "ده مينفعش يرجع. اللي بيتسجل بس رقم الأوردر والسبب واسمك والوقت.")}</p>
        <div className="mt-4 space-y-4">
          <div className="space-y-2"><Label>{pick("Deletion reason", "سبب الحذف")}</Label><Input value={reason} onChange={e => setReason(e.target.value)} placeholder={pick("Reason", "السبب")} /></div>
          <div className="space-y-2"><Label>{pick("Cancel password", "كلمة سر الإلغاء")}</Label><Input type="password" autoComplete="off" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => { if (e.key === "Enter") void submit(); }} /></div>
        </div>
        <div className="mt-6 flex gap-2">
          <Button variant="destructive" className="flex-1" disabled={busy} onClick={() => void submit()}>{pick("Delete permanently", "حذف نهائي")}</Button>
          <Button variant="outline" className="flex-1" disabled={busy} onClick={close}>{pick("Back", "رجوع")}</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
