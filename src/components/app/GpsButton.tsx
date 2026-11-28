import { useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { mapsLinkFor } from "@/lib/gps";
import { useI18n } from "@/lib/i18n";

export function GpsButton({ onLocation }: { onLocation: (url: string) => void }) {
  const { pick } = useI18n();
  const [busy, setBusy] = useState(false);
  const locate = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error(pick("Location is not supported on this device.", "الجهاز ده مش بيدعم تحديد اللوكيشن."));
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        onLocation(mapsLinkFor(pos.coords.latitude, pos.coords.longitude));
        toast.success(pick("Location saved.", "تم تحديد اللوكيشن."));
      },
      () => {
        setBusy(false);
        toast.error(pick("Allow location access in your browser, then try again.", "اسمح للمتصفح باستخدام اللوكيشن وجرب تاني."));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };
  return <Button type="button" variant="outline" onClick={locate} disabled={busy} className="shrink-0">
    {busy ? <Loader2 className="me-1.5 size-4 animate-spin" /> : <LocateFixed className="me-1.5 size-4" />}
    {pick("Use my location", "حدد لوكيشني")}
  </Button>;
}
