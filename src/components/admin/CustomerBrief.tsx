import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { solidDialogStyle } from "@/components/admin/solidDialog";
import { getCustomerCredential } from "@/lib/credentials.functions";
import { useI18n } from "@/lib/i18n";

type Row = any;
type Brief = { last: Row | null; next: Row | null };
type Credential = { email: string | null; password: string; created_at: string };

const DONE = ["completed", "done", "finished"];
const CLOSED = ["completed", "done", "finished", "cancelled", "canceled"];

export function CustomerBriefDialog({ customer, onClose }: { customer: Row | null; onClose: () => void }) {
  const { pick, fmtDate } = useI18n();
  const loadCredential = useServerFn(getCustomerCredential) as unknown as (opts: { data: { userId: string } }) => Promise<{ credential: Credential | null }>;
  const [brief, setBrief] = useState<Brief | null>(null);
  const [loading, setLoading] = useState(false);
  const [credential, setCredential] = useState<Credential | null>(null);
  const [credLoading, setCredLoading] = useState(false);
  const [credError, setCredError] = useState("");
  const [reveal, setReveal] = useState(false);
  const [copied, setCopied] = useState(false);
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

  useEffect(() => {
    if (!id) return;
    let alive = true;
    setCredential(null);
    setCredError("");
    setReveal(false);
    setCopied(false);
    setCredLoading(true);
    void (async () => {
      try {
        const result = await loadCredential({ data: { userId: id } });
        if (alive) setCredential(result?.credential ?? null);
      } catch (error) {
        // Say that the read failed instead of claiming nothing is stored.
        if (alive) setCredError(String((error as Error)?.message ?? error) || "Failed to load the password");
      } finally {
        if (alive) setCredLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [id, loadCredential]);

  const copyPassword = async () => {
    if (!credential?.password) return;
    try {
      await navigator.clipboard.writeText(credential.password);
      setCopied(true);
      toast.success(pick("Password copied", "تم نسخ كلمة السر"));
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(pick("Could not copy", "تعذر النسخ"));
    }
  };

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
          <div className="rounded-xl bg-muted p-3">
            <div className="text-xs text-muted-foreground">{pick("Password", "كلمة السر")}</div>
            {credLoading ? (
              <div className="mt-1 font-bold">…</div>
            ) : credential ? (
              <div className="mt-1 flex items-center gap-1.5">
                <span dir="ltr" className="min-w-0 flex-1 truncate font-mono text-sm">{reveal ? credential.password : "••••••••"}</span>
                <Button size="icon" variant="ghost" className="size-7" onClick={() => setReveal((v) => !v)} aria-label={reveal ? pick("Hide", "إخفاء") : pick("Show", "إظهار")}>
                  {reveal ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </Button>
                <Button size="icon" variant="outline" className="size-7" onClick={() => void copyPassword()} aria-label={pick("Copy", "نسخ")}>
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                </Button>
              </div>
            ) : credError ? (
              <div className="mt-1 break-words text-sm text-destructive" dir="ltr">{credError}</div>
            ) : (
              <div className="mt-1 text-sm text-muted-foreground">{pick("Not stored for this customer", "مش محفوظة للعميل ده")}</div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
