import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export function CancelPasswordCard() {
  const { pick } = useI18n();
  const [isSet, setIsSet] = useState<boolean | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);

  const check = async () => {
    const { data } = await (supabase as any).rpc("cancel_password_is_set");
    setIsSet(Boolean(data));
  };
  useEffect(() => { void check(); }, []);

  const save = async () => {
    if (busy) return;
    if (next.length < 4) { toast.error(pick("The password must be at least 4 characters.", "كلمة السر لازم تكون 4 حروف أو أرقام على الأقل.")); return; }
    if (next !== again) { toast.error(pick("The two passwords do not match.", "كلمتي السر مش متطابقين.")); return; }
    setBusy(true);
    const { data, error } = await (supabase as any).rpc("set_cancel_password", { p_new: next, p_current: isSet ? current : null });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (data === "ok") { toast.success(pick("Cancel password saved.", "تم حفظ كلمة سر الإلغاء.")); setCurrent(""); setNext(""); setAgain(""); void check(); return; }
    if (data === "wrong_current") { toast.error(pick("The current cancel password is wrong.", "كلمة سر الإلغاء الحالية غلط.")); return; }
    if (data === "locked") { toast.error(pick("Too many wrong attempts. Try again in 10 minutes.", "محاولات غلط كتير. جرّب بعد 10 دقايق.")); return; }
    if (data === "too_short") { toast.error(pick("The password must be at least 4 characters.", "كلمة السر لازم تكون 4 حروف أو أرقام على الأقل.")); return; }
    toast.error(pick("Could not save the password.", "تعذر حفظ كلمة السر."));
  };

  return (
    <div className="panel mt-6 grid gap-4 p-6 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <h2 className="text-lg font-bold">{pick("Order cancel password", "كلمة سر إلغاء الأوردرات")}</h2>
        <p className="text-sm text-muted-foreground">{isSet === false ? pick("No cancel password is set yet. Orders cannot be cancelled until you set one.", "لسه مفيش كلمة سر للإلغاء. مش هتقدر تلغي أوردر قبل ما تحددها.") : pick("Needed every time an order is cancelled. Stored encrypted.", "بتتطلب كل مرة تلغي فيها أوردر. محفوظة مشفرة.")}</p>
      </div>
      {isSet ? <div className="space-y-2 sm:col-span-2"><Label>{pick("Current cancel password", "كلمة سر الإلغاء الحالية")}</Label><Input type="password" autoComplete="off" value={current} onChange={e => setCurrent(e.target.value)} /></div> : null}
      <div className="space-y-2"><Label>{pick("New cancel password", "كلمة سر الإلغاء الجديدة")}</Label><Input type="password" autoComplete="new-password" value={next} onChange={e => setNext(e.target.value)} /></div>
      <div className="space-y-2"><Label>{pick("Repeat the new password", "أعد كتابة كلمة السر")}</Label><Input type="password" autoComplete="new-password" value={again} onChange={e => setAgain(e.target.value)} /></div>
      <div className="sm:col-span-2"><Button disabled={busy || isSet === null} onClick={() => void save()}>{pick("Save cancel password", "حفظ كلمة سر الإلغاء")}</Button></div>
    </div>
  );
}
