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
  return <div className="tw-previous-orders-list">
    {rows.map((o) => {
      const start = o.scheduled_at || o.created_at;
      const end = o.updated_at && new Date(o.updated_at).getTime() > new Date(start).getTime() ? o.updated_at : null;
      return <article key={o.id} className="tw-previous-order-card">
        <div className="tw-previous-order-head">
          <div className="tw-previous-order-icon"><Droplet className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <p className="tw-previous-order-service">{o.wash_type || pick("TapWash service", "خدمة TapWash")}</p>
            <p className="tw-previous-order-ref">{pick("Order", "طلب")} · {shortOrderId(o.id)}</p>
          </div>
          <span className="tw-previous-order-status">{pick("Completed", "مكتمل")}</span>
        </div>
        <div className="tw-previous-order-meta">
          <div><span>{pick("Date", "التاريخ")}</span><strong>{stamp(start)}</strong></div>
          <div><span>{pick("Amount", "القيمة")}</span><strong>{fmtMoney(o.amount)}</strong></div>
          {end ? <div><span>{pick("Completed at", "وقت الانتهاء")}</span><strong>{stamp(end)}</strong></div> : null}
        </div>
        <button type="button" onClick={() => onReorder(o)} className="tw-previous-order-action"><Repeat2 className="size-4" />{pick("Book this service again", "اطلب نفس الخدمة مرة تانية")}</button>
      </article>;
    })}
  </div>;
}
