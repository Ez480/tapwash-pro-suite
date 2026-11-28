import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { normalizeOrderStatus, shortOrderId } from "@/lib/order-status";

type Done = { id: string; wash_type: string | null };

function skipKey(id: string) { return "tapwash.rate.skip." + id; }

export function RatingPrompt() {
  const { user } = useSession();
  const { pick } = useI18n();
  const db = supabase as any;
  const [order, setOrder] = useState<Done | null>(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const check = async () => {
    if (!user) return;
    const { data: orders, error } = await db.from("booking_requests").select("id,status,wash_type,updated_at").eq("customer_id", user.id).order("updated_at", { ascending: false }).limit(10);
    if (error) return;
    const finished = ((orders ?? []) as any[]).filter((o) => normalizeOrderStatus(o.status) === "completed" && !["cancelled", "canceled", "rejected"].includes(String(o.status).toLowerCase()));
    if (!finished.length) { setOrder(null); return; }
    const { data: rated, error: ratedError } = await db.from("order_ratings").select("order_id").in("order_id", finished.map((o) => o.id));
    if (ratedError) return;
    const done = new Set(((rated ?? []) as any[]).map((r) => r.order_id));
    const next = finished.find((o) => !done.has(o.id) && window.localStorage.getItem(skipKey(o.id)) !== "1");
    setOrder(next ? { id: next.id, wash_type: next.wash_type } : null);
  };

  useEffect(() => {
    if (!user) return;
    void check();
    const channel = supabase.channel("rating-orders-" + user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "booking_requests", filter: "customer_id=eq." + user.id }, () => void check())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const meta: any = (user as any).user_metadata ?? {};
    if (!meta.governorate && !meta.birthdate && !meta.first_name) return;
    let alive = true;
    void (async () => {
      const { data: prof, error } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (error || !prof || !alive) return;
      const patch: Record<string, any> = {};
      if (meta.first_name && !prof.first_name) patch.first_name = meta.first_name;
      if (meta.last_name && !prof.last_name) patch.last_name = meta.last_name;
      if (meta.birthdate && !prof.birthdate) patch.birthdate = meta.birthdate;
      if (meta.governorate && !prof.governorate) patch.governorate = meta.governorate;
      if (meta.phone && !prof.phone) patch.phone = meta.phone;
      if (meta.full_name && !prof.full_name) patch.full_name = meta.full_name;
      if (Object.keys(patch).length) await db.from("profiles").update(patch).eq("id", user.id);
    })();
    return () => { alive = false; };
  }, [user?.id]);

  const submit = async () => {
    if (!user || !order || stars < 1) return;
    setBusy(true);
    try {
      const { data: prof } = await db.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
      const parts = String(prof?.full_name ?? "").trim().split(" ").filter(Boolean);
      const name = parts.length > 1 ? parts[0] + " " + parts[parts.length - 1].charAt(0) + "." : parts[0] || pick("Customer", "عميل");
      const { error } = await db.from("order_ratings").insert({ order_id: order.id, customer_id: user.id, stars, comment: comment.trim() || null, display_name: name });
      if (error) throw error;
      toast.success(pick("Thank you for your rating!", "شكرًا على تقييمك!"));
      setOrder(null); setStars(0); setComment("");
      void check();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : pick("Could not save the rating.", "تعذر حفظ التقييم."));
    } finally { setBusy(false); }
  };

  const later = () => { if (order) window.localStorage.setItem(skipKey(order.id), "1"); setOrder(null); setStars(0); setComment(""); };
  if (!order) return null;

  if (typeof document === "undefined") return null;
  return createPortal(<div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-3 pb-6">
    <div className="max-h-[88vh] w-full max-w-sm overflow-y-auto rounded-3xl border border-white/40 bg-background p-5 text-center shadow-2xl">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"><Star className="size-7 fill-current" /></div>
      <h3 className="mt-3 text-lg font-black">{pick("Your wash is complete", "تم الانتهاء من غسلتك")}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{pick("Order #", "طلب #")}{shortOrderId(order.id)} · {pick("Rate your experience", "قيّم تجربتك")}</p>
      <div className="mt-4 flex justify-center gap-1" dir="ltr">
        {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => setStars(n)} aria-label={String(n)} className="p-1"><Star className={"size-9 " + (n <= stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/50")} /></button>)}
      </div>
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={400} rows={3} placeholder={pick("Write a comment (optional)", "اكتب تعليقك (اختياري)")} className="mt-4 w-full resize-none rounded-2xl border bg-background p-3 text-sm outline-none focus:border-primary" />
      <button type="button" onClick={() => void submit()} disabled={busy || stars < 1} className="mt-3 h-11 w-full rounded-2xl bg-primary font-bold text-primary-foreground disabled:opacity-50">{pick("Send rating", "إرسال التقييم")}</button>
      <button type="button" onClick={later} className="mt-2 text-xs text-muted-foreground">{pick("Later", "لاحقًا")}</button>
    </div>
  </div>, document.body);
}
