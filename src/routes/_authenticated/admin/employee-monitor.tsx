import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmployeeProfileDialog } from "@/components/admin/EmployeeProfile";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin/employee-monitor")({ component: EmployeeMonitor });

const PAGE_TITLE_AR = "مونيتور الموظفين";
type Row = any;

function EmployeeMonitor() {
  const { pick } = useI18n();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [profile, setProfile] = useState<Row | null>(null);
  const employees = useQuery({
    queryKey: ["admin", "employee-monitor", "list"],
    staleTime: 10_000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("admin_list_employees");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const all = employees.data ?? [];
    if (!term) return all;
    return all.filter((r: Row) => [r.full_name, r.phone, r.email, r.job_title, r.employee_id].some((v) => String(v ?? "").toLowerCase().includes(term)));
  }, [employees.data, q]);
  const statusBadge = (r: Row) => <Badge variant={String(r.status ?? "active") === "active" ? "default" : "destructive"}>{String(r.status ?? "active") === "active" ? pick("Active", "نشط") : pick("Inactive", "موقوف")}</Badge>;
  const refresh = () => { void queryClient.invalidateQueries({ queryKey: ["admin", "employee-monitor"] }); };
  const loading = employees.isLoading;
  const err = employees.error as Error | null;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">{pick("Employee monitor", PAGE_TITLE_AR)}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{pick("Find any employee and open their profile.", "ابحث عن أي موظف وافتح ملفه.")}</p>
        </div>
        <Button variant="outline" onClick={refresh} disabled={employees.isFetching}><RefreshCw className={employees.isFetching ? "me-1.5 size-4 animate-spin" : "me-1.5 size-4"} />{pick("Refresh", "تحديث")}</Button>
      </div>
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("Search by name, phone, email or job", "ابحث بالاسم أو الموبايل أو الإيميل أو الوظيفة")} className="ps-9" />
      </div>
      {err && <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{err.message}</div>}
      <div className="panel hidden overflow-x-auto md:block">
        <Table>
          <TableHeader><TableRow>
            <TableHead>{pick("Name", "الاسم")}</TableHead><TableHead>{pick("Job", "الوظيفة")}</TableHead><TableHead>{pick("Branch", "الفرع")}</TableHead><TableHead>{pick("Phone", "الموبايل")}</TableHead><TableHead>{pick("Status", "الحالة")}</TableHead><TableHead className="text-end">{pick("Profile", "الملف")}</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {loading && <TableRow><TableCell colSpan={6} className="text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</TableCell></TableRow>}
            {!loading && !err && rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">{pick("No employees found.", "مفيش موظفين مطابقين.")}</TableCell></TableRow>}
            {rows.map((r: Row) => (
              <TableRow key={String(r.id)}>
                <TableCell className="font-semibold">{String(r.full_name || "—")}</TableCell>
                <TableCell>{String(r.job_title || "—")}</TableCell>
                <TableCell>{String(r.branch || "—")}</TableCell>
                <TableCell><span dir="ltr" className="inline-block">{String(r.phone || "—")}</span></TableCell>
                <TableCell>{statusBadge(r)}</TableCell>
                <TableCell className="text-end"><Button size="sm" onClick={() => setProfile(r)}>{pick("Open profile", "فتح الملف")}</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3 flex flex-col gap-3 md:hidden">
        {loading && <div className="panel rounded-2xl p-4 text-sm text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</div>}
        {!loading && !err && rows.length === 0 && <div className="panel rounded-2xl p-4 text-sm text-muted-foreground">{pick("No employees found.", "مفيش موظفين مطابقين.")}</div>}
        {rows.map((r: Row) => (
          <div key={String(r.id)} className="panel space-y-3 rounded-2xl p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">{String(r.full_name || "").trim().charAt(0) || "—"}</div>
              <div className="min-w-0 flex-1 text-start">
                <div className="truncate font-semibold">{String(r.full_name || "—")}</div>
                <div className="truncate text-xs text-muted-foreground">{[r.job_title, r.branch].filter(Boolean).join(" · ") || "—"}</div>
              </div>
              {statusBadge(r)}
            </div>
            <Button className="w-full" onClick={() => setProfile(r)}>{pick("Open profile", "فتح الملف")}</Button>
          </div>
        ))}
      </div>
      <EmployeeProfileDialog employee={profile} onClose={() => setProfile(null)} />
    </div>
  );
}
