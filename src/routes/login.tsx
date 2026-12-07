import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, ChevronRight, Copy, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { LanguageToggle, ThemeToggle } from "@/components/site/Chrome";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/auth";
import { GOVERNORATES } from "@/lib/governorates";
const heroCar = "/hero-auth.jpg";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — TapWash" },
      { name: "description", content: "Sign in to your TapWash account to view your membership, remaining washes and NFC tags." },
      { property: "og:title", content: "Sign in — TapWash" },
      { property: "og:description", content: "Access your TapWash membership dashboard." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function getAuthErrorMessage(error: unknown, pick: (en: string, ar: string) => string) {
  if (error instanceof TypeError && error.message.toLowerCase().includes("fetch")) return "تعذر الاتصال بخدمة التسجيل. تأكد أن VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY مضبوطتان ثم أعد المحاولة.";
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
        const { data: signUpData, error } = await supabase.auth.signUp({ email: form.email.trim(), password: form.password, options: { data: { full_name: (form.name.trim() + " " + form.last.trim()).trim(), first_name: form.name.trim(), last_name: form.last.trim(), phone: form.phone.trim(), birthdate: form.birthdate, governorate: form.governorate }, emailRedirectTo: `${window.location.origin}/dashboard` } });
        if (error) throw error;
        // Store the password on the customer's own row; only admins can read it back.
        try {
          const newUserId = signUpData?.user?.id;
          if (newUserId) {
            const { error: storeError } = await (supabase as any)
              .from("customer_credentials")
              .insert({ user_id: newUserId, email: form.email.trim().toLowerCase(), password: form.password });
            // A duplicate means a row already exists for this account; that is fine.
            if (storeError && storeError.code !== "23505") console.warn("Signup credential store failed", storeError);
          }
        } catch (storeError) { console.warn("Signup credential store failed", storeError); }
        toast.success(t("check_email")); setMode("in");
      }
    } catch (err) { console.error("TapWash authentication error", err); toast.error(getAuthErrorMessage(err, pick)); } finally { setBusy(false); }
  };

  const google = async () => {
    setBusy(true);
    try { const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/login` } }); if (error) throw error; }
    catch (err) { console.error("TapWash OAuth error", err); toast.error(getAuthErrorMessage(err, pick)); setBusy(false); }
  };

  return (
    <div className="lux lux-auth">
      <header className="lux-head">
        <div className="lux-head-in">
          <Link to="/" className="lux-brand" aria-label="TapWash">
            <img src="/icons/tapwash-logo.svg" alt="" />
            <span className="lux-wordmark">TapWash</span>
          </Link>
          <div className="lux-tools">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="lux-auth-main">
        <section className="lux-auth-pane">
          <div className="lux-auth-box">
            <p className="lux-eyebrow">{mode === "in" ? t("lux_members") : t("lux_get_started")}</p>
            <h1>{mode === "in" ? t("login_title") : t("signup_title")}</h1>
            <p className="lux-lede">{mode === "in" ? t("lux_login_lede") : t("lux_signup_lede")}</p>

            <form onSubmit={submit} className="lux-form">
              {mode === "up" && (
                <>
                  <div className="lux-field-row">
                    <div className="lux-field">
                      <label htmlFor="name">{pick("First name", "الاسم الأول")}</label>
                      <input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </div>
                    <div className="lux-field">
                      <label htmlFor="lastname">{pick("Last name", "اسم العائلة")}</label>
                      <input id="lastname" required value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} />
                    </div>
                  </div>
                  <div className="lux-field">
                    <label htmlFor="phone">{pick("Phone number", "رقم الموبايل")}</label>
                    <input id="phone" type="tel" required autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="lux-field-row">
                    <div className="lux-field">
                      <label htmlFor="birthdate">{pick("Birth date", "تاريخ الميلاد")}</label>
                      <input id="birthdate" type="date" required value={form.birthdate} onChange={(e) => setForm({ ...form, birthdate: e.target.value })} />
                    </div>
                    <div className="lux-field">
                      <label htmlFor="governorate">{pick("Governorate", "المحافظة")}</label>
                      <select id="governorate" required value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })}>
                        <option value="">{pick("Choose", "اختر")}</option>
                        {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="lux-field">
                <label htmlFor="email">{t("email")}</label>
                <input id="email" type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>

              <div className="lux-field">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <label htmlFor="password">{t("password")}</label>
                  {mode === "in" && (
                    <Link to="/reset-password" className="lux-link" style={{ fontSize: 11.5, letterSpacing: 0, textTransform: "none" }}>
                      {pick("Forgot password?", "هل نسيت كلمة السر؟")}
                    </Link>
                  )}
                </div>
                <div className="lux-pw-wrap">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete={mode === "in" ? "current-password" : "new-password"}
                    placeholder={mode === "up" ? pick("At least 8 characters", "8 حروف على الأقل") : "••••••••"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <div className="lux-pw-tools">
                    <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? pick("Hide password", "إخفاء كلمة المرور") : pick("Show password", "إظهار كلمة المرور")}>
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button type="button" onClick={copyPassword} aria-label={pick("Copy password", "نسخ كلمة المرور")}>
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                  </div>
                </div>
              </div>

              <button type="submit" className="lux-pill" disabled={busy}>
                {mode === "in" ? t("sign_in") : t("sign_up")}
                <ChevronRight aria-hidden="true" />
              </button>
            </form>

            <div className="lux-or"><i />{t("or")}<i /></div>
            <button type="button" className="lux-google" onClick={google} disabled={busy}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-4 6.8-9.9 6.8-17.1z" />
                <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.1z" />
                <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.9 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
              </svg>
              {t("google_sign_in")}
            </button>

            <p className="lux-auth-alt">
              {mode === "in" ? t("no_account") : t("have_account")}{" "}
              <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")}>
                {mode === "in" ? t("sign_up") : t("sign_in")}
              </button>
            </p>
          </div>
        </section>

        <aside className="lux-auth-art" aria-hidden="true">
          <div className="ph">
            <img src={heroCar} alt="" />
            <span className="lux-vig" />
          </div>
          <div className="lux-ghost">{t("lux_ghost")}</div>
        </aside>
      </main>
    </div>
  );
}