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
    <div className="auth-soft-page relative flex min-h-screen flex-col overflow-hidden px-4 py-5 sm:px-6 sm:py-8">
      <style>{`
        .auth-soft-page{isolation:isolate;background:radial-gradient(ellipse at 8% 12%,rgba(255,222,216,.92),transparent 34%),radial-gradient(ellipse at 91% 18%,rgba(165,211,244,.9),transparent 38%),radial-gradient(ellipse at 88% 88%,rgba(199,225,247,.82),transparent 34%),linear-gradient(135deg,#f8eeee 0%,#edf5fb 52%,#e6f1fb 100%);color:#172b45}
        .auth-soft-page:before,.auth-soft-page:after{content:"";position:absolute;z-index:-1;border-radius:9999px;filter:blur(2px);pointer-events:none}
        .auth-soft-page:before{width:340px;height:340px;left:-150px;bottom:4%;background:rgba(255,255,255,.42)}
        .auth-soft-page:after{width:420px;height:420px;right:-190px;top:42%;background:rgba(124,190,235,.14)}
        .auth-soft-panel{background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.88);box-shadow:0 28px 75px rgba(67,112,151,.13),inset 0 1px 0 rgba(255,255,255,.95);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px)}
        .auth-soft-input{height:48px!important;border:1px solid rgba(190,207,222,.42)!important;border-radius:9999px!important;background:rgba(245,249,252,.88)!important;box-shadow:inset 4px 4px 10px rgba(139,159,178,.14),inset -4px -4px 10px rgba(255,255,255,.96)!important;padding-inline:18px!important;color:#243b55!important}
        .auth-soft-input:focus-visible{outline:2px solid rgba(48,151,222,.28)!important;outline-offset:2px!important;border-color:rgba(55,157,222,.55)!important}
        .auth-soft-primary{height:52px;border-radius:9999px;background:linear-gradient(105deg,#248bd0,#55b9ec);color:#fff;font-weight:700;box-shadow:0 12px 25px rgba(39,139,207,.24);transition:transform .2s,box-shadow .2s}
        .auth-soft-primary:hover{transform:translateY(-1px);box-shadow:0 15px 28px rgba(39,139,207,.3)}
        .auth-soft-secondary{height:50px;border-radius:9999px;border:1px solid rgba(184,204,220,.65);background:rgba(255,255,255,.7);color:#28445e;box-shadow:0 7px 18px rgba(74,112,145,.08)}
        .auth-soft-label{color:#526b82;font-weight:600}
        .auth-soft-link{color:#1688cb;font-weight:600}
        .dark .auth-soft-page{background:radial-gradient(ellipse at 8% 12%,rgba(57,78,113,.42),transparent 36%),radial-gradient(ellipse at 91% 18%,rgba(24,100,151,.35),transparent 38%),linear-gradient(135deg,#0b1728 0%,#10253a 52%,#102c43 100%);color:#edf6ff}
        .dark .auth-soft-panel{background:rgba(17,36,56,.82);border-color:rgba(132,177,209,.2);box-shadow:0 28px 75px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.07)}
        .dark .auth-soft-input{background:rgba(7,22,38,.72)!important;border-color:rgba(132,177,209,.22)!important;color:#eff7ff!important;box-shadow:inset 4px 4px 10px rgba(0,0,0,.2),inset -3px -3px 9px rgba(255,255,255,.025)!important}
        .dark .auth-soft-label{color:#c0d5e7}
        .dark .auth-soft-secondary{background:rgba(26,54,79,.72);border-color:rgba(132,177,209,.24);color:#edf6ff}
        @media(max-width:480px){.auth-soft-panel{border-radius:26px!important}.auth-soft-input{height:46px!important}}
        @media(prefers-reduced-motion:reduce){.auth-soft-primary{transition:none}}
        /* Soft Glass Premium — complete auth treatment */
        .auth-soft-page{
          background-color:#edf5fb;
          background-image:
            radial-gradient(ellipse at 12% 18%,rgba(255,220,216,.78),transparent 31%),
            radial-gradient(ellipse at 88% 14%,rgba(132,199,239,.58),transparent 34%),
            radial-gradient(ellipse at 76% 86%,rgba(184,213,244,.72),transparent 32%),
            repeating-linear-gradient(148deg,transparent 0 72px,rgba(255,255,255,.22) 73px 75px,transparent 76px 148px),
            linear-gradient(135deg,#f8f1f0 0%,#edf6fc 48%,#e4f1fa 100%);
        }
        .auth-soft-panel{
          position:relative;isolation:isolate;overflow:hidden;
          border-radius:34px!important;
          background:linear-gradient(145deg,rgba(255,255,255,.86),rgba(244,250,255,.68))!important;
          border:1px solid rgba(255,255,255,.96)!important;
          box-shadow:0 24px 70px rgba(45,104,150,.16),0 4px 16px rgba(72,119,157,.06),inset 0 1px 0 #fff!important;
          backdrop-filter:blur(26px);-webkit-backdrop-filter:blur(26px);
        }
        .auth-soft-panel:before{
          content:"";position:absolute;z-index:-1;inset:0 0 auto;height:170px;pointer-events:none;
          background:radial-gradient(ellipse at 50% 0%,rgba(128,198,237,.2),transparent 72%);
        }
        .auth-soft-panel h1{color:#183650;letter-spacing:-.035em}
        .auth-soft-panel .text-muted-foreground{color:#698197}
        .auth-soft-label{color:#3f607a!important;font-size:.875rem}
        .auth-soft-input{
          height:52px!important;border-radius:16px!important;
          border:1px solid rgba(161,190,211,.48)!important;
          background:rgba(249,252,255,.92)!important;
          box-shadow:0 3px 10px rgba(70,115,150,.045),inset 0 1px 2px rgba(255,255,255,.95)!important;
          padding-inline:17px!important;
        }
        .auth-soft-input:hover{border-color:rgba(74,160,211,.58)!important}
        .auth-soft-primary{
          height:54px;border-radius:16px!important;
          background:linear-gradient(105deg,#167fbe 0%,#39a8df 58%,#69c5e9 100%)!important;
          box-shadow:0 10px 22px rgba(33,137,194,.22)!important;
          letter-spacing:.01em;
        }
        .auth-soft-secondary{
          height:52px;border-radius:16px!important;
          border:1px solid rgba(167,193,212,.65)!important;
          background:rgba(255,255,255,.78)!important;
          box-shadow:0 5px 14px rgba(66,109,143,.07)!important;
        }
        .auth-soft-panel button[aria-label*="password"],
        .auth-soft-panel button[title*="password"],
        .auth-soft-panel button[aria-label*="كلمة المرور"],
        .auth-soft-panel button[title*="كلمة المرور"]{
          color:#328fc3!important;border-radius:12px;
        }
        .auth-soft-link{color:#087fbd!important}
        .dark .auth-soft-page{
          background-color:#091a2c;
          background-image:radial-gradient(ellipse at 10% 15%,rgba(63,91,133,.38),transparent 34%),radial-gradient(ellipse at 90% 12%,rgba(20,111,159,.28),transparent 34%),repeating-linear-gradient(148deg,transparent 0 72px,rgba(165,209,239,.035) 73px 75px,transparent 76px 148px),linear-gradient(135deg,#091827,#102a40 58%,#0b2136);
        }
        .dark .auth-soft-panel{
          background:linear-gradient(145deg,rgba(22,46,68,.94),rgba(13,34,54,.9))!important;
          border-color:rgba(154,197,224,.22)!important;
          box-shadow:0 26px 76px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.09)!important;
        }
        .dark .auth-soft-panel h1{color:#f1f8ff}
        .dark .auth-soft-panel .text-muted-foreground{color:#a9c0d3}
        .dark .auth-soft-input{
          background:rgba(5,20,35,.72)!important;border-color:rgba(134,177,207,.27)!important;
          box-shadow:inset 0 1px 2px rgba(0,0,0,.18)!important;color:#f2f8fd!important;
        }
        .dark .auth-soft-label{color:#c5d9e8!important}
        .dark .auth-soft-secondary{background:rgba(32,61,85,.8)!important;border-color:rgba(146,188,215,.28)!important;color:#eff8ff!important}
        @media(max-width:640px){
          .auth-soft-page{padding-top:14px;padding-bottom:14px}
          .auth-soft-panel{border-radius:26px!important;padding:26px 20px!important}
          .auth-soft-panel h1{font-size:26px}
          .auth-soft-input{height:49px!important}
        }


        /* Strong frosted-glass finish: visible background through the auth card */
        .auth-soft-page{
          background-color:#b9ddf7!important;
          background-image:
            radial-gradient(ellipse at 7% 18%,rgba(255,205,224,.94) 0%,rgba(255,205,224,0) 37%),
            radial-gradient(ellipse at 91% 16%,rgba(95,184,244,.88) 0%,rgba(95,184,244,0) 40%),
            radial-gradient(ellipse at 52% 100%,rgba(157,207,246,.82) 0%,rgba(157,207,246,0) 45%),
            linear-gradient(125deg,#f9dfea 0%,#d9eafa 48%,#83c4f2 100%)!important;
        }
        .auth-soft-page:before,.auth-soft-page:after{display:none!important}
        .auth-soft-panel{
          background:linear-gradient(135deg,rgba(255,255,255,.76),rgba(235,246,255,.68))!important;
          border:1px solid rgba(255,255,255,.94)!important;
          box-shadow:0 30px 88px rgba(27,105,163,.2),
            0 8px 28px rgba(255,255,255,.22),
            inset 0 1.5px 0 rgba(255,255,255,.98),
            inset 0 -1px 0 rgba(117,181,222,.24)!important;
          -webkit-backdrop-filter:blur(48px) saturate(155%)!important;
          backdrop-filter:blur(48px) saturate(155%)!important;
        }
        .auth-soft-panel:before{
          height:100%;
          background:
            linear-gradient(118deg,rgba(255,255,255,.24),transparent 42%),
            radial-gradient(ellipse at 85% 0%,rgba(100,190,244,.22),transparent 55%);
        }
        .auth-soft-input{
          background:rgba(255,255,255,.58)!important;
          border-color:rgba(255,255,255,.82)!important;
          box-shadow:0 5px 16px rgba(35,111,163,.08),
            inset 0 1px 0 rgba(255,255,255,.95)!important;
          -webkit-backdrop-filter:blur(14px)!important;
          backdrop-filter:blur(14px)!important;
        }
        .auth-soft-secondary{
          background:rgba(255,255,255,.48)!important;
          border-color:rgba(255,255,255,.82)!important;
          -webkit-backdrop-filter:blur(14px)!important;
          backdrop-filter:blur(14px)!important;
        }
        .dark .auth-soft-page{
          background-image:
            radial-gradient(ellipse at 7% 18%,rgba(100,68,112,.42),transparent 38%),
            radial-gradient(ellipse at 91% 16%,rgba(26,117,171,.52),transparent 40%),
            linear-gradient(125deg,#172238 0%,#102b46 52%,#0b3a5b 100%)!important;
        }
        .dark .auth-soft-panel{
          background:linear-gradient(135deg,rgba(20,43,65,.82),rgba(13,37,59,.76))!important;
          border-color:rgba(211,237,255,.3)!important;
          -webkit-backdrop-filter:blur(48px) saturate(150%)!important;
          backdrop-filter:blur(48px) saturate(150%)!important;
          box-shadow:0 28px 85px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.2)!important;
        }
        .dark .auth-soft-input,.dark .auth-soft-secondary{
          background:rgba(5,23,40,.48)!important;
          border-color:rgba(185,220,244,.24)!important;
        }
        @media(max-width:640px){
          .auth-soft-panel{
            background:linear-gradient(135deg,rgba(255,255,255,.78),rgba(231,244,255,.70))!important;
            -webkit-backdrop-filter:blur(42px) saturate(150%)!important;
            backdrop-filter:blur(42px) saturate(150%)!important;
          }
        }

        /* Classic Luxury treatment for sign-in and first-time registration. */
        .auth-soft-page{background-color:#171613!important;background-image:radial-gradient(ellipse at 8% 10%,rgba(177,146,91,.28),transparent 36%),radial-gradient(ellipse at 92% 18%,rgba(114,100,74,.22),transparent 38%),linear-gradient(135deg,#171613,#26231d 55%,#121210)!important;color:#f5f0e5!important}
        .auth-soft-page:before,.auth-soft-page:after{display:none!important}
        html body .auth-soft-panel{background:linear-gradient(145deg,rgba(42,39,32,.94),rgba(27,26,22,.91))!important;border:1px solid rgba(201,176,130,.28)!important;box-shadow:0 28px 76px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.08)!important;backdrop-filter:blur(26px) saturate(125%)!important;-webkit-backdrop-filter:blur(26px) saturate(125%)!important}
        .auth-soft-panel h1{color:#f6f0e4!important}.auth-soft-panel .text-muted-foreground{color:#bdb4a2!important}.auth-soft-label{color:#d7c9ad!important}
        .auth-soft-input{background:rgba(14,14,12,.72)!important;border:1px solid rgba(201,176,130,.28)!important;color:#f7f2e8!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.22)!important}
        .auth-soft-primary{background:linear-gradient(105deg,#9c8053,#c1a578)!important;color:#171511!important;box-shadow:0 10px 24px rgba(0,0,0,.24)!important}
        .auth-soft-secondary{background:rgba(255,255,255,.06)!important;border-color:rgba(201,176,130,.3)!important;color:#f3ecdd!important}.auth-soft-link{color:#d6b987!important}
        .auth-soft-page header>div{background:rgba(255,255,255,.06)!important;border-color:rgba(201,176,130,.2)!important}.auth-soft-page footer{color:rgba(225,215,194,.58)!important}
      `}</style>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 rounded-full px-2 py-1.5">
          <img src="/icons/tapwash-logo.svg" alt="TapWash" className="size-10 object-contain sm:size-11" />
          <span className="font-display text-lg font-bold tracking-tight sm:text-xl">{t("brand")}</span>
        </Link>
        <div className="flex items-center gap-2 rounded-full border border-white/60 bg-white/45 p-1 shadow-sm backdrop-blur-xl">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center py-8 sm:py-10">
        <section className="auth-soft-panel w-full max-w-[520px] rounded-[32px] px-5 py-7 sm:px-10 sm:py-10">
          <div className="mx-auto mb-7 max-w-sm text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl border border-white/90 bg-white/65 shadow-[0_8px_22px_rgba(77,145,190,.13)]">
              <img src="/icons/tapwash-logo.svg" alt="" className="size-10 object-contain" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-[30px]">{mode === "in" ? t("login_title") : t("signup_title")}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{mode === "in" ? t("login_sub") : t("signup_sub")}</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "up" && <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2"><Label className="auth-soft-label" htmlFor="name">{pick("First name", "الاسم الأول")}</Label><Input className="auth-soft-input" id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="space-y-2"><Label className="auth-soft-label" htmlFor="lastname">{pick("Last name", "اسم العائلة")}</Label><Input className="auth-soft-input" id="lastname" required value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} /></div>
              </div>
              <div className="space-y-2"><Label className="auth-soft-label" htmlFor="phone">{pick("Phone number", "رقم الموبايل")}</Label><Input className="auth-soft-input" id="phone" type="tel" required autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2"><Label className="auth-soft-label" htmlFor="birthdate">{pick("Birth date", "تاريخ الميلاد")}</Label><Input className="auth-soft-input" id="birthdate" type="date" required value={form.birthdate} onChange={(e) => setForm({ ...form, birthdate: e.target.value })} /></div>
                <div className="space-y-2"><Label className="auth-soft-label" htmlFor="governorate">{pick("Governorate", "المحافظة")}</Label><select id="governorate" required value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })} className="auth-soft-input w-full text-sm"><option value="">{pick("Choose", "اختر")}</option>{GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
            </>}

            <div className="space-y-2"><Label className="auth-soft-label" htmlFor="email">{t("email")}</Label><Input className="auth-soft-input" id="email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3"><Label className="auth-soft-label" htmlFor="password">{t("password")}</Label>{mode === "in" && <Link to="/reset-password" className="auth-soft-link text-xs hover:underline sm:text-sm">{pick("Forgot password?", "هل نسيت كلمة السر؟")}</Link>}</div>
              <div className="relative">
                <Input className="auth-soft-input pe-24" id="password" type={showPassword ? "text" : "password"} required minLength={6} autoComplete={mode === "in" ? "current-password" : "new-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <div className="absolute inset-y-0 end-2 flex items-center gap-1">
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="rounded-full p-2 text-muted-foreground transition hover:bg-sky-100/70 hover:text-foreground dark:hover:bg-sky-900/40" aria-label={showPassword ? pick("Hide password", "إخفاء كلمة المرور") : pick("Show password", "إظهار كلمة المرور")} title={showPassword ? pick("Hide password", "إخفاء كلمة المرور") : pick("Show password", "إظهار كلمة المرور")}>{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
                  <button type="button" onClick={copyPassword} className="rounded-full p-2 text-muted-foreground transition hover:bg-sky-100/70 hover:text-foreground dark:hover:bg-sky-900/40" aria-label={pick("Copy password", "نسخ كلمة المرور")} title={pick("Copy password", "نسخ كلمة المرور")}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</button>
                </div>
              </div>
            </div>
            <Button type="submit" size="lg" className="auth-soft-primary w-full" disabled={busy}>{mode === "in" ? t("sign_in") : t("sign_up")}</Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground"><span className="h-px flex-1 bg-border/70" />{t("or")}<span className="h-px flex-1 bg-border/70" /></div>
          <Button variant="outline" size="lg" className="auth-soft-secondary w-full" onClick={google} disabled={busy}>{t("google_sign_in")}</Button>
          <p className="mt-7 text-center text-sm leading-6 text-muted-foreground">
            {mode === "in" ? t("no_account") : t("have_account")}{" "}
            <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="auth-soft-link hover:underline">{mode === "in" ? t("sign_up") : t("sign_in")}</button>
          </p>
        </section>
      </main>

      <footer className="relative z-10 pb-1 text-center text-xs text-slate-500/80 dark:text-slate-400/75">TapWash · Premium Car-Wash Membership</footer>
    </div>
  );
}
