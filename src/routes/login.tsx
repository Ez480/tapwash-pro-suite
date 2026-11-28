import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, Eye, EyeOff, Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LanguageToggle, ThemeToggle } from "@/components/site/Chrome";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/auth";
import heroCar from "@/assets/hero-car.jpg";
import { GOVERNORATES } from "@/lib/governorates";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — TapWash Membership Portal" },
      { name: "description", content: "Sign in to your TapWash account to view your membership, remaining washes and NFC tags." },
      { property: "og:title", content: "Sign in — TapWash" },
      { property: "og:description", content: "Access your TapWash membership dashboard." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function getAuthErrorMessage(error: unknown, pick: (en: string, ar: string) => string) {
  if (error instanceof TypeError && error.message.toLowerCase().includes("fetch")) return "تعذر الاتصال بخدمة التسجيل. تأكد أن VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY مضبوطتان في Vercel ثم أعد المحاولة.";
  if (error instanceof Error) return error.message;
  return pick("An unexpected error occurred during sign-up.", "حدث خطأ غير متوقع أثناء التسجيل.");
}

async function getLandingPath(userId: string) {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw error;
  const roles = (data ?? []).map((row) => row.role as string);
  if (roles.includes("admin")) return "/admin" as const;
  if (roles.includes("employee")) return "/employee-tasks" as const;
  return "/dashboard" as const;
}

function LoginPage() {
  const { t, pick } = useI18n();
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: "", last: "", phone: "", birthdate: "", governorate: "", email: "", password: "" });

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;
    void getLandingPath(user.id).then((path) => { if (!cancelled) navigate({ to: path, replace: true }); }).catch((error) => {
      console.error("Failed to resolve user role", error);
      if (!cancelled) navigate({ to: "/dashboard", replace: true });
    });
    return () => { cancelled = true; };
  }, [ready, user, navigate]);

  const copyPassword = async () => {
    if (!form.password) return toast.error(pick("Enter a password first", "اكتب كلمة المرور أولاً"));
    try { await navigator.clipboard.writeText(form.password); setCopied(true); toast.success(pick("Password copied", "تم نسخ كلمة المرور")); window.setTimeout(() => setCopied(false), 1500); } catch { toast.error(pick("Could not copy the password", "تعذر نسخ كلمة المرور")); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      if (mode === "in") {
        const { data, error } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
        if (error) throw error;
        const path = data.user ? await getLandingPath(data.user.id) : "/dashboard";
        navigate({ to: path, replace: true });
      } else {
        const { error } = await supabase.auth.signUp({ email: form.email.trim(), password: form.password, options: { data: { full_name: (form.name.trim() + " " + form.last.trim()).trim(), first_name: form.name.trim(), last_name: form.last.trim(), phone: form.phone.trim(), birthdate: form.birthdate, governorate: form.governorate }, emailRedirectTo: `${window.location.origin}/dashboard` } });
        if (error) throw error;
        toast.success(t("check_email")); setMode("in");
      }
    } catch (err) { console.error("TapWash authentication error", err); toast.error(getAuthErrorMessage(err, pick)); } finally { setBusy(false); }
  };

  const google = async () => {
    setBusy(true);
    try { const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/login` } }); if (error) throw error; }
    catch (err) { console.error("TapWash OAuth error", err); toast.error(getAuthErrorMessage(err)); setBusy(false); }
  };

  return (
    <div className="auth-page-glass grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col p-6 sm:p-10"><div className="flex items-center justify-between"><Link to="/" className="flex items-center gap-2.5"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-transparent p-0"><img src="/icons/tapwash-logo.svg" alt="TapWash" className="size-10 object-contain" /></span><span className="font-display text-base font-bold">{t("brand")}</span></Link><div className="flex items-center gap-2"><LanguageToggle /><ThemeToggle /></div></div><div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12"><h1 className="animate-fade-up text-3xl font-bold">{mode === "in" ? t("login_title") : t("signup_title")}</h1><p className="mt-2 text-sm text-muted-foreground">{mode === "in" ? t("login_sub") : t("signup_sub")}</p><form onSubmit={submit} className="mt-8 space-y-4">{mode === "up" && <><div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="name">{pick("First name", "الاسم الأول")}</Label><Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div className="space-y-2"><Label htmlFor="lastname">{pick("Last name", "اسم العائلة")}</Label><Input id="lastname" required value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} /></div></div><div className="space-y-2"><Label htmlFor="phone">{pick("Phone number", "رقم الموبايل")}</Label><Input id="phone" type="tel" required autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div><div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="birthdate">{pick("Birth date", "تاريخ الميلاد")}</Label><Input id="birthdate" type="date" required value={form.birthdate} onChange={(e) => setForm({ ...form, birthdate: e.target.value })} /></div><div className="space-y-2"><Label htmlFor="governorate">{pick("Governorate", "المحافظة")}</Label><select id="governorate" required value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })} className="h-10 w-full rounded-md border bg-background px-2 text-sm"><option value="">{pick("Choose", "اختر")}</option>{GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}</select></div></div></>}<div className="space-y-2"><Label htmlFor="email">{t("email")}</Label><Input id="email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div><div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">{t("password")}</Label>{mode === "in" && <Link to="/reset-password" className="text-sm font-medium text-primary hover:underline">{pick("Forgot password?", "هل نسيت كلمة السر؟")}</Link>}</div><div className="relative"><Input id="password" type={showPassword ? "text" : "password"} required minLength={6} autoComplete={mode === "in" ? "current-password" : "new-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="pe-24" /><div className="absolute inset-y-0 end-2 flex items-center gap-1"><button type="button" onClick={() => setShowPassword((v) => !v)} className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={showPassword ? pick("Hide password", "إخفاء كلمة المرور") : pick("Show password", "إظهار كلمة المرور")} title={showPassword ? pick("Hide password", "إخفاء كلمة المرور") : pick("Show password", "إظهار كلمة المرور")}>{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button><button type="button" onClick={copyPassword} className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={pick("Copy password", "نسخ كلمة المرور")} title={pick("Copy password", "نسخ كلمة المرور")}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</button></div></div></div><Button type="submit" size="lg" className="w-full" disabled={busy}>{mode === "in" ? t("sign_in") : t("sign_up")}</Button></form><div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground"><span className="h-px flex-1 bg-border" />{t("or")}<span className="h-px flex-1 bg-border" /></div><Button variant="outline" size="lg" onClick={google} disabled={busy}>{t("google_sign_in")}</Button><p className="mt-8 text-center text-sm text-muted-foreground">{mode === "in" ? t("no_account") : t("have_account")} {" "}<button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="font-semibold text-primary hover:underline">{mode === "in" ? t("sign_up") : t("sign_in")}</button></p></div></div><div className="relative hidden lg:block"><img src={heroCar} alt={pick("TapWash detailing studio", "استوديو تاب واش")} width={1600} height={1200} className="size-full object-cover" /><div className="surface-ink absolute inset-0 opacity-45" /><div className="absolute bottom-12 start-12 end-12 text-ink-foreground"><p className="font-display text-3xl font-bold">{t("hero_badge")}</p><p className="mt-2 max-w-md opacity-70">{t("cta_sub")}</p></div></div>
    </div>
  );
}
