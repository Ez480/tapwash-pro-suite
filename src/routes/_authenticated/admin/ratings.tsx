import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/ratings")({ component: AdminRatings });

function AdminRatings() {
  const { pick } = useI18n();
  const [ratings, setRatings] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      const db = supabase as any;
      const [r, t, p] = await Promise.all([
        db.from("order_ratings").select("id, order_id, stars, comment, display_name, created_at").order("created_at", { ascending: false }).limit(500),
        db.from("employee_tasks").select("id, booking_request_id, employee_id, serial_number").not("employee_id", "is", null),
        db.from("profiles").select("id, full_name"),
      ]);
      setRatings(r.data ?? []);
      setTasks(t.data ?? []);
      setProfiles(p.data ?? []);
      setLoading(false);
    };
    void run();
  }, []);

  const groups = useMemo(() => {
    const byOrder = new Map<string, any>();
    tasks.forEach((t) => { if (t.booking_request_id) byOrder.set(String(t.booking_request_id), t); byOrder.set(String(t.id), t); });
    const map = new Map<string, { id: string; name: string; items: any[] }>();
    ratings.forEach((r) => {
      const t = byOrder.get(String(r.order_id));
      const id = t ? String(t.employee_id) : "none";
      const name = t ? (profiles.find((p) => String(p.id) === id)?.full_name || id.slice(0, 8)) : pick("Not linked to an employee", "غير مرتبط بموظف");
      if (!map.has(id)) map.set(id, { id, name, items: [] });
      map.get(id)!.items.push({ ...r, serial: t?.serial_number });
    });
    return Array.from(map.values()).map((g) => ({ ...g, avg: g.items.reduce((s, i) => s + Number(i.stars), 0) / g.items.length })).sort((a, b) => b.avg - a.avg);
  }, [ratings, tasks, profiles, pick]);

  const stars = (n: number) => (
    <span className="inline-flex items-center gap-0.5">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={"size-4 " + (i <= Math.round(n) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground")} />)}</span>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{pick("Employee ratings", "تقييمات الموظفين")}</h1>
        <p className="text-sm text-muted-foreground">{pick("Customer ratings grouped by the employee who did the order.", "تقييمات العملاء مجمّعة حسب الموظف اللي نفّذ الأوردر.")}</p>
      </div>
      {loading && <p className="text-sm text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</p>}
      {!loading && groups.length === 0 && <p className="text-sm text-muted-foreground">{pick("No ratings yet.", "لا توجد تقييمات بعد.")}</p>}
      {groups.map((g) => (
        <article key={g.id} className="panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold">{g.name}</h2>
            <div className="flex items-center gap-2">{stars(g.avg)}<b>{g.avg.toFixed(1)}</b><span className="text-sm text-muted-foreground">({g.items.length})</span></div>
          </div>
          <div className="mt-3 space-y-2">
            {g.items.slice(0, 8).map((i) => (
              <div key={i.id} className="rounded-lg bg-muted/40 px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">{stars(Number(i.stars))}<span className="text-xs text-muted-foreground">{i.serial ? "#" + i.serial + " · " : ""}{formatDateTime(i.created_at)}</span></div>
                {i.comment && <p className="mt-1">{i.comment}</p>}
                {i.display_name && <p className="text-xs text-muted-foreground">{i.display_name}</p>}
              </div>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
