import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { solidDialogStyle } from "@/components/admin/solidDialog";
import { createResetLink, type ResetLinkInput } from "@/lib/accounts.functions";
import { useI18n } from "@/lib/i18n";

export function ResetLinkButton({ email }: { email: string | null | undefined }) {
  const { pick } = useI18n();
  const make = useServerFn(createResetLink) as unknown as (opts: { data: ResetLinkInput }) => Promise<{ link: string }>;
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const clean = String(email ?? "").trim();

  const run = async () => {
    if (!window.confirm(pick("Create a one-time password reset link for this account?", "عمل لينك لمرة واحدة لإعادة تعيين كلمة السر للحساب ده؟"))) return;
    setBusy(true);
    try {
      const out = await make({ data: { email: clean } });
      setLink(out.link);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : pick("Could not create the link.", "تعذر عمل اللينك."));
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success(pick("Copied.", "تم النسخ.")); } catch { toast.error(pick("Copy failed. Select the link and copy it.", "النسخ فشل. حدد اللينك وانسخه.")); }
  };

  return (
    <>
      <Button type="button" variant="outline" className="w-full border-dashed" disabled={busy || !clean} onClick={() => void run()}>
        {busy ? pick("Creating…", "جاري العمل…") : pick("Send password reset link", "إرسال رابط إعادة تعيين كلمة السر")}
      </Button>
      {!clean && <p className="text-center text-xs text-muted-foreground">{pick("This account has no email.", "الحساب ده مفيش له إيميل.")}</p>}
      <Dialog open={Boolean(link)} onOpenChange={(o) => { if (!o) setLink(""); }}>
        <DialogContent style={solidDialogStyle} className="border sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{pick("Password reset link", "رابط إعادة تعيين كلمة السر")}</DialogTitle>
            <DialogDescription>{pick("One-time link. Give it to the account owner yourself. Anyone with it can set a new password.", "لينك لمرة واحدة. سلمه لصاحب الحساب بنفسك. أي حد معاه اللينك يقدر يغير كلمة السر.")}</DialogDescription>
          </DialogHeader>
          <Input readOnly value={link} dir="ltr" onFocus={(e) => e.currentTarget.select()} />
          <Button onClick={() => void copy()}>{pick("Copy link", "نسخ اللينك")}</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
