import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Archive, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { formatTime } from "@/lib/format";
import { shortOrderId } from "@/lib/order-status";

export const Route = createFileRoute("/_authenticated/admin/payments-archive")({ component: AdminPaymentsArchive });

type PaymentRow = { id: string; customer_id: string | null; amount: number | null; method: string | null; status: string | null; reference: string | null; paid_at: string | null; created_at: string };

const methodLabel = (m: string | null, pick: (en: string, ar: string) => string) => {
  const v = String(m ?? "");
  if (v === "cash") return pick("Cash", "كاش");
  if (v === "smart_wallet" || v === "vodafone_cash") return pick("Smart Wallet", "محفظة");
  if (v === "instapay") return "InstaPay";
  if (v === "bank_transfer") return pick("Bank transfer", "تحويل بنكي");
  return v || "—";
};

function AdminPaymentsArchive() {
  const { pick, fmtDate } = useI18n();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const db = supabase as any;
      const [p, b, r, pr, t] = await Promise.all([
        db.from("payments").select("id,customer_id,amount,method,status,reference,paid_at,created_at").order("created_at", { ascending: false }).limit(500),
        db.from("booking_requests").select("id,customer_id,customer_name,customer_phone,created_at").order("created_at", { ascending: false }).limit(500),
        db.from("subscription_requests").select("id,customer_id,requested_at,created_at").order("created_at", { ascending: false }).limit(500),
        db.from("profiles").select("id,full_name,phone").limit(2000),
        db.from("employee_tasks").select("id,booking_request_id,employee_id,status,created_at,updated_at").order("created_at", { ascending: false }).limit(500),
      ]);
      if (!mounted) return;
      setPayments(p.data ?? []); setBookings(b.data ?? []); setRequests(r.data ?? []); setProfiles(pr.data ?? []); setTasks(t.data ?? []);
      setLoading(false);
    };
    void load();
    return () => { mounted = false; };
  }, []);

  const nameOf = (id: any) => profiles.find((x: any) => String(x.id) === String(id))?.full_name || "—";
  const bookingOf = (id: string) => bookings.find((b: any) => String(b.id) === id);
  const requestOf = (id: string) => requests.find((r: any) => String(r.id) === id);

  const rows = useMemo(() => payments.map((p) => {
    const ref = String(p.reference ?? "");
    const bookingId = ref.startsWith("booking_request:") ? ref.slice("booking_request:".length) : null;
    const requestId = ref.startsWith("subscription_request:") ? ref.slice("subscription_request:".length) : null;
    const booking = bookingId ? bookingOf(bookingId) : null;
    const request = requestId ? requestOf(requestId) : null;
    const customerName = booking?.customer_name || nameOf(p.customer_id);
    const customerPhone = booking?.customer_phone || profiles.find((x: any) => String(x.id) === String(p.customer_id))?.phone || "";
    const orderDate = booking?.created_at ?? request?.requested_at ?? request?.created_at ?? p.created_at;
    const refId = bookingId ?? requestId ?? p.id;
    const refLabel = (requestId ? "SUB-" : "ORD-") + shortOrderId(refId);
    return { p, bookingId, requestId, customerName, customerPhone, orderDate, refLabel };
  }), [payments, bookings, requests, profiles]);

  const methods = useMemo(() => Array.from(new Set(payments.map((p) => String(p.method ?? "")).filter(Boolean))), [payments]);
  const filtered = rows.filter((r) => {
    if (methodFilter !== "all" && String(r.p.method ?? "") !== methodFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [r.refLabel, r.customerName, r.customerPhone].filter(Boolean).join(" ").toLowerCase().includes(q);
  });

  const cashCollections = useMemo(() => rows.filter((r) => String(r.p.method ?? "") === "cash" && r.bookingId).map((r) => {
    const task = tasks.find((t: any) => String(t.booking_request_id) === String(r.bookingId));
    return { ...r, employee: task ? nameOf(task.employee_id) : "—", task };
  }), [rows, tasks, profiles]);

  const day = (v: any) => v ? fmtDate(String(v)) : "—";
  const dayTime = (v: any) => v ? fmtDate(String(v)) + " · " + formatTime(String(v)) : "—";

  return <div className="space-y-6">
    <div className="flex items-center gap-3"><Archive className="size-6 text-primary" /><div><h1 className="text-2xl font-bold">{pick("Payments archive", "أرشيف المدفوعات")}</h1><p className="text-sm text-muted-foreground">{pick("Every recorded payment with its method, order and confirmation dates.", "كل دفعة مسجلة مع طريقتها وأوردرها وتواريخها.")}</p></div><Badge variant="secondary" className="ms-auto">{filtered.length}</Badge></div>
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-52 flex-1"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="ps-9" placeholder={pick("Search by order, customer or phone", "ابحث برقم الأوردر أو العميل أو الهاتف")} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <div className="flex flex-wrap gap-2">
        <Badge variant={methodFilter === "all" ? "default" : "outline"} className="cursor-pointer" onClick={() => setMethodFilter("all")}>{pick("All", "الكل")}</Badge>
        {methods.map((m) => <Badge key={m} variant={methodFilter === m ? "default" : "outline"} className="cursor-pointer" onClick={() => setMethodFilter(m)}>{methodLabel(m, pick)}</Badge>)}
      </div>
    </div>
    <section className="panel overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-sm"><thead><tr className="border-b bg-muted/40 text-right"><th className="p-3">{pick("Order", "الأوردر")}</th><th className="p-3">{pick("Customer", "العميل")}</th><th className="p-3">{pick("Method", "الطريقة")}</th><th className="p-3">{pick("Amount", "المبلغ")}</th><th className="p-3">{pick("Status", "الحالة")}</th></tr></thead><tbody>
      {filtered.map((r) => <tr key={r.p.id} className="border-b last:border-0 hover:bg-muted/20">
        <td className="p-3 font-mono text-xs">{r.bookingId || r.requestId ? <Link to="/admin/archive" search={{ q: r.refLabel.replace(/^(ORD|SUB)-/, "") }} className="text-primary underline-offset-2 hover:underline">{r.refLabel}</Link> : r.refLabel}</td>
        <td className="p-3"><div className="font-semibold">{r.customerName}</div><div className="text-xs text-muted-foreground">{pick("Order", "أوردر")} {day(r.orderDate)} · {pick("pay", "دفع")} {day(r.p.paid_at ?? r.p.created_at)} · {pick("confirmed", "تأكيد")} {r.p.paid_at ? dayTime(r.p.paid_at) : "—"}</div></td>
        <td className="p-3"><Badge variant="secondary">{methodLabel(r.p.method, pick)}</Badge></td>
        <td className="p-3 font-semibold">{Number(r.p.amount ?? 0).toFixed(0)}</td>
        <td className="p-3"><Badge variant={r.p.status === "paid" ? "default" : r.p.status === "rejected" || r.p.status === "cancelled" ? "destructive" : "secondary"}>{r.p.status === "paid" ? pick("Paid", "مدفوع") : r.p.status === "pending" ? pick("Pending", "معلقة") : r.p.status}</Badge></td>
      </tr>)}
      {!loading && filtered.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">{pick("No payments found.", "لا توجد مدفوعات.")}</td></tr>}
    </tbody></table></div></section>
    <section className="panel overflow-hidden"><div className="border-b p-4"><h2 className="text-lg font-bold">{pick("Cash collection", "التحصيل النقدي")}</h2><p className="text-sm text-muted-foreground">{pick("Cash orders and the employee who collected each one.", "أوردرات الكاش والموظف اللي حصّل كل واحد.")}</p></div><div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><thead><tr className="border-b bg-muted/40 text-right"><th className="p-3">{pick("Order", "الأوردر")}</th><th className="p-3">{pick("Collecting employee", "الموظف المحصّل")}</th><th className="p-3">{pick("Amount", "المبلغ")}</th><th className="p-3">{pick("Dates", "التواريخ")}</th></tr></thead><tbody>
      {cashCollections.map((r) => <tr key={`cash-${r.p.id}`} className="border-b last:border-0 hover:bg-muted/20">
        <td className="p-3 font-mono text-xs"><Link to="/admin/archive" search={{ q: r.refLabel.replace(/^(ORD|SUB)-/, "") }} className="text-primary underline-offset-2 hover:underline">{r.refLabel}</Link></td>
        <td className="p-3 font-semibold">{r.employee}</td>
        <td className="p-3 font-semibold">{Number(r.p.amount ?? 0).toFixed(0)}</td>
        <td className="p-3 text-xs text-muted-foreground">{pick("Task", "مهمة")} {day(r.task?.created_at)} · {pick("updated", "آخر تحديث")} {day(r.task?.updated_at)}</td>
      </tr>)}
      {!loading && cashCollections.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">{pick("No cash collections yet.", "لا يوجد تحصيل نقدي حتى الآن.")}</td></tr>}
    </tbody></table></div></section>
  </div>;
}
