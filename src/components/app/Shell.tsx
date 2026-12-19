import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, LogOut, ShieldCheck, Truck, ClipboardList, ChevronLeft, ChevronRight, ChevronDown, Settings, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { NotificationCenter } from "@/components/app/NotificationCenter";
import { CustomerDrawer } from "@/components/app/CustomerDrawer";
import { MobileTabBar } from "@/components/app/MobileTabBar";
import { RatingPrompt } from "@/components/app/RatingPrompt";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { LanguageToggle, ThemeToggle } from "@/components/site/Chrome";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useIsAdmin, useSession, useUserRoles } from "@/lib/auth";
import { useProfile } from "@/lib/data";
import { cn } from "@/lib/utils";

const glassIcon = "inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/50 bg-white/35 text-primary shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/10";
const toolbarButton = "shrink-0 rounded-xl border border-white/45 bg-white/30 text-foreground shadow-sm backdrop-blur-xl hover:bg-white/55 dark:border-white/10 dark:bg-white/[0.07] dark:hover:bg-white/10";

export function useSignOut(){const queryClient=useQueryClient();const navigate=useNavigate();return async()=>{await queryClient.cancelQueries();queryClient.clear();await supabase.auth.signOut();navigate({to:"/login",replace:true});};}
function useMediaMin(query:string){const [m,setM]=useState(()=>typeof window!=="undefined"&&window.matchMedia(query).matches);useEffect(()=>{const q=window.matchMedia(query);const on=()=>setM(q.matches);on();q.addEventListener("change",on);return()=>q.removeEventListener("change",on);},[query]);return m;}

export function AppTopbar({title,extra,customerHome=false,customerNav=false}:{title:string;extra?:ReactNode;customerHome?:boolean;customerNav?:boolean}){
  const{t,pick,dir}=useI18n();const signOut=useSignOut();const navigate=useNavigate();const{user}=useSession();const{data:roles}=useIsAdmin(user?.id);const{data:userRoles=[]}=useUserRoles(user?.id);const isAdmin=(roles??[]).includes("admin");const isEmployee=!isAdmin&&userRoles.includes("employee");const pathname=useRouterState({select:state=>state.location.pathname});const isAdminArea=pathname.startsWith("/admin");const mobileEmployee=isEmployee&&pathname==="/dashboard";const isDesktop=useMediaMin("(min-width: 640px)");
  return <><header className={cn("app-topbar-glass sticky top-0 z-40 w-full border-b border-white/30 bg-background/85 px-2 pt-2.5 text-foreground shadow-lg backdrop-blur-2xl sm:px-4 sm:pt-0",mobileEmployee&&"px-1 sm:px-4",customerHome&&"customer-home-topbar")}>
    <div className={cn("mx-auto flex min-h-16 w-full max-w-7xl items-center gap-2 rounded-b-2xl",mobileEmployee&&"min-h-16",!isAdmin&&!isEmployee&&!!user&&"hidden sm:flex")}>
      {!!roles&&!isAdmin&&!isEmployee&&!!user&&<><CustomerDrawer/><RatingPrompt/></>}
      <Link to="/" aria-label={pick("Home","الرئيسية")} className={cn("flex min-w-0 shrink-0 items-center gap-2 rounded-xl px-1 py-1",isAdminArea&&"hidden")}>
        <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-transparent">
          <img src="/icons/tapwash-logo.svg" alt="TapWash" className="h-10 w-10 object-contain" />
        </span>
        <span className="hidden max-w-32 truncate text-xs font-black sm:block">TapWash</span>
      </Link>
      {!isAdmin&&user&&<Button asChild variant="ghost" size="sm" className={cn(toolbarButton,"h-9 px-2.5 sm:px-3")}><Link to="/orders" title={pick("My orders","طلباتي")}><ClipboardList className="size-4 sm:me-1.5"/><span className="hidden sm:inline">{pick("My orders","طلباتي")}</span></Link></Button>}
      <div className="mx-1 hidden h-7 w-px bg-border/60 md:block"/>
      {isAdminArea?<><Button type="button" variant="ghost" size="icon" onClick={()=>window.history.back()} aria-label={pick("Back","رجوع")} title={pick("Back","رجوع")} className={cn(toolbarButton,"size-8")}>{dir==="rtl"?<ChevronRight className="size-4"/>:<ChevronLeft className="size-4"/>}</Button><Button type="button" variant="ghost" size="icon" onClick={()=>window.history.forward()} aria-label={pick("Forward","تقدم")} title={pick("Forward","تقدم")} className={cn(toolbarButton,"size-8")}>{dir==="rtl"?<ChevronLeft className="size-4"/>:<ChevronRight className="size-4"/>}</Button><div className="min-w-0 flex-1 px-1 text-start leading-tight"><h1 className="truncate text-sm font-extrabold text-foreground">{title}</h1><p className="truncate text-[10px] text-muted-foreground">{pick("Admin panel","لوحة الإدارة")}</p></div></>:<h1 className="min-w-0 flex-1 truncate px-1 text-center text-xs font-bold text-muted-foreground sm:text-sm md:text-start">{title}</h1>}
      <div dir="ltr" className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
        {extra}
        {isAdmin&&isAdminArea&&<Button type="button" variant="ghost" size="sm" onClick={()=>navigate({to:"/admin/live-orders"})} aria-label="متابعة الأوردرات والدليفري Live" title="متابعة الأوردرات والدليفري Live" className={cn(toolbarButton,"h-9 px-2.5")}><Truck className="size-4 sm:me-1"/><span className="hidden lg:inline">Live</span></Button>}
        {isAdmin&&!isAdminArea&&<Button asChild variant="ghost" size="sm" className={cn(toolbarButton,"h-9 px-2.5")}><Link to="/admin" title={pick("Admin dashboard","لوحة المدير")}><ShieldCheck className="size-4 sm:me-1"/><span className="hidden lg:inline">{pick("Admin","المدير")}</span></Link></Button>}
        {isAdminArea?<div className="flex h-9 items-center gap-1">
          <NotificationCenter/>
          <Popover><PopoverTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={pick("Settings","الإعدادات")} title={pick("Settings","الإعدادات")} className="size-9 shrink-0 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"><Settings className="size-4"/></Button></PopoverTrigger>
            <PopoverContent align="end" className="w-52 rounded-2xl border border-white/50 bg-white/65 p-2 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-slate-900/70" style={{backdropFilter:"blur(10px)"}}>
              <div className="flex items-center justify-between rounded-xl px-2 py-1.5 text-sm font-semibold"><span>{pick("Language","اللغة")}</span><LanguageToggle/></div>
              <div className="flex items-center justify-between rounded-xl px-2 py-1.5 text-sm font-semibold"><span>{pick("Theme","الوضع")}</span><ThemeToggle/></div>
              <button type="button" onClick={signOut} className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-sm font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"><span>{t("logout")}</span><LogOut className="size-4"/></button>
            </PopoverContent></Popover>
        </div>:<>
        <div className="flex h-9 items-center gap-1">
          {isDesktop&&<NotificationCenter/>}
          <LanguageToggle/>
          <ThemeToggle/>
        </div>
        <Button variant="ghost" size="icon" onClick={signOut} aria-label={t("logout")} title={t("logout")} className={cn(toolbarButton,"size-9")}><LogOut className="size-4"/></Button></>}
      </div>
    </div>
  {!isAdmin&&!isEmployee&&!!user&&<MobileTopRow customerHome={customerHome}/>}</header>{!isAdmin&&!isEmployee&&!!user&&<MobileTabBar customerHome={customerNav}/>}</>;
}

function MobileTopRow({customerHome=false}:{customerHome?:boolean}){
  const {pick,lang,setLang}=useI18n();const {user}=useSession();const {mode,toggle}=useTheme();const isDesktop=useMediaMin("(min-width: 640px)");const queryClient=useQueryClient();const {data:profile}=useProfile(user?.id);
  const raw=(user as any)?.user_metadata?.full_name||user?.email||"T";
  const initial=String(raw).trim().slice(0,1).toUpperCase();
  const avatarUrl=(profile as any)?.avatar_url as string|undefined;
  const nextLang=lang==="ar"?"en":"ar";
  const changeLang=()=>{window.localStorage.setItem("tapwash.lang",nextLang);setLang(nextLang);if(user?.id){queryClient.setQueryData(["profile",user.id],(p:any)=>p?{...p,language:nextLang}:p);}};
  if(customerHome) return <div className="tw-mobile-top tw-customer-home-top sm:hidden">
    <div className="tw-home-top-left">
      <NotificationCenter />
      <LanguageToggle />
    </div>
    <Link to="/" aria-label="TapWash" className="tw-home-wordmark"><img src="/icons/tapwash-logo.svg" alt="TapWash" /></Link>
    <div className="tw-home-top-right" dir="ltr">
      <button type="button" onClick={toggle} aria-label={pick("Theme","الوضع")} className="tw-home-theme">{mode==="dark"?<Sun className="size-5"/>:<Moon className="size-5"/>}</button>
      <Link to="/dashboard" hash="profile" aria-label={pick("My profile","ملفي الشخصي")} className="tw-home-avatar">
        {avatarUrl?<img src={avatarUrl} alt="" />:<span>{initial}</span>}
        <ChevronDown className="size-3.5" />
      </Link>
    </div>
  </div>;
  return <div className="tw-mobile-top flex items-center justify-between gap-2 px-1 pb-1 pt-0.5 sm:hidden">
    <div className="flex items-center gap-2.5">
      {avatarUrl?<img src={avatarUrl} alt="" className="size-10 shrink-0 rounded-full object-cover shadow-[0_8px_18px_-8px_rgba(37,99,235,.8)]"/>:<div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 text-base font-bold text-white shadow-[0_8px_18px_-8px_rgba(37,99,235,.8)]">{initial}</div>}
      {!isDesktop&&<div className="tw-top-circle flex size-10 shrink-0 items-center justify-center rounded-full"><NotificationCenter/></div>}
      <button type="button" onClick={changeLang} aria-label={nextLang==="en"?"English":"العربية"} title={nextLang==="en"?"English":"العربية"} className="tw-top-circle flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-foreground">{nextLang==="en"?"EN":"ع"}</button>
    </div>
    <div dir="ltr" className="flex items-center gap-2">
      <Link to="/" aria-label={pick("Home","الرئيسية")} className="tw-top-circle flex size-10 shrink-0 items-center justify-center rounded-full">
        <img src="/icons/tapwash-logo.svg" alt="TapWash" className="size-9 object-contain" />
      </Link>
      <button type="button" onClick={toggle} aria-label={pick("Theme","الوضع")} title={pick("Theme","الوضع")} className="tw-top-circle flex size-10 shrink-0 items-center justify-center rounded-full text-primary dark:text-sky-300">{mode==="dark"?<Sun className="size-5"/>:<Moon className="size-5"/>}</button>
    </div>
  </div>;
}

export function StatCard({label,value,hint,tone="default"}:{label:string;value:ReactNode;hint?:string;tone?:"default"|"primary"|"ink"}){return <div className={cn("animate-fade-up rounded-2xl border p-6 shadow-sm backdrop-blur-xl",tone==="primary"&&"border-sky-300/45 bg-sky-200/35 dark:border-sky-400/20 dark:bg-sky-400/10",tone==="ink"&&"border-amber-300/45 bg-amber-200/35 dark:border-amber-400/20 dark:bg-amber-400/10",tone==="default"&&"border-white/50 bg-white/40 dark:border-white/10 dark:bg-white/5")}><p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</p><p className="mt-3 font-display text-3xl font-extrabold text-foreground">{value}</p>{hint&&<p className="mt-1 text-xs text-muted-foreground">{hint}</p>}</div>;}

export function AdminNav({items,mode="all"}:{items:{to:string;label:string;icon:React.ElementType}[];mode?:"all"|"desktop"|"mobile"}) {
  const pathname=useRouterState({select:s=>s.location.pathname});
  const {dir,pick}=useI18n();
  const {mode:themeMode}=useTheme();
  const dark=themeMode==="dark";
  const [open,setOpen]=useState(false);
  const [pendingPayments,setPendingPayments]=useState(0);
  const [pendingBookings,setPendingBookings]=useState(0);
  const [pendingSubscriptions,setPendingSubscriptions]=useState(0);
  const [unreadMessages,setUnreadMessages]=useState(0);
  useEffect(()=>{
    const load=async()=>{
      const [{count:paymentCount},{count:manualCount},{count:bookingCount},{count:messageCount},{count:subscriptionCount}]=await Promise.all([
        supabase.from("payments").select("id",{count:"exact",head:true}).in("status",["pending","awaiting","unpaid"]),
        supabase.from("booking_requests").select("id",{count:"exact",head:true}).eq("payment_status","awaiting_proof"),
        supabase.from("booking_requests").select("id",{count:"exact",head:true}).in("status",["pending","new","awaiting"]),
        supabase.from("customer_messages").select("id",{count:"exact",head:true}).eq("is_read",false),
        (supabase as any).from("subscription_requests").select("id",{count:"exact",head:true}).eq("status","pending")
      ]);
      setPendingPayments((paymentCount??0)+(manualCount??0));setPendingBookings(bookingCount??0);const chat=await (supabase as any).from("customer_support_messages").select("id",{count:"exact",head:true}).eq("sender_role","customer").is("read_at",null);setUnreadMessages((messageCount??0)+(chat.count??0));setPendingSubscriptions(subscriptionCount??0);
    };
    void load();
    const ch=supabase.channel(`admin-nav-badges-${mode}`)
      .on("postgres_changes",{event:"*",schema:"public",table:"payments"},()=>void load())
      .on("postgres_changes",{event:"*",schema:"public",table:"booking_requests"},()=>void load())
      .on("postgres_changes",{event:"*",schema:"public",table:"customer_messages"},()=>void load())
      .on("postgres_changes",{event:"*",schema:"public",table:"subscription_requests"},()=>void load()).subscribe();
    return()=>{void supabase.removeChannel(ch);};
  },[]);
  useEffect(()=>{
    const id="admin-menu-glass-override";
    let tag=document.getElementById(id) as HTMLStyleElement|null;
    if(!tag){tag=document.createElement("style");tag.id=id;document.head.appendChild(tag);}
    tag.textContent=[
      "html body .public-menu-glass{background:rgba(255,255,255,.50)!important;border:1px solid rgba(255,255,255,.70)!important;border-radius:30px!important;color:#0f172a!important;box-shadow:0 12px 40px rgba(0,0,0,.35)!important;backdrop-filter:blur(34px) saturate(160%)!important;-webkit-backdrop-filter:blur(34px) saturate(160%)!important;top:10px!important;bottom:10px!important;height:auto!important;inset-inline-start:10px!important}",
      "html.dark body .public-menu-glass{background:rgba(28,30,34,.52)!important;border:1px solid rgba(255,255,255,.12)!important;color:#f2f4f7!important}",
      "html body .public-menu-glass>button{display:none!important}",
      "html body .public-menu-glass nav a.bg-primary{background-color:var(--color-primary)!important;border-color:transparent!important}",
      "html body .public-menu-glass nav a:not(.bg-primary){border-radius:16px!important}",
      "html body .public-menu-glass nav a{border-bottom:1px solid rgba(15,23,42,.08)!important}",
      "html.dark body .public-menu-glass nav a{border-bottom:1px solid rgba(255,255,255,.10)!important}",
    ].join("\n");
  },[]);
  const line=dark?"1px solid rgba(255,255,255,.14)":"1px solid rgba(15,23,42,.12)";
  const renderLinks=(close?:()=>void)=><nav className="flex flex-col gap-0.5">{items.map(i=>{
    const active=pathname===i.to;
    const isPayments=i.to==="/admin/payments",isBookings=i.to==="/admin/booking-requests",isMessages=i.to==="/admin/messages",isSubscriptions=i.to==="/admin/subscriptions";
    const badgeCount=isPayments?pendingPayments:isBookings?pendingBookings:isMessages?unreadMessages:isSubscriptions?pendingSubscriptions:0;
    return <Link key={i.to} to={i.to} onClick={close} className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",active?"bg-primary text-primary-foreground shadow-sm":"text-inherit hover:bg-slate-900/5 dark:hover:bg-white/5")}>
      <i.icon className="size-5 shrink-0"/><span className="min-w-0 flex-1">{i.label}</span>
      {badgeCount>0&&<span className={cn("inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold",active?"bg-white text-blue-700":"bg-red-500 text-white")}>{badgeCount>99?"99+":badgeCount}</span>}
    </Link>;
  })}</nav>;
  const brand=<div className="mb-5 flex items-center gap-3 px-2 pb-4" style={{borderBottom:line}}><img src="/icons/tapwash-logo.svg" alt="TapWash" className="size-11 object-contain"/><span className="text-xl font-black tracking-tight">TapWash</span></div>;
  const brandMobile=<div className="mb-5 flex items-center gap-3 px-2 pb-4" style={{borderBottom:line}}><img src="/icons/tapwash-logo.svg" alt="TapWash" className="size-11 object-contain"/><span className="flex-1 text-xl font-black tracking-tight">TapWash</span><SheetClose asChild><button type="button" aria-label={pick("Back","رجوع")} style={{width:36,height:36,borderRadius:999,background:dark?"rgba(255,255,255,.14)":"rgba(15,23,42,.10)",color:"inherit",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><ArrowRight className="size-5 ltr:rotate-180"/></button></SheetClose></div>;
  return <>
    {mode!=="mobile"&&<aside className="hidden min-h-[calc(100vh-4rem)] w-[260px] shrink-0 flex-col border border-white/70 bg-white/50 px-4 py-6 text-slate-900 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-[rgba(28,30,34,0.52)] dark:text-[#f2f4f7] lg:flex">
      {brand}{renderLinks()}
    </aside>}
    {mode!=="desktop"&&<div className="lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild><Button variant="outline" size="icon" aria-label={pick("Open admin menu","فتح قائمة الإدارة")} className="border-white/30 bg-primary text-white hover:bg-primary/90"><span className="text-xl leading-none">☰</span></Button></SheetTrigger>
        <SheetContent side={dir==="rtl"?"right":"left"} className="public-menu-glass isolate flex w-[min(88vw,320px)] flex-col overflow-hidden border-0 p-5 shadow-lg">
          {brandMobile}<div className="flex-1 overflow-y-auto overscroll-contain">{renderLinks(()=>setOpen(false))}</div>
        </SheetContent>
      </Sheet>
    </div>}
  </>;
}



