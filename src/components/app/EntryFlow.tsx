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
  ".twe{position:fixed;inset:0;z-index:999999000;overflow:hidden;background:#07080b;font-family:'IBM Plex Sans Arabic',Manrope,system-ui,sans-serif;transition:opacity .35s ease}",
  ".twe.twe-out{opacity:0;pointer-events:none}",
  ".twe-layer{position:absolute;inset:0;transition:opacity .6s ease}",
  ".twe-layer.twe-hide{opacity:0;pointer-events:none}",
  ".twe-hero{position:absolute;left:0;right:0;top:0;height:90%;overflow:hidden;pointer-events:none}",
  ".twe-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 32%;-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 28%,rgba(0,0,0,.82) 46%,rgba(0,0,0,.45) 64%,rgba(0,0,0,.14) 82%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 28%,rgba(0,0,0,.82) 46%,rgba(0,0,0,.45) 64%,rgba(0,0,0,.14) 82%,transparent 100%)}",
  ".twe-glow{position:absolute;left:-160px;right:-160px;top:39%;height:520px;filter:blur(18px);pointer-events:none}",
  ".twe-wbody{position:relative;z-index:2;height:100%;display:flex;flex-direction:column;padding:67.5vh 28px calc(22px + env(safe-area-inset-bottom,0px));text-align:center;box-sizing:border-box}",
  "@supports (height:1dvh){.twe-wbody{padding-top:67.5dvh}}",
  ".twe-l1{font-family:Outfit,sans-serif;font-weight:600;font-size:17px;letter-spacing:5px;text-transform:uppercase}",
  ".twe-l2{font-family:Outfit,sans-serif;margin-top:6px;font-weight:800;font-size:31px;line-height:1.1;letter-spacing:-.5px;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}",
  ".twe-bar{width:44px;height:4px;border-radius:999px;margin:10px auto 0;background:#f97316}",
  ".twe-dots{display:flex;gap:7px;justify-content:center;align-items:center;margin-top:22px}",
  ".twe-dots span{display:block;width:6px;height:6px;border-radius:999px}",
  ".twe-dots span.on{width:22px;background:#f97316}",
  ".twe-btn{display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.7);border-radius:999px;background:" + VIOLET + ";color:#17142b !important;font-weight:700;cursor:pointer;box-shadow:0 16px 30px -14px rgba(118,101,239,.6);-webkit-tap-highlight-color:transparent}",
  ".twe-btn:active{transform:scale(.985)}",
  ".twe-start{margin-top:auto;width:100%;height:58px;font-family:Outfit,sans-serif;font-size:17px;font-weight:600}",
  ".twe-silk{position:absolute;inset:0;overflow:hidden;background:#0a1220}",
  ".twe-blob{position:absolute;display:block;border-radius:50%;filter:blur(80px);will-change:transform}",
  ".twe-blob.b1{left:-30%;top:-18%;width:96vw;height:96vw;opacity:.55;background:radial-gradient(circle at 50% 50%,rgba(30,64,175,.85),rgba(24,52,140,.18) 58%,transparent 72%);animation:twe-drift1 14s ease-in-out infinite alternate}",
  ".twe-blob.b2{right:-34%;top:6%;width:92vw;height:92vw;opacity:.42;background:radial-gradient(circle at 50% 50%,rgba(37,99,235,.8),rgba(26,66,160,.16) 58%,transparent 72%);animation:twe-drift2 17s ease-in-out infinite alternate}",
  ".twe-blob.b3{left:-22%;bottom:-30%;width:104vw;height:104vw;opacity:.42;background:radial-gradient(circle at 50% 50%,rgba(23,54,150,.8),rgba(18,42,116,.16) 56%,transparent 70%);animation:twe-drift3 21s ease-in-out infinite alternate}",
  ".twe-blob.b4{right:-18%;bottom:-22%;width:70vw;height:70vw;opacity:.3;background:radial-gradient(circle at 50% 50%,rgba(45,110,220,.7),rgba(24,66,170,.12) 56%,transparent 70%);animation:twe-drift4 25s ease-in-out infinite alternate}",
  ".twe-silk:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,16,28,0) 0%,rgba(8,16,28,.18) 46%,rgba(8,16,28,.62) 74%,#050a12 100%)}",
  ".twe-cardstage{position:absolute;left:0;right:0;top:23%;display:flex;justify-content:center;pointer-events:none}",
  ".twe-card{position:relative;width:min(72vw,286px);aspect-ratio:977/565;border-radius:10px;overflow:hidden;background:#0b0b0d;box-shadow:0 2px 7px -3px rgba(0,0,0,.55);animation:twe-settle .9s cubic-bezier(.2,.8,.2,1) both}",
  "@keyframes twe-settle{from{opacity:0;transform:translateY(12px) scale(.965)}to{opacity:1;transform:none}}",
  ".twe-face{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block}",
  "@media (prefers-reduced-motion: reduce){.twe-blob,.twe-card{animation:none !important}}",
  ".twe-lbody{position:absolute;left:28px;right:28px;bottom:calc(22px + env(safe-area-inset-bottom,0px))}",
  ".twe-row{display:flex;gap:10px;align-items:center}",
  ".twe-signin{flex:1;height:56px;font-size:17.5px;border:0}",
  ".twe-guest{width:56px;height:56px;flex:0 0 56px;padding:0;border:0;background:linear-gradient(135deg,#e2dbe6 0%,#aca5d9 55%,#7665ef 100%)}",
  ".twe-or{margin:14px 0;display:flex;align-items:center;gap:12px;color:rgba(255,255,255,.85);font-size:13px;font-weight:500}",
  ".twe-or i{flex:1;height:1px;background:rgba(255,255,255,.35)}",
  ".twe-google{width:100%;height:52px;border-radius:999px;background:#fff;border:0;color:#1f1f1f !important;font-family:inherit;font-size:15.5px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;-webkit-tap-highlight-color:transparent}",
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

  const dark = mode === "dark";
  const veil = dark
    ? "linear-gradient(180deg,rgba(7,11,22,.55) 0%,rgba(7,11,22,.18) 22%,rgba(10,16,32,0) 48%,rgba(10,16,32,.35) 72%,rgba(13,20,36,.72) 88%,rgba(13,20,36,.95) 100%)"
    : "linear-gradient(180deg,rgba(230,238,251,.42) 0%,rgba(230,238,251,.06) 22%,rgba(239,245,252,0) 46%,rgba(248,251,255,.35) 70%,rgba(248,251,255,.78) 88%,rgba(255,255,255,.96) 100%)";
  const page = dark
    ? "linear-gradient(180deg,#070b16 0%,#0a1020 38%,#0d1424 68%,#101827 100%)"
    : "linear-gradient(180deg,#e6eefb 0%,#eff5fc 38%,#f8fbff 68%,#ffffff 100%)";
  const glow = "radial-gradient(50% 45% at 50% 50%,rgba(249,115,22," + (dark ? ".12" : ".14") + ") 0%,rgba(249,115,22," + (dark ? ".04" : ".05") + ") 52%,rgba(249,115,22,0) 78%)";
  const dot = dark ? "rgba(255,255,255,.26)" : "#c9d6e6";
  const line1 = dark ? "#9fc2ee" : "#4a6aa8";
  const line2 = dark ? "linear-gradient(135deg,#ffffff,#7cc4ff)" : "linear-gradient(135deg,#1d4ed8,#0ea5e9)";
  const shadow = dark ? "drop-shadow(0 5px 12px rgba(56,160,255,.4))" : "drop-shadow(0 5px 12px rgba(37,99,235,.3))";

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
          <div className="twe-glow" style={{ background: glow }} />
          <div className="twe-wbody">
            <div>
              <div className="twe-l1" style={{ color: line1 }}>Car wash membership</div>
              <div className="twe-l2" style={{ backgroundImage: line2, filter: shadow }}>with NFC technology</div>
              <div className="twe-bar" />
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
          <div className="twe-silk" aria-hidden="true">
            <span className="twe-blob b1" />
            <span className="twe-blob b2" />
            <span className="twe-blob b3" />
            <span className="twe-blob b4" />
          </div>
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
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#17142b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
