import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import heroCar from "@/assets/hero-car.jpg";
import { useSession } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n";
import { ENTRY_CARD_SRC } from "./entryAssets";
const KEY = "tw-entry-v1";
const VIOLET = "linear-gradient(90deg,#ebe3ea 0%,#e2dbe6 25%,#cbc4de 45%,#aca5d9 62%,#8e83eb 80%,#7665ef 100%)";

const css = [
  ".twe{position:fixed;inset:0;z-index:999999000;overflow:hidden;background:#07080b;font-family:'Outfit',Manrope,system-ui,sans-serif;transition:opacity .35s ease}",
  ".twe.twe-out{opacity:0;pointer-events:none}",
  ".twe-layer{position:absolute;inset:0;transition:opacity .6s ease}",
  ".twe-layer.twe-hide{opacity:0;pointer-events:none}",
  ".twe-hero{position:absolute;left:0;right:0;top:0;height:78%;overflow:hidden;pointer-events:none}",
  ".twe-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 42%;-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 46%,rgba(0,0,0,.86) 62%,rgba(0,0,0,.42) 80%,rgba(0,0,0,.1) 92%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 46%,rgba(0,0,0,.86) 62%,rgba(0,0,0,.42) 80%,rgba(0,0,0,.1) 92%,transparent 100%)}",
  ".twe-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(118% 88% at 46% 34%,rgba(7,8,11,0) 36%,rgba(7,8,11,.62) 100%)}",
  ".twe-vig:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,8,11,.55) 0%,rgba(7,8,11,0) 22%,rgba(7,8,11,0) 52%,rgba(7,8,11,.55) 78%,rgba(7,8,11,.94) 100%)}",
  ".twe-ghost{position:absolute;left:0;right:0;top:54%;text-align:center;font-family:Outfit,sans-serif;font-weight:700;font-size:50px;line-height:1;letter-spacing:.16em;color:transparent;-webkit-text-stroke:1px rgba(195,160,106,.36);user-select:none;pointer-events:none}",
  ".twe-ghost.twe-ghost-2{top:50%}",
  ".twe-wbody{position:absolute;left:0;right:0;bottom:0;padding:0 24px calc(34px + env(safe-area-inset-bottom,0px));text-align:center;display:flex;flex-direction:column;box-sizing:border-box}",
  ".twe-l1{font-family:Outfit,sans-serif;font-size:10.5px;font-weight:600;letter-spacing:.44em;text-indent:.44em;text-transform:uppercase;color:#c3a06a}",
  ".twe-l2{margin-top:9px;font-family:Outfit,sans-serif;font-size:30px;font-weight:600;letter-spacing:-.3px;line-height:1.12;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}",
  ".twe-rule{width:40px;height:1px;margin:15px auto 0;background:linear-gradient(90deg,transparent,#c3a06a,transparent)}",
  ".twe-dots{display:flex;gap:7px;justify-content:center;align-items:center;margin-top:16px}",
  ".twe-dots span{display:block;width:5px;height:5px;border-radius:999px}",
  ".twe-dots span.on{width:20px;background:#c3a06a}",
  ".twe-btn{display:flex;align-items:center;justify-content:center;cursor:pointer;border:0;-webkit-tap-highlight-color:transparent;font-family:Outfit,sans-serif}",
  ".twe-start{margin-top:20px;width:100%;height:56px;border-radius:999px;font-size:16px;font-weight:600;color:#141008;background:linear-gradient(135deg,#e0c79a 0%,#c3a06a 52%,#b58a4b 100%);box-shadow:0 18px 34px -18px rgba(195,160,106,.75),inset 0 1px 0 rgba(255,255,255,.35)}",
  ".twe-silk{position:absolute;inset:0;background:radial-gradient(78% 44% at 4% -6%,rgba(104,170,226,.3) 0%,rgba(104,170,226,.1) 34%,rgba(7,8,11,0) 66%),radial-gradient(66% 40% at 96% 100%,rgba(195,160,106,.24) 0%,rgba(195,160,106,.08) 42%,rgba(7,8,11,0) 74%),radial-gradient(56% 34% at 88% 6%,rgba(40,84,138,.34) 0%,rgba(7,8,11,0) 74%),linear-gradient(158deg,#090b11 0%,#06070a 52%,#0c0a07 100%)}",
  ".twe-cardstage{position:absolute;left:0;right:0;top:32%;display:flex;justify-content:center;pointer-events:none}",
  ".twe-card{position:relative;width:min(76vw,292px);aspect-ratio:977/565;border-radius:12px;overflow:hidden;box-shadow:0 26px 46px -22px rgba(0,0,0,.95),0 10px 22px -12px rgba(0,0,0,.8),0 0 0 1px rgba(195,160,106,.14);-webkit-mask-image:radial-gradient(120% 120% at 50% 50%,#000 62%,rgba(0,0,0,.92) 84%,rgba(0,0,0,.55) 100%);mask-image:radial-gradient(120% 120% at 50% 50%,#000 62%,rgba(0,0,0,.92) 84%,rgba(0,0,0,.55) 100%);animation:twe-settle .9s cubic-bezier(.2,.8,.2,1) both}",
  "@keyframes twe-settle{from{opacity:0;transform:translateY(12px) scale(.965)}to{opacity:1;transform:none}}",
  ".twe-face{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}",
  "@media (prefers-reduced-motion: reduce){.twe-card{animation:none !important}}",
  ".twe-lbody{position:absolute;left:22px;right:22px;bottom:calc(28px + env(safe-area-inset-bottom,0px))}",
  ".twe-row{display:flex;gap:10px;align-items:center}",
  ".twe-signin{flex:1;height:56px;border-radius:999px;font-size:16px;font-weight:600;color:#141008;background:linear-gradient(135deg,#e0c79a 0%,#c3a06a 52%,#b58a4b 100%);box-shadow:0 18px 34px -18px rgba(195,160,106,.75),inset 0 1px 0 rgba(255,255,255,.35)}",
  ".twe-guest{width:56px;height:56px;flex:0 0 56px;padding:0;border-radius:999px;background:rgba(195,160,106,.06);border:1px solid rgba(195,160,106,.62)}",
  ".twe-or{margin:14px 0;display:flex;align-items:center;gap:12px;color:rgba(244,241,234,.6);font-size:11.5px;font-weight:500;letter-spacing:.18em;text-transform:uppercase}",
  ".twe-or i{flex:1;height:1px;background:rgba(244,241,234,.14)}",
  ".twe-google{width:100%;height:52px;border-radius:999px;background:#fff;border:0;color:#1f1f1f;font-family:inherit;font-size:15.5px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:10px}",
  "@media (min-width:640px){.twe{display:none}}",
].join("\n");

const GOOGLE = (
  <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-4 6.8-9.9 6.8-17.1z" />
    <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.9 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

export function EntryFlow() {
  const { user, ready } = useSession();
  const { mode } = useTheme();
  const { dir, pick } = useI18n();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [step, setStep] = useState<"welcome" | "login">("welcome");
  const [closing, setClosing] = useState(false);
  const checked = useRef(false);

  useEffect(() => {
    if (!ready || checked.done || typeof window === "undefined") return;
    checked.done = true;
    if (user) return;
    if (window.location.pathname !== "/") return;
    if (!window.matchMedia("(max-width: 639px)").matches) return;
    try {
      if (window.sessionStorage.getItem(KEY)) return;
    } catch {
      return;
    }
    if (!document.getElementById("twe-fonts")) {
      const link = document.createElement("link");
      link.id = "twe-fonts";
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Outfit:wght@600;800&display=swap";
      document.head.appendChild(link);
    }
    setShow(true);
  }, [ready, user]);

  useEffect(() => {
    if (!show) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [show]);


  if (!show) return null;

  const veil = "linear-gradient(180deg,rgba(7,8,11,.55) 0%,rgba(7,8,11,0) 22%,rgba(7,8,11,0) 52%,rgba(7,8,11,.55) 78%,rgba(7,8,11,.94) 100%)";
  const page = "#07080b";
  const dot = "rgba(244,241,234,.22)";
  const line1 = "#c3a06a";
  const line2 = "linear-gradient(135deg,#f6f3ec 0%,#d9bd8d 52%,#b58a4b 100%)";
  const shadow = "none";

  const finish = (after?: () => void) => {
    try {
      window.sessionStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
    after?.();
    setClosing(true);
    window.setTimeout(() => setShow(false), 380);
  };

  return (
    <>
      <style>{css}</style>
      <div className={closing ? "twe twe-out" : "twe"} dir="ltr" translate="no" lang="en">
        <div className={step === "welcome" ? "twe-layer" : "twe-layer twe-hide"} style={{ background: page }} aria-hidden={step !== "welcome"}>
          <div className="twe-hero">
            <img src={heroCar} alt="" />
            <div style={{ position: "absolute", inset: 0, background: veil }} />
          </div>
          <div className="twe-vig" />
          <div className="twe-ghost">Elegance</div>
          <div className="twe-wbody">
            <div>
              <div className="twe-l1" style={{ color: line1 }}>Car wash membership</div>
              <div className="twe-l2" style={{ backgroundImage: line2, filter: shadow }}>with NFC technology</div>
              <div className="twe-rule" />
            </div>
            <div className="twe-dots">
              <span className="on" />
              <span style={{ background: dot }} />
              <span style={{ background: dot }} />
            </div>
            <button type="button" className="twe-btn twe-start" onClick={() => setStep("login")}>
              Get Started
            </button>
          </div>
        </div>
        <div className={step === "login" ? "twe-layer" : "twe-layer twe-hide"} aria-hidden={step !== "login"}>
          <div className="twe-silk" aria-hidden="true" />
          <div className="twe-ghost twe-ghost-2">Elegance</div>
          <div className="twe-cardstage" aria-hidden="true">
            <div className="twe-card">
              <img className="twe-face" src={ENTRY_CARD_SRC} alt="" />
            </div>
          </div>
          <div className="twe-lbody" dir={dir}>
            <div className="twe-row" dir="ltr">
              <button type="button" className="twe-btn twe-signin" onClick={() => finish(() => void navigate({ to: "/login" }))}>
                Sign in
              </button>
              <button type="button" className="twe-btn twe-guest" aria-label="Continue as guest" onClick={() => finish()}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e0c79a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
            <div className="twe-or"><i />or<i /></div>
            <button type="button" className="twe-google" onClick={() => toast("Signing in with Google is coming soon. Use the normal sign-in for now.")}>
              {GOOGLE}
              <span>Continue with Google</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}