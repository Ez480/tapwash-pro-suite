import { Droplet, RotateCcw } from "lucide-react";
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

// One card per order, each with its own full-width "إعادة الطلب" button.
export function PreviousWashesCards<T extends CardRow>({ orders, onReorder }: { orders: T[]; onReorder: (o: T) => void }) {
  const { pick, fmtMoney } = useI18n();
  const rows = [...orders].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const stamp = (v: string) => `${formatDate(v)} · ${formatTime(v)}`;
  return <div className="space-y-4">
    {rows.map((o) => {
      const start = o.scheduled_at || o.created_at;
      return <article key={o.id} className="rounded-3xl border border-border/70 bg-card/70 p-5 shadow-lg backdrop-blur-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold text-muted-foreground">{shortOrderId(o.id)}</p>
            <p className="mt-2 truncate text-base font-bold text-foreground">{o.wash_type || pick("TapWash service", "خدمة TapWash")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{stamp(start)}</p>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
            <Droplet className="size-3.5" />{pick("Completed", "مكتملة")}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border/60 pt-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">{pick("Amount", "القيمة")}</p>
            <p className="mt-1 font-semibold text-foreground">{fmtMoney(o.amount)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{pick("Payment", "الدفع")}</p>
            <p className="mt-1 font-semibold text-foreground">{o.payment_status || "—"}</p>
          </div>
        </div>
        <Button className="mt-4 w-full" onClick={() => onReorder(o)}>
          <RotateCcw className="me-1.5 size-4" />{pick("Order again", "إعادة الطلب")}
        </Button>
      </article>;
    })}
  </div>;
}
