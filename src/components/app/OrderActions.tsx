import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Headset, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { orderCanCancel } from "@/lib/order-status";

export function OrderActions({ orderId, status }: { orderId: string; status: string | null }) {
  const { pick } = useI18n();
  const db = supabase as any;
  const [requested, setRequested] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void db.from("booking_requests").select("cancel_requested_at").eq("id", orderId).maybeSingle()
      .then((res: { data: { cancel_requested_at?: string | null } | null; error: unknown }) => { if (alive && !res.error && res.data?.cancel_requested_at) setRequested(true); });
    return () => { alive = false; };
  }, [orderId]);

  const cancel = async () => {
    const reason = window.prompt(pick("Reason for cancelling (optional)", "سبب الإلغاء (اختياري)"));
    if (reason === null) return;
    setBusy(true);
    const { error } = await db.rpc("request_order_cancellation", { p_order: orderId, p_reason: reason });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setRequested(true);
    toast.success(pick("Cancellation request sent to management.", "تم إرسال طلب الإلغاء للإدارة."));
  };

  return <div className="mt-4 flex flex-wrap items-center gap-2 max-sm:flex-col max-sm:items-stretch">
    <Link to="/support" search={{ order: orderId }} className="inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold hover:bg-muted max-sm:h-11 max-sm:w-full max-sm:justify-center"><Headset className="size-4" />{pick("Customer support", "دعم العملاء")}</Link>
    {orderCanCancel(status) && !requested && <button type="button" onClick={() => void cancel()} disabled={busy} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-300 px-4 text-sm font-semibold text-red-600 hover:bg-red-500/10 disabled:opacity-50 max-sm:h-11 max-sm:w-full max-sm:justify-center"><XCircle className="size-4" />{pick("Request cancellation", "طلب إلغاء")}</button>}
    {requested && <span className="inline-flex h-9 items-center rounded-full bg-amber-500/15 px-4 text-sm font-semibold text-amber-700 dark:text-amber-400 max-sm:h-11 max-sm:w-full max-sm:justify-center">{pick("Cancellation requested", "تم طلب الإلغاء")}</span>}
  </div>;
}
