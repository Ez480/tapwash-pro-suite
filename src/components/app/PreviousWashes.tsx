import { Droplet, Repeat2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, formatTime } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { shortOrderId } from "@/lib/order-status";

type Row = { id: string; wash_type: string | null; amount: number | null; created_at: string; scheduled_at: string | null; payment_status: string | null };

export function PreviousWashesTable<T extends Row>({ orders, onReorder }: { orders: T[]; onReorder: (o: T) => void }) {
  const { pick, fmtMoney } = useI18n();
  return <div className="overflow-x-auto rounded-3xl border border-border/70 bg-card/70 shadow-lg">
    <table className="w-full min-w-[560px] text-sm">
      <thead><tr className="border-b text-xs text-muted-foreground">
        <th className="p-3 text-start font-semibold">{pick("Order", "الطلب")}</th>
        <th className="p-3 text-start font-semibold">{pick("Service", "الخدمة")}</th>
        <th className="p-3 text-start font-semibold">{pick("Date", "التاريخ")}</th>
        <th className="p-3 text-start font-semibold">{pick("Amount", "القيمة")}</th>
        <th className="p-3"></th>
      </tr></thead>
      <tbody>{orders.map((o) => <tr key={o.id} className="border-b last:border-0">
        <td className="p-3 font-mono text-xs font-bold">{shortOrderId(o.id)}</td>
        <td className="p-3">{o.wash_type || pick("TapWash service", "خدمة TapWash")}</td>
        <td className="p-3">{formatDate(o.scheduled_at || o.created_at)}</td>
        <td className="p-3">{fmtMoney(o.amount)}</td>
        <td className="p-3 text-end"><Button size="sm" onClick={() => onReorder(o)}><RotateCcw className="me-1.5 size-4" />{pick("Order again", "إعادة الطلب")}</Button></td>
      </tr>)}</tbody>
    </table>
  </div>;
}


type CardRow = Row & { updated_at?: string | null };

export function PreviousWashesCards<T extends CardRow>({ orders, onReorder }: { orders: T[]; onReorder: (o: T) => void }) {
  const { pick, fmtMoney } = useI18n();
  const rows = [...orders].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const stamp = (v: string) => `${formatDate(v)} · ${formatTime(v)}`;
  return <div className="space-y-2.5">
    {rows.map((o) => {
      const start = o.scheduled_at || o.created_at;
      const end = o.updated_at && new Date(o.updated_at).getTime() > new Date(start).getTime() ? o.updated_at : null;
      return <div key={o.id} className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-3.5 shadow-[0_12px_28px_-22px_rgba(2,8,20,.9)]">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Droplet className="size-5" /></span>
        <div className="flex min-w-0 flex-1 flex-col items-start">
          <p className="w-full truncate text-sm font-semibold text-foreground">{stamp(start)}</p>
          <p className="w-full truncate text-sm text-muted-foreground">{fmtMoney(o.amount)}</p>
          {end ? <p className="w-full truncate text-xs text-muted-foreground/80">{pick("Ended", "انتهى")}: {stamp(end)}</p> : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">{pick("Completed", "مكتملة")}</span>
          <button type="button" onClick={() => onReorder(o)} className="flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-[11.5px] font-semibold text-primary"><Repeat2 className="size-3.5" />{pick("Order again", "إعادة الطلب")}</button>
        </div>
      </div>;
    })}
  </div>;
}
