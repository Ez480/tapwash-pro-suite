import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Navigation, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CustomerBriefDialog } from "@/components/admin/CustomerBrief";
import type { Row } from "@/components/admin/Crud";
import { supabase } from "@/integrations/supabase/client";
import { createCustomer, type NewCustomerInput } from "@/lib/customers.functions";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin/customers")({ component: AdminCustomers });

type Form = { full_name: string; email: string; password: string; phone: string; address_text: string; location_url: string; language: string; status: string };
const EMPTY: Form = { full_name: "", email: "", password: "", phone: "", address_text: "", location_url: "", language: "ar", status: "active" };

function openLocation(r: Row) {
  const base = "https://www.google.com/maps/search/?api=1" + String.fromCharCode(38) + "query=";
  const coords = r["latitude"] != null && r["longitude"] != null ? base + String(r["latitude"]) + "," + String(r["longitude"]) : "";
  const url = String(r["location_url"] || "") || coords || base + encodeURIComponent(String(r["address_text"] || ""));
  if (url) window.open(url, "_blank", "noopener,noreferrer");
}
const hasLocation = (r: Row) => Boolean(r["location_url"] || r["latitude"] != null || r["address_text"]);

function AdminCustomers() {
  const { pick, fmtDate } = useI18n();
  const queryClient = useQueryClient();
  const create = useServerFn(createCustomer) as unknown as (opts: { data: NewCustomerInput }) => Promise<unknown>;
  const [q, setQ] = useState("");
  const [brief, setBrief] = useState<Row | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [saving, setSaving] = useState(false);
  const list = useQuery({
    queryKey: ["admin", "customers-page"],
    staleTime: 10_000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const all = list.data ?? [];
    if (!term) return all;
    return all.filter((r) => [r["full_name"], r["phone"], r["email"]].some((v) => String(v ?? "").toLowerCase().includes(term)));
  }, [list.data, q]);
  const refresh = () => { void queryClient.invalidateQueries({ queryKey: ["admin", "customers-page"] }); void queryClient.invalidateQueries({ queryKey: ["admin", "profiles"] }); };
  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const openNew = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (r: Row) => {
    setEditing(r);
    setForm({ ...EMPTY, full_name: String(r["full_name"] ?? ""), phone: String(r["phone"] ?? ""), address_text: String(r["address_text"] ?? ""), location_url: String(r["location_url"] ?? ""), language: String(r["language"] ?? "ar"), status: String(r["status"] ?? "active") });
    setOpen(true);
  };
  const save = async () => {
    if (!form.full_name.trim()) { toast.error(pick("Full name is required.", "الاسم مطلوب.")); return; }
    setSaving(true);
    try {
      if (editing) {
        const payload = { full_name: form.full_name.trim(), phone: form.phone.trim() || null, address_text: form.address_text.trim() || null, location_url: form.location_url.trim() || null, language: form.language, status: form.status };
        const { error } = await (supabase as any).from("profiles").update(payload).eq("id", String(editing["id"]));
        if (error) throw error;
        toast.success(pick("Saved.", "تم الحفظ."));
      } else {
        await create({ data: { full_name: form.full_name, email: form.email, password: form.password, phone: form.phone, address_text: form.address_text, location_url: form.location_url, language: form.language, status: form.status } });
        toast.success(pick("Customer added.", "تمت إضافة العميل."));
      }
      setOpen(false);
      setForm(EMPTY);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : pick("Could not save.", "تعذر الحفظ."));
    } finally {
      setSaving(false);
    }
  };
  const remove = async (r: Row) => {
    if (!window.confirm(pick("Delete this customer?", "حذف العميل ده؟"))) return;
    const { error } = await supabase.from("profiles").delete().eq("id", String(r["id"]));
    if (error) { toast.error(error.message); return; }
    toast.success(pick("Deleted.", "تم الحذف."));
    refresh();
  };
  const statusBadge = (r: Row) => <Badge variant={r["status"] === "active" ? "default" : "destructive"}>{r["status"] === "active" ? pick("Active", "نشط") : pick("Suspended", "موقوف")}</Badge>;
  const actions = (r: Row) => (
    <div className="flex items-center gap-1.5">
      <Button variant="ghost" size="icon" onClick={() => openEdit(r)} aria-label={pick("Edit", "تعديل")}><Pencil className="size-4" /></Button>
      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => void remove(r)} aria-label={pick("Delete", "حذف")}><Trash2 className="size-4" /></Button>
    </div>
  );
  const loading = list.isLoading;
  const err = list.error as Error | null;
  const field = (k: keyof Form, label: string, type = "text") => (
    <div className="space-y-1.5"><Label>{label}</Label><Input type={type} value={form[k]} onChange={(e) => set(k, e.target.value)} autoComplete={type === "password" ? "new-password" : "off"} /></div>
  );
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">{pick("Customers", "العملاء")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{pick("Add and edit customer details.", "إضافة وتعديل بيانات العملاء.")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={refresh} disabled={list.isFetching}><RefreshCw className={list.isFetching ? "me-1.5 size-4 animate-spin" : "me-1.5 size-4"} />{pick("Refresh", "تحديث")}</Button>
          <Button onClick={openNew}><Plus className="me-1.5 size-4" />{pick("Add", "إضافة")}</Button>
        </div>
      </div>
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("Search by name, phone or email", "ابحث بالاسم أو الموبايل أو الإيميل")} className="ps-9" />
      </div>
      {err && <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{err.message}</div>}
      <div className="panel hidden overflow-x-auto md:block">
        <Table>
          <TableHeader><TableRow>
            <TableHead>{pick("Name", "الاسم")}</TableHead><TableHead>{pick("Phone", "الموبايل")}</TableHead><TableHead>{pick("Address", "العنوان")}</TableHead><TableHead>{pick("Status", "الحالة")}</TableHead><TableHead>{pick("Joined", "تاريخ الانضمام")}</TableHead><TableHead className="text-end">{pick("Actions", "إجراءات")}</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {loading && <TableRow><TableCell colSpan={6} className="text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</TableCell></TableRow>}
            {!loading && !err && rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">{pick("No customers found.", "مفيش عملاء.")}</TableCell></TableRow>}
            {rows.map((r) => (
              <TableRow key={String(r["id"])}>
                <TableCell className="font-semibold">{String(r["full_name"] || "—")}</TableCell>
                <TableCell><span dir="ltr" className="inline-block">{String(r["phone"] || "—")}</span></TableCell>
                <TableCell>{String(r["address_text"] || "—")}</TableCell>
                <TableCell>{statusBadge(r)}</TableCell>
                <TableCell>{r["created_at"] ? fmtDate(String(r["created_at"])) : "—"}</TableCell>
                <TableCell className="text-end"><div className="flex items-center justify-end gap-1.5">{hasLocation(r) && <Button size="sm" variant="ghost" onClick={() => openLocation(r)}><Navigation className="me-1 size-3.5" />{pick("Location", "الموقع")}</Button>}<Button size="sm" variant="outline" onClick={() => setBrief(r)}>{pick("Profile", "الملف")}</Button>{actions(r)}</div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3 flex flex-col gap-3 md:hidden">
        {loading && <div className="panel rounded-2xl p-4 text-sm text-muted-foreground">{pick("Loading…", "جاري التحميل…")}</div>}
        {!loading && !err && rows.length === 0 && <div className="panel rounded-2xl p-4 text-sm text-muted-foreground">{pick("No customers found.", "مفيش عملاء.")}</div>}
        {rows.map((r) => (
          <div key={String(r["id"])} className="panel space-y-3 rounded-2xl p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">{String(r["full_name"] || "").trim().charAt(0) || "—"}</div>
              <div className="min-w-0 flex-1 text-start">
                <div className="truncate font-semibold">{String(r["full_name"] || "—")}</div>
                <div className="truncate text-xs text-muted-foreground" dir="ltr">{String(r["phone"] || "—")}</div>
              </div>
              {actions(r)}
            </div>
            {Boolean(r["address_text"]) && <div className="text-start text-sm text-muted-foreground">{String(r["address_text"])}</div>}
            <div className="flex flex-wrap items-center gap-1.5">
              {statusBadge(r)}
              {hasLocation(r) && <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => openLocation(r)}><Navigation className="me-1 size-3.5" />{pick("Location", "الموقع")}</Button>}
              {Boolean(r["created_at"]) && <span className="text-xs text-muted-foreground">{fmtDate(String(r["created_at"]))}</span>}
            </div>
            <Button variant="outline" className="w-full" onClick={() => setBrief(r)}>{pick("Profile", "الملف")}</Button>
          </div>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? pick("Edit customer", "تعديل عميل") : pick("Add customer", "إضافة عميل")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border p-3">
              <div className="text-sm font-semibold text-primary">{pick("Basic details", "البيانات الأساسية")}</div>
              {field("full_name", pick("Full name", "الاسم الكامل"))}
              {field("phone", pick("Phone", "الموبايل"), "tel")}
              {!editing && field("email", pick("Email", "الإيميل"), "email")}
              {!editing && field("password", pick("Password (min 8 characters)", "كلمة السر (8 حروف على الأقل)"), "password")}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>{pick("Status", "الحالة")}</Label>
                  <Select value={form.status} onValueChange={(v) => set("status", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="active">{pick("Active", "نشط")}</SelectItem><SelectItem value="suspended">{pick("Suspended", "موقوف")}</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label>{pick("Language", "اللغة")}</Label>
                  <Select value={form.language} onValueChange={(v) => set("language", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ar">العربية</SelectItem><SelectItem value="en">English</SelectItem></SelectContent></Select></div>
              </div>
            </div>
            <div className="space-y-3 rounded-xl border p-3">
              <div className="text-sm font-semibold text-primary">{pick("Address and location", "العنوان والموقع")}</div>
              {field("address_text", pick("Customer address", "عنوان العميل"))}
              {field("location_url", pick("Google Maps link", "لينك Google Maps"))}
            </div>
            {!editing && <p className="text-xs text-muted-foreground">{pick("This creates a real customer account. Give the customer the password yourself, in person.", "ده بيعمل حساب عميل حقيقي. اديه كلمة السر بنفسك، مش عن طريق الشات.")}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{pick("Cancel", "إلغاء")}</Button>
            <Button onClick={() => void save()} disabled={saving}>{saving ? pick("Saving…", "جاري الحفظ…") : pick("Save", "حفظ")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <CustomerBriefDialog customer={brief} onClose={() => setBrief(null)} />
    </div>
  );
}
