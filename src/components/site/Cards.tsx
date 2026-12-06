import { Check, Sparkles, Tag } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

type Pkg={id:string;image_url:string|null;title_en:string;title_ar:string;description_en:string|null;description_ar:string|null;features_en:string[];features_ar:string[];price:number;duration_days:number;washes_count:number};
export function PackageCard({pkg,featured=false}:{pkg:Pkg;featured?:boolean}){
 const{t,pick,fmtMoney}=useI18n();const features=pick(pkg.features_en,pkg.features_ar)??[];
 return <article className={`tw-catalog-card flex h-full flex-col ${featured?"tw-catalog-card-featured":""}`}>
  {pkg.image_url?<img src={pkg.image_url} alt={pick(pkg.title_en,pkg.title_ar)} loading="lazy" className="tw-card-image"/>:<div className={`flex h-28 items-center justify-between px-6 ${featured?"bg-white/[0.04]":"bg-secondary/70"}`}><span className="text-xs font-semibold uppercase tracking-[.22em] text-primary">TapWash</span><span className="flex size-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary"><Check className="size-5"/></span></div>}
  <div className="flex flex-1 flex-col p-6 sm:p-7">
   {featured&&<span className="tw-card-featured-label mb-4 w-fit"><Sparkles className="size-3"/>{pick("Popular choice","اختيار مميز")}</span>}
   <h3 className="text-xl font-bold sm:text-2xl">{pick(pkg.title_en,pkg.title_ar)}</h3>
   {(pkg.description_en||pkg.description_ar)&&<p className="tw-card-muted mt-2 min-h-12 text-sm leading-6 text-muted-foreground">{pick(pkg.description_en,pkg.description_ar)}</p>}
   <div className="tw-card-price mt-5"><div className="flex items-end gap-2"><span className="text-3xl font-extrabold tracking-tight">{fmtMoney(pkg.price)}</span><span className="tw-card-muted pb-1 text-xs text-muted-foreground">{t("currency_month")}</span></div><p className="tw-card-muted mt-1 text-xs text-muted-foreground">{pkg.washes_count} {pick("washes","غسلة")} · {pkg.duration_days} {pick("days","يوم")}</p></div>
   {features.length>0&&<ul className="mt-5 flex-1 space-y-3 text-sm">{features.map((f,i)=><li key={i} className="flex items-start gap-2.5"><span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary"><Check className="size-3.5"/></span><span>{f}</span></li>)}</ul>}
   <Button asChild className="mt-7 w-full" variant={featured?"secondary":"default"}><Link to="/book" search={{type:"subscription",id:pkg.id}}>{pick("Request subscription","طلب الاشتراك")}</Link></Button>
  </div>
 </article>;
}
type Offer={id:string;image_url:string|null;title_en:string;title_ar:string;description_en:string|null;description_ar:string|null;old_price:number|null;new_price:number|null;end_date:string|null};
export function OfferCard({offer}:{offer:Offer}){
 const{pick,fmtMoney,fmtDate}=useI18n();
 return <article className="tw-catalog-card flex h-full flex-col">
  {offer.image_url?<img src={offer.image_url} alt={pick(offer.title_en,offer.title_ar)} loading="lazy" className="tw-card-image"/>:<div className="flex h-28 items-center justify-between bg-secondary/70 px-6"><span className="text-xs font-semibold uppercase tracking-[.22em] text-primary">TapWash</span><span className="flex size-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary"><Tag className="size-5"/></span></div>}
  <div className="flex flex-1 flex-col p-6 sm:p-7"><h3 className="text-xl font-bold">{pick(offer.title_en,offer.title_ar)}</h3>
   {(offer.description_en||offer.description_ar)&&<p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{pick(offer.description_en,offer.description_ar)}</p>}
   {(offer.old_price!=null||offer.new_price!=null)&&<div className="tw-card-price mt-5 flex items-end gap-3">{offer.old_price!=null&&<span className="pb-1 text-sm text-muted-foreground line-through">{fmtMoney(offer.old_price)}</span>}{offer.new_price!=null&&<span className="text-2xl font-extrabold text-primary">{fmtMoney(offer.new_price)}</span>}</div>}
   {offer.end_date&&<p className="mt-4 text-xs text-muted-foreground">{pick("Offer ends","ينتهي العرض")} · {fmtDate(offer.end_date)}</p>}
   <Button asChild className="mt-6 w-full"><Link to="/book" search={{type:"offer",id:offer.id}}>{pick("View offer","عرض التفاصيل")}</Link></Button>
  </div>
 </article>;
}
