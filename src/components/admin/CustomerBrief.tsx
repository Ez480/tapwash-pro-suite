import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { solidDialogStyle } from "@/components/admin/solidDialog";
import { useI18n } from "@/lib/i18n";

type Row = any;
type Brief = { last: Row | null; next: Row | null };

const DONE = ["completed", "done", "finished"];
const CLOSED = ["completed", "done", "finished", "cancelled", "canceled"];

export function CustomerBriefDialog({ customer, onClose }: { customer: Row | null; onClose: () => void }) {
  const { pick, fmtDate } = useI18n();
  const [brief, setBrief] = useState<Brief | null>(null);
  const [loading, setLoading] = useState(false);
  const id = customer ? String(customer.id) : "";

  useEffect(() => {
    if (!id) return;
    let alive = true;
    setBrief(null);
    setLoading(true);
    void (async () => {
      const { data } = await (supabase as any).from("employee_tasks").select("*").eq("customer_id", id).order("created_at", { ascending: false }).limit(100);
      if (!alive) return;
      const rows: Row[] = data ?? [];
      const when = (t: Row) => new Date(String(t.scheduled_at ?? t.created_at ?? "")).getTime();
      const now = Date.now();
      const done = rows.filter((t) => DONE.includes(String(t.status ?? "").toLowerCase())).sort((a, b) => when(b) - when(a));
      const upcoming = rows.filter((t) => !CLOSED.includes(String(t.status ?? "").toLowerCase()) && t.scheduled_at && when(t) > now).sort((a, b) => when(a) - when(b));
      setBrief({ last: done[0] ?? null, next: upcoming[0] ?? null });
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [id]);

  const dateText = (t: Row | null) => {
    if (!t) return "—";
    const raw = String(t.scheduled_at ?? t.created_at ?? "");
    if (!raw) return "—";
    const d = new Date(raw);
    const time = t.scheduled_at ? " · " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "";
    return fmtDate(raw) + time;
  };
  const what = (t: Row | null) => (t && t.title ? String(t.title) : "");

  return (
    <Dialog open={Boolean(customer)} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent style={solidDialogStyle} className="border sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{customer ? String(customer.full_name || "—") : ""}</DialogTitle>
          <DialogDescription>{pick("Wash summary", "ملخص الغسيل")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-xl bg-muted p-3">
            <div className="text-xs text-muted-foreground">{pick("Last wash", "آخر غسلة")}</div>
            <div className="mt-1 font-bold">{loading ? "…" : dateText(brief?.last ?? null)}</div>
            {!loading && what(brief?.last ?? null) && <div className="mt-0.5 text-xs text-muted-foreground">{what(brief?.last ?? null)}</div>}
          </div>
          <div className="rounded-xl bg-muted p-3">
            <div className="text-xs text-muted-foreground">{pick("Next wash", "الغسلة القادمة")}</div>
            <div className="mt-1 font-bold">{loading ? "…" : dateText(brief?.next ?? null)}</div>
            {!loading && what(brief?.next ?? null) && <div className="mt-0.5 text-xs text-muted-foreground">{what(brief?.next ?? null)}</div>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
