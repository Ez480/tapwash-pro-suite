import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useSettings } from "@/lib/data";
import heroCar from "@/assets/hero-car.jpg";

type HeroImage = { url: string; path?: string };

export function CustomerHero({ name, carId, customerId }: { name?: string | null; carId?: string | null; customerId?: string | null }) {
  const { pick, dir } = useI18n();
  const { data: settings } = useSettings();
  const [activeIndex, setActiveIndex] = useState(0);
  const images = useMemo(() => {
    const raw = (settings as any)?.customer_hero_images;
    return (Array.isArray(raw) ? raw : []).filter((item: any) => typeof item?.url === "string" && item.url.trim()) as HeroImage[];
  }, [settings]);
  const intervalSeconds = Math.min(30, Math.max(3, Number((settings as any)?.customer_hero_interval_seconds) || 5));
  const { data: car } = useQuery({
    queryKey: ["customer-hero-car", customerId, carId],
    enabled: Boolean(customerId),
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("cars")
        .select("id,brand,model,created_at")
        .eq("customer_id", customerId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const customerCars = (data ?? []) as { id: string; brand?: string | null; model?: string | null }[];
      return customerCars.find((item) => item.id === carId) ?? customerCars[0] ?? null;
    },
    staleTime: 60 * 1000,
  });
  const carName = [car?.brand, car?.model].filter(Boolean).join(" ") || pick("Your vehicle", "سيارتك");

    useEffect(() => {
    setActiveIndex(0);
  }, [images.length]);

  useEffect(() => {
    if (images.length < 2) return;
    const timer = window.setInterval(() => setActiveIndex((index) => (index + 1) % images.length), intervalSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [images.length, intervalSeconds]);

  const move = (direction: -1 | 1) => {
    if (images.length < 2) return;
    setActiveIndex((index) => (index + direction + images.length) % images.length);
  };

  return (
    <section className="customer-cinematic-hero" dir={dir}>
      <div className="customer-hero-media" aria-label={pick("Featured vehicle gallery", "معرض صور السيارة")}>
        {images.length ? images.map((image, index) => (
          <img
            key={image.path || image.url}
            src={image.url}
            alt={carName}
            className={index === activeIndex ? "customer-hero-image is-active" : "customer-hero-image"}
            fetchPriority={index === 0 ? "high" : "auto"}
            loading={index === 0 ? "eager" : "lazy"}
          />
        )) : (
          <div className="customer-hero-fallback">
            <div className="customer-hero-fallback-mark">TapWash</div>
          </div>
        )}
        <div className="customer-hero-shade" />
        <div className="customer-hero-welcome">
          <p>{pick("WELCOME BACK", "أهلاً بعودتك")}</p>
          <h1>{name?.trim() || pick("Premium Member", "عضو مميز")}</h1>
        </div>
        <div className="customer-hero-vehicle" dir="auto">
          <span>{carName}</span>
        </div>
        {images.length > 1 && (
          <div className="customer-hero-controls" dir="ltr">
            <button type="button" onClick={() => move(-1)} aria-label={pick("Previous image", "الصورة السابقة")}><ChevronLeft /></button>
            <div className="customer-hero-dots">
              {images.map((image, index) => <button key={image.path || image.url} type="button" aria-label={pick(`Show image ${index + 1}`, `عرض الصورة ${index + 1}`)} aria-current={index === activeIndex} onClick={() => setActiveIndex(index)} />)}
            </div>
            <button type="button" onClick={() => move(1)} aria-label={pick("Next image", "الصورة التالية")}><ChevronRight /></button>
          </div>
        )}
      </div>
    </section>
  );
}
