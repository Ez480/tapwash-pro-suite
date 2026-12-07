import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useSettings } from "@/lib/data";
import { useQueryClient } from "@tanstack/react-query";

type HeroImage = { url: string; path: string };

export function CustomerHeroSettings() {
  const { pick } = useI18n();
  const { data } = useSettings();
  const queryClient = useQueryClient();
  const [images, setImages] = useState<HeroImage[]>([]);
  const [interval, setInterval] = useState("5");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const row = data as any;
    setImages(Array.isArray(row?.customer_hero_images) ? row.customer_hero_images : []);
    setInterval(String(row?.customer_hero_interval_seconds ?? 5));
  }, [data]);

  const persistImages = async (next: HeroImage[]) => {
    const { error } = await (supabase as any).from("site_settings").update({ customer_hero_images: next }).eq("id", 1);
    if (error) throw error;
    setImages(next);
    await queryClient.invalidateQueries({ queryKey: ["settings"] });
  };

  const uploadImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files);
    const invalid = selected.find((file) => !file.type.startsWith("image/") || file.size > 10 * 1024 * 1024);
    if (invalid) {
      toast.error(pick("Choose image files up to 10 MB each.", "اختار صور فقط، بحد أقصى 10 ميجابايت للصورة."));
      return;
    }
    setBusy(true);
    const uploaded: HeroImage[] = [];
    try {
      for (const file of selected) {
        const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const path = `catalog/customer-hero/${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from("tapwash-media").upload(path, file, {
          cacheControl: "31536000",
          contentType: file.type,
          upsert: false,
        });
        if (error) throw error;
        const { data: publicData } = supabase.storage.from("tapwash-media").getPublicUrl(path);
        uploaded.push({ path, url: publicData.publicUrl });
      }
      await persistImages([...images, ...uploaded]);
      toast.success(pick("Hero images uploaded.", "تم رفع صور واجهة العميل."));
    } catch (error) {
      if (uploaded.length) await supabase.storage.from("tapwash-media").remove(uploaded.map((image) => image.path));
      toast.error(error instanceof Error ? error.message : pick("Could not upload the images.", "تعذر رفع الصور."));
    } finally {
      setBusy(false);
    }
  };

  const removeImage = async (image: HeroImage, index: number) => {
    setBusy(true);
    try {
      const next = images.filter((_, i) => i !== index);
      await persistImages(next);
      if (image.path) await supabase.storage.from("tapwash-media").remove([image.path]);
      toast.success(pick("Image removed.", "تم حذف الصورة."));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : pick("Could not remove the image.", "تعذر حذف الصورة."));
    } finally {
      setBusy(false);
    }
  };

  const moveImage = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length || busy) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    setBusy(true);
    try {
      await persistImages(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : pick("Could not save the image order.", "تعذر حفظ ترتيب الصور."));
    } finally {
      setBusy(false);
    }
  };

  const saveInterval = async () => {
    const seconds = Math.min(30, Math.max(3, Number(interval) || 5));
    setInterval(String(seconds));
    setBusy(true);
    try {
      const { error } = await (supabase as any).from("site_settings").update({ customer_hero_interval_seconds: seconds }).eq("id", 1);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success(pick("Slideshow timing saved.", "تم حفظ مدة عرض الصور."));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : pick("Could not save the timing.", "تعذر حفظ مدة العرض."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel mt-6 space-y-5 p-6">
      <div>
        <h2 className="text-lg font-bold">{pick("Customer hero gallery", "معرض صور واجهة العميل")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{pick("Upload multiple vehicle images. Customers see them rotate automatically with a soft fade transition.", "ارفع أكثر من صورة للسيارة، وستتغير تلقائياً عند العملاء بانتقال ناعم.")}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-40 flex-1 space-y-2">
          <Label>{pick("Seconds between images", "عدد الثواني بين كل صورة")}</Label>
          <Input type="number" min={3} max={30} value={interval} onChange={(event) => setInterval(event.target.value)} />
        </div>
        <Button type="button" variant="outline" onClick={() => void saveInterval()} disabled={busy}>{pick("Save timing", "حفظ المدة")}</Button>
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          <ImagePlus className="size-4" />
          {busy ? pick("Please wait...", "انتظر...") : pick("Upload images", "رفع صور")}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(event) => { void uploadImages(event.target.files); event.currentTarget.value = ""; }} />
        </label>
      </div>
      {images.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((image, index) => (
            <article key={image.path || image.url} className="overflow-hidden rounded-2xl border border-border/70 bg-card">
              <img src={image.url} alt={pick(`Customer hero image ${index + 1}`, `صورة واجهة العميل ${index + 1}`)} className="aspect-[16/9] w-full object-cover" />
              <div className="flex items-center justify-between gap-2 p-3">
                <span className="text-xs font-semibold text-muted-foreground">{pick("Image", "صورة")} {index + 1}</span>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="outline" size="icon" className="size-8" disabled={busy || index === 0} onClick={() => void moveImage(index, -1)} aria-label={pick("Move up", "تحريك لأعلى")}><ArrowUp className="size-4" /></Button>
                  <Button type="button" variant="outline" size="icon" className="size-8" disabled={busy || index === images.length - 1} onClick={() => void moveImage(index, 1)} aria-label={pick("Move down", "تحريك لأسفل")}><ArrowDown className="size-4" /></Button>
                  <Button type="button" variant="destructive" size="icon" className="size-8" disabled={busy} onClick={() => void removeImage(image, index)} aria-label={pick("Remove image", "حذف الصورة")}><Trash2 className="size-4" /></Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {pick("No hero images uploaded yet. The customer page will use its dark branded fallback until images are added.", "لم يتم رفع صور بعد. ستظهر خلفية TapWash الاحتياطية لحين إضافة الصور.")}
        </div>
      )}
    </section>
  );
}
