import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/auth";

const css = ".tw-lang-btn{background:linear-gradient(135deg,rgba(255,255,255,.92),rgba(150,200,255,.66) 55%,rgba(255,186,192,.62));-webkit-backdrop-filter:blur(18px) saturate(150%);backdrop-filter:blur(18px) saturate(150%)}html.dark .tw-lang-btn{background:linear-gradient(135deg,rgba(255,255,255,.16),rgba(120,175,255,.16) 55%,rgba(255,150,160,.12))}";

export function LanguageButton({ className = "" }: { className?: string }) {
  const { lang, setLang } = useI18n();
  const { user } = useSession();
  const queryClient = useQueryClient();
  const nextLang = lang === "ar" ? "en" : "ar";
  const changeLang = () => {
    window.localStorage.setItem("tapwash.lang", nextLang);
    setLang(nextLang);
    if (user?.id) queryClient.setQueryData(["profile", user.id], (p: any) => (p ? { ...p, language: nextLang } : p));
  };
  return <>
    <style>{css}</style>
    <button type="button" onClick={changeLang} aria-label={nextLang === "en" ? "English" : "العربية"} title={nextLang === "en" ? "English" : "العربية"} className={"tw-lang-btn flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-foreground " + className}>{nextLang === "en" ? "EN" : "ع"}</button>
  </>;
}
