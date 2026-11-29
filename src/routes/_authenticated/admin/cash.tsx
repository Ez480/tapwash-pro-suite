import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/cash")({ component: AdminCash });

type Row = { employee_id: string; employee_name: string; collected: number; handed_over: number; balance: number; cash_orders: number; online_orders: number; last_handover: string | null };

function AdminCash() {
  const { pick, fmtMoney } = useI18n();
  const [rows, setRows] = useState<Row[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<Row | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any).rpc("cash_handover_summary");
    if (error) toast.error(error.message);
    setRows((data ?? []).map((r: any) => ({ ...r, collected: Number(r.collected), handed_over: Number(r.handed_over), balance: Number(r.balance) })));
    const { data: hist } = await (supabase as any).from("cash_handovers").select("id, employee_id, amount, note, created_at").order("created_at", { ascending: false }).limit(30);
    setHistory(hist ?? []);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const nameOf = (id: string) => rows.find((r) => r.employee_id === id)?.employee_name || String(id).slice(0, 8);
  const total = rows.reduce((s, r) => s + r.balance, 0);

  const submit = async () => {
    if (!target || busy) return;
    const value = Number(amount);
    if (!(value > 0)) { toast.error(pick("Enter a valid amount.", "اكتب مبلغ صحيح.")); return; }
    setBusy(true);
    const { data, error } = await (supabase as any).rpc("record_cash_handover", { p_employee: target.employee_id, p_amount: value, p_note: note || null });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (data === "ok") { toast.success(pick("Cash handover recorded.", "تم تسجيل تسليم الكاش.")); setTarget(null); setAmount(""); setNote(""); void load(); return; }
    if (data === "more_than_balance") { toast.error(pick("The amount is more than the employee's cash balance.", "المبلغ أكبر من رصيد الكاش مع الموظف.")); return; }
    toast.error(pick("Could not record the handover.", "تعذر تسجيل التسليم."));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{pick("Cash handover", "تسليم الكاش")}</h1>
        <p className="text-sm text-muted-foreground">{pick("Cash collected on completed cash orders, minus what each employee handed over. Online-paid orders are not counted.", "الكاش المحصّل من الأوردرات الكاش المكتملة ناقص اللي الموظف سلّمه. الأوردرات المدفوعة أونلاين لا تُحسب.")}</p>
      </div>
      <div className="panel p-5">
        <div className="text-sm text-muted-foreground">{pick("Total cash still with employees", "إجمالي الكاش لسه مع الموظفين")}</div>
        <div className="text-3xl font-bold">{fmtMoney(total)}</div>
      </div>
      <section className="space-y-3">
        {loading && <p className="text-sm text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</p>}
        {!loading && rows.length === 0 && <p className="text-sm text-muted-foreground">{pick("No completed orders with cash yet.", "لا توجد أوردرات مكتملة بها كاش بعد.")}</p>}
        {rows.map((r) => (
          <article key={r.employee_id} className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold">{r.employee_name}</h2>
              <Button size="sm" disabled={r.balance <= 0} onClick={() => { setTarget(r); setAmount(String(r.balance)); setNote(""); }}>{pick("Record cash handover", "تسجيل تسليم كاش")}</Button>
            </div>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border p-3"><small className="text-muted-foreground">{pick("Cash collected", "كاش محصّل")}</small><p className="font-semibold">{fmtMoney(r.collected)}</p><p className="text-xs text-muted-foreground">{r.cash_orders} {pick("cash orders", "أوردر كاش")}</p></div>
              <div className="rounded-xl border p-3"><small className="text-muted-foreground">{pick("Handed over", "تم تسليمه")}</small><p className="font-semibold">{fmtMoney(r.handed_over)}</p><p className="text-xs text-muted-foreground">{r.last_handover ? formatDateTime(r.last_handover) : "—"}</p></div>
              <div className="rounded-xl border p-3"><small className="text-muted-foreground">{pick("Still with employee", "لسه مع الموظف")}</small><p className="font-semibold">{fmtMoney(r.balance)}</p></div>
              <div className="rounded-xl border p-3"><small className="text-muted-foreground">{pick("Paid online (no cash)", "مدفوع أونلاين (بدون كاش)")}</small><p className="font-semibold">{r.online_orders} {pick("orders", "أوردر")}</p></div>
            </div>
          </article>
        ))}
      </section>
      {target && (
        <div className="panel space-y-3 p-5">
          <h2 className="font-bold">{pick("Record cash handover", "تسجيل تسليم كاش")} — {target.employee_name}</h2>
          <p className="text-sm text-muted-foreground">{pick("Balance with employee: ", "الرصيد مع الموظف: ")}{fmtMoney(target.balance)}</p>
          <Input type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={pick("Amount received", "المبلغ المستلم")} />
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={pick("Note (optional)", "ملاحظة (اختياري)")} />
          <div className="flex gap-2">
            <Button disabled={busy} onClick={() => void submit()}>{pick("Confirm received", "تأكيد الاستلام")}</Button>
            <Button variant="outline" onClick={() => setTarget(null)}>{pick("Cancel", "إلغاء")}</Button>
          </div>
        </div>
      )}
      <section className="panel p-5">
        <h2 className="mb-3 font-bold">{pick("Recent handovers", "آخر التسليمات")}</h2>
        {history.length === 0 && <p className="text-sm text-muted-foreground">{pick("No handovers yet.", "لا توجد تسليمات بعد.")}</p>}
        <div className="space-y-2">
          {history.map((h) => (
            <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-sm">
              <span className="font-semibold">{nameOf(h.employee_id)}</span>
              <span>{fmtMoney(Number(h.amount))}</span>
              <span className="text-xs text-muted-foreground">{formatDateTime(h.created_at)}{h.note ? " · " + h.note : ""}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
