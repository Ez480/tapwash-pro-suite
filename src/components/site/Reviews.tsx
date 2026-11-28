import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

type Rating = { id: string; stars: number; comment: string | null; display_name: string | null; created_at: string };

function Stars({ n, size }: { n: number; size: string }) {
  return <span className="inline-flex" dir="ltr">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={size + " " + (i <= n ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />)}</span>;
}

export function Reviews() {
  const { pick } = useI18n();
  const [rows, setRows] = useState<Rating[]>([]);
  useEffect(() => {
    let alive = true;
    void (supabase as any).from("order_ratings").select("id,stars,comment,display_name,created_at").order("created_at", { ascending: false }).limit(200)
      .then((res: { data: Rating[] | null; error: unknown }) => { if (alive && !res.error) setRows(res.data ?? []); });
    return () => { alive = false; };
  }, []);
  if (rows.length === 0) return null;
  const avg = rows.reduce((sum, r) => sum + r.stars, 0) / rows.length;
  const shown = rows.filter((r) => r.comment && r.comment.trim()).slice(0, 6);
  return <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 className="text-3xl font-bold md:text-4xl">{pick("Customer reviews", "آراء العملاء")}</h2>
      <div className="flex items-center gap-2 text-sm font-semibold"><Stars n={Math.round(avg)} size="size-5" /><span>{avg.toFixed(1)} / 5</span><span className="text-muted-foreground">({rows.length})</span></div>
    </div>
    {shown.length > 0 && <div className="mt-10 grid gap-5 md:grid-cols-3">
      {shown.map((r) => <div key={r.id} className="panel p-6">
        <div className="flex items-center justify-between gap-2"><b className="truncate">{r.display_name || pick("Customer", "عميل")}</b><Stars n={r.stars} size="size-4" /></div>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">{r.comment}</p>
      </div>)}
    </div>}
  </section>;
}
