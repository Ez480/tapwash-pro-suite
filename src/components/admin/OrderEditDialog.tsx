import { useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export function OrderEditDialog({ task, onClose, onDone }: { task: any | null; onClose: () => void; onDone: () => void }) {
  const { pick } = useI18n();
  const [busy, setBusy] = useState(false);
  if (!task || typeof document === "undefined") return null;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const amount = get("collection_amount");
    if (amount && !/^[0-9]+(\.[0-9]+)?$/.test(amount)) { toast.error(pick("Price must be a number.", "السعر لازم يكون رقم.")); return; }
    const fields = {
      collection_amount: amount || "0",
      location_text: get("location_text"),
      notes: get("notes"),
      car_brand: get("car_brand"),
      car_model: get("car_model"),
      car_color: get("car_color"),
      plate_number: get("plate_number"),
    };
    setBusy(true);
    const { data, error } = await (supabase as any).rpc("edit_order", { p_task: task.id, p_fields: fields });
    setBusy(false);
    if (error) { toast.error(pick("Could not save the changes.", "تعذر حفظ التعديلات.")); return; }
    if (data === "ok") { toast.success(pick("Changes saved and logged in the order history.", "تم حفظ التعديلات وتسجيلها في سجل الأوردر.")); onClose(); onDone(); return; }
    if (data === "no_change") { toast.message(pick("Nothing changed.", "لم يتغير شيء.")); onClose(); return; }
    if (data === "bad_amount") { toast.error(pick("Price must be a number.", "السعر لازم يكون رقم.")); return; }
    if (data === "not_found") { toast.error(pick("The order was not found.", "الأوردر غير موجود.")); onClose(); onDone(); return; }
    toast.error(pick("Could not save the changes.", "تعذر حفظ التعديلات."));
  };

  const field = (name: string, label: string, value: any, type = "text") => (
    <div className="space-y-1"><Label>{label}</Label><Input name={name} type={type} defaultValue={value ?? ""} /></div>
  );

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <form className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border bg-background p-6 shadow-2xl" onClick={e => e.stopPropagation()} onSubmit={e => void submit(e)}>
        <h3 className="text-lg font-bold">{pick("Edit order price and data", "تعديل سعر وبيانات الأوردر")}</h3>
        <p className="mt-1 text-sm text-muted-foreground">#{task.serial_number || String(task.id).slice(0, 8)} · {pick("Every change is logged with your name.", "كل تعديل بيتسجل باسمك.")}</p>
        <div className="mt-4 space-y-3">
          {field("collection_amount", pick("Price to collect", "السعر المطلوب تحصيله"), task.collection_amount ?? 0, "number")}
          {field("location_text", pick("Address", "العنوان"), task.location_text)}
          <div className="grid grid-cols-2 gap-3">
            {field("car_brand", pick("Car brand", "ماركة العربية"), task.car_brand)}
            {field("car_model", pick("Car model", "الموديل"), task.car_model)}
            {field("car_color", pick("Car color", "اللون"), task.car_color)}
            {field("plate_number", pick("Plate number", "رقم اللوحة"), task.plate_number)}
          </div>
          {field("notes", pick("Notes", "ملاحظات"), task.notes)}
        </div>
        <div className="mt-6 flex gap-2">
          <Button type="submit" className="flex-1" disabled={busy}>{pick("Save", "حفظ")}</Button>
          <Button type="button" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>{pick("Back", "رجوع")}</Button>
        </div>
      </form>
    </div>,
    document.body
  );
}

export function OrderEditButton({ task, onDone }: { task: any; onDone: () => void }) {
  const { pick } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>{pick("Edit price and data", "تعديل السعر والبيانات")}</Button>
      <OrderEditDialog task={open ? task : null} onClose={() => setOpen(false)} onDone={onDone} />
    </>
  );
}
