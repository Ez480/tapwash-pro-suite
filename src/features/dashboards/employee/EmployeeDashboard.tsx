import "@/employee-look.css";
import { formatNumber, formatTime, formatDateTime } from "@/lib/format";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Archive, Banknote, Camera, CheckCircle2, ClipboardList, Clock3, Droplets, LogOut, MapPin, MessageCircle, Navigation, Phone, ScanLine, UserCog, X } from "lucide-react";
import { toast } from "sonner";
import { friendlyError } from "@/lib/friendly-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useSession, useUserRoles } from "@/lib/auth";
import { useAdminTable, useMyEmployee, useProfile } from "@/lib/data";
import { uploadImage } from "@/lib/media";
import { DeliveryMap } from "@/components/app/DeliveryMap";
import { SupportChatThread } from "@/components/app/SupportChat";

declare global { interface Window { NDEFReader?: any } }

function EmployeeSupportPage({ title, closeLabel, onClose, children }: { title: string; closeLabel: string; onClose: () => void; children: ReactNode }) {
  const [view, setView] = useState<{ height: number; top: number }>({ height: window.visualViewport ? window.visualViewport.height : window.innerHeight, top: window.visualViewport ? window.visualViewport.offsetTop : 0 });
  useEffect(() => {
    const vv = window.visualViewport;
    const update = () => setView({ height: vv ? vv.height : window.innerHeight, top: vv ? vv.offsetTop : 0 });
    update();
    if (vv) { vv.addEventListener("resize", update); vv.addEventListener("scroll", update); }
    window.addEventListener("resize", update);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      if (vv) { vv.removeEventListener("resize", update); vv.removeEventListener("scroll", update); }
      window.removeEventListener("resize", update);
      document.body.style.overflow = previousOverflow;
    };
  }, []);
  return <div className="fixed inset-x-0 z-[100] flex flex-col bg-background" style={{ top: view.top, height: view.height }}>
    <div className="flex items-center justify-between gap-3 border-b px-4 py-3"><h2 className="font-bold">{title}</h2><button type="button" aria-label={closeLabel} onClick={onClose} className="flex size-9 items-center justify-center rounded-full border text-muted-foreground"><X className="size-5" /></button></div>
    <div className="flex min-h-0 flex-1 flex-col p-2 [&>section]:min-h-0 [&>section]:flex-1">{children}</div>
  </div>;
}

function parseCustomerMapPoint(task: any): { lat: number; lng: number } | null {
  const lat = Number(task?.latitude), lng = Number(task?.longitude);
  if (task?.latitude != null && task?.longitude != null && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  const url = String(task?.location_url ?? "");
  if (!url) return null;
  try {
    const decoded = decodeURIComponent(url);
    const candidates = [decoded.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/), decoded.match(/[?&](?:q|ll|query|center)=(-?\d+(?:\.\d+)?)[,%20]+(-?\d+(?:\.\d+)?)/i), decoded.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)];
    for (const match of candidates) {
      if (!match) continue;
      const a = Number(match[1]), b = Number(match[2]);
      if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180) return { lat: a, lng: b };
    }
  } catch {}
  return null;
}


export function EmployeeDashboard() {
  const { pick, fmtDate, lang, setLang } = useI18n();
  const { user } = useSession();
  const { data: roles = [] } = useUserRoles(user?.id);
  const { data: profile } = useProfile(user?.id);
  const { data: tasks = [], refetch } = useAdminTable("employee_tasks", "*", "created_at");
  const { data: employee, refetch: refetchEmployee } = useMyEmployee(user?.id);
  const [map, setMap] = useState<{ lat: number; lng: number } | null>(null);
  const [driverLocation, setDriverLocation] = useState<{ latitude: number; longitude: number; updated_at: string } | null>(null);
  const [selectedMapTaskId, setSelectedMapTaskId] = useState<string | null>(null);
  const [card, setCard] = useState<any>(null);
  const [scanning, setScanning] = useState(false);
  const [employeePage, setEmployeePage] = useState<"current" | "archive" | "profile" | "scan" | "map">("current"); const [supportOpen, setSupportOpen] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState<string | null>(null);
  const locationWatchRef = useRef<number | null>(null);
  const [shift, setShift] = useState<any>(null);
  const [shiftLoaded, setShiftLoaded] = useState(false);
  const [shiftError, setShiftError] = useState(false);
  const [shiftBusy, setShiftBusy] = useState(false);
  const [supportBusy, setSupportBusy] = useState<string | null>(null);
  const [afterPhotoTasks, setAfterPhotoTasks] = useState<string[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("dark");
    const observer = new MutationObserver(() => { if (!root.classList.contains("dark")) root.classList.add("dark"); });
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => {
      observer.disconnect();
      const stored = window.localStorage.getItem("tapwash.theme");
      root.classList.toggle("dark", stored === "dark" || (stored !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches));
    };
  }, []);

  const loadShift = async () => {
    if (!user?.id) return;
    const { data, error } = await (supabase as any).from("employee_shifts").select("*").eq("employee_id", user.id).is("ended_at", null).order("started_at", { ascending: false }).limit(1);
    if (error) { setShiftError(true); setShift(null); } else { setShiftError(false); setShift(data?.[0] ?? null); }
    setShiftLoaded(true);
  };
  useEffect(() => {
    if (!user?.id) return;
    void loadShift();
    const channel = supabase.channel(`employee-shift-${user.id}-${Date.now()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "employee_shifts", filter: `employee_id=eq.${user.id}` }, () => void loadShift())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id]);
  const startShift = async () => {
    if (!user?.id || shiftBusy) return;
    setShiftBusy(true);
    const { error } = await (supabase as any).from("employee_shifts").insert({ employee_id: user.id, started_by: user.id });
    setShiftBusy(false);
    if (error) return void toast.error(friendlyError(error.message));
    toast.success(pick("Shift started", "تم بدء الشفت"));
    await loadShift();
  };
  const endShift = async () => {
    if (!user?.id || !shift?.id || shiftBusy) return;
    setShiftBusy(true);
    const { data: openTasks } = await (supabase as any).from("employee_tasks").select("id,serial_number,title,status,scheduled_at").eq("employee_id", user.id).in("status", ["pending", "accepted", "in_progress"]);
    const blockers = (openTasks ?? []).filter((t: any) => t.status === "in_progress" || !t.scheduled_at || new Date(t.scheduled_at).getTime() < Date.now() + 8 * 3600 * 1000);
    if (blockers.length > 0) {
      setShiftBusy(false);
      const first = blockers[0];
      return void toast.error(pick("You cannot end the shift while you have an active order (" + (first.serial_number || first.title || "") + "). Finish it first.", "مش هينفع تنهي الشفت وفيه أوردر شغال (" + (first.serial_number || first.title || "") + "). خلّص الأوردر الأول."));
    }
    const { error } = await (supabase as any).from("employee_shifts").update({ ended_at: new Date().toISOString(), ended_by: user.id }).eq("id", shift.id).eq("employee_id", user.id);
    setShiftBusy(false);
    if (error) return void toast.error(friendlyError(error.message));
    toast.success(pick("Shift ended", "تم إنهاء الشفت"));
    await loadShift();
  };
  const shiftOpen = !!shift;
  const shiftGated = shiftLoaded && !shiftError && !shiftOpen;

  useEffect(() => { if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => setMap({ lat: p.coords.latitude, lng: p.coords.longitude }), () => undefined, { enableHighAccuracy: true, timeout: 8000 }); }, []);
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase.channel(`employee-self-${user.id}`).on("postgres_changes", { event: "*", schema: "public", table: "employees", filter: `user_id=eq.${user.id}` }, () => void refetchEmployee()).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id, refetchEmployee]);

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase.channel(`employee-orders-${user.id}-${Date.now()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "employee_tasks", filter: `employee_id=eq.${user.id}` }, () => void refetch())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id, refetch]);

  const mine = roles.includes("employee") ? (tasks as any[]).filter(t => t.employee_id === user?.id) : [];
  const active = mine.filter(t => ["pending", "accepted", "in_progress"].includes(t.status));
  const shiftBlockers = active.filter((t: any) => t.status === "in_progress" || !t.scheduled_at || new Date(t.scheduled_at).getTime() < Date.now() + 8 * 3600 * 1000);
  const completed = mine.filter(t => t.status === "completed");
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
  const todayOrders = mine.filter((task: any) => {
    const value = task.created_at || task.scheduled_at || task.updated_at;
    if (!value) return false;
    const date = new Date(value);
    return date >= todayStart && date <= todayEnd;
  });
  const todayCollection = todayOrders.filter((task: any) => String(task.status) === "completed").reduce((sum: number, task: any) => sum + Number(task.collection_amount ?? 0), 0);
  const money = (value: number) => `${formatNumber(value)} ${pick("EGP", "جنيه")}`;
  const activeTaskKey = active.map(t => String(t.id)).sort().join(",");
  const loadAfterPhotos = async () => {
    const ids = active.map((t: any) => String(t.id));
    if (!ids.length) { setAfterPhotoTasks([]); return; }
    const { data } = await (supabase as any).from("order_photos").select("task_id").eq("kind", "after").in("task_id", ids);
    setAfterPhotoTasks(Array.from(new Set((data ?? []).map((r: any) => String(r.task_id)))));
  };
  useEffect(() => { void loadAfterPhotos(); }, [activeTaskKey]);
  useEffect(() => {
    if (!user?.id || !navigator.geolocation) return;
    let lastSentAt = 0;
    let stopped = false;
    const sendPresence = async (position: GeolocationPosition) => {
      if (stopped || position.coords.accuracy > 100 || Date.now() - lastSentAt < 10000) return;
      lastSentAt = Date.now();
      const { error } = await (supabase as any).from("employee_presence").upsert({
        employee_id: user.id, latitude: position.coords.latitude, longitude: position.coords.longitude,
        accuracy: position.coords.accuracy ?? null, is_online: true, active_task_id: active[0]?.id ?? null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "employee_id" });
      if (error) console.warn("Employee presence update failed", error);
    };
    const watchId = navigator.geolocation.watchPosition(sendPresence, () => undefined, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    return () => {
      stopped = true;
      navigator.geolocation.clearWatch(watchId);
      void (supabase as any).from("employee_presence").update({ is_online: false, active_task_id: null, updated_at: new Date().toISOString() }).eq("employee_id", user.id);
    };
  }, [user?.id, activeTaskKey]);


  useEffect(() => {
    if (!user?.id || !activeTaskKey || !navigator.geolocation) return;
    let lastSentAt = 0;
    const sendLocation = async (position: GeolocationPosition) => {
      const now = Date.now();
      if (now - lastSentAt < 10000) return;
      lastSentAt = now;
      setMap({ lat: position.coords.latitude, lng: position.coords.longitude });
      const rows = active.map((task: any) => ({ task_id: task.id, employee_id: user.id, latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy ?? null, heading: position.coords.heading ?? null, speed: position.coords.speed ?? null, updated_at: new Date().toISOString() }));
      if (rows.length) { const { error } = await (supabase as any).from("employee_locations").upsert(rows, { onConflict: "task_id" }); if (error) console.warn("Driver location update failed", error); }
    };
    locationWatchRef.current = navigator.geolocation.watchPosition(sendLocation, () => undefined, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    return () => { if (locationWatchRef.current != null) navigator.geolocation.clearWatch(locationWatchRef.current); locationWatchRef.current = null; };
  }, [user?.id, activeTaskKey]);

  const setStatus = async (id: string, status: string) => { if (status === "completed") { const { data: afterRows } = await (supabase as any).from("order_photos").select("id").eq("task_id", id).eq("kind", "after").limit(1); if (!afterRows?.length) { toast.error(pick("Upload an after-wash photo before completing the order.", "ارفع صورة بعد الغسيل قبل إنهاء الأوردر.")); return; } } setLoading(id); const { error } = await (supabase as any).from("employee_tasks").update({ status, ...(status === "completed" ? { completed_at: new Date().toISOString() } : {}) }).eq("id", id).eq("employee_id", user?.id); setLoading(null); if (error) toast.error(friendlyError(error.message)); else { toast.success(pick("Order updated", "تم تحديث الأوردر")); refetch(); } };
  const setDelivery = async (id: string, delivery: string) => { setLoading(id); const { error } = await (supabase as any).from("employee_tasks").update({ delivery_status: delivery }).eq("id", id).eq("employee_id", user?.id); setLoading(null); if (error) toast.error(friendlyError(error.message)); else { toast.success(pick("Order updated", "تم تحديث الأوردر")); refetch(); } };
  const logout = async () => { await supabase.auth.signOut(); window.location.href = "/login"; };
  const openLocation = (t: any) => { const u = t.location_url || (t.latitude != null && t.longitude != null ? `https://www.google.com/maps/search/?api=1&query=${t.latitude},${t.longitude}` : t.location_text ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.location_text)}` : null); if (u) window.open(u, "_blank", "noopener,noreferrer"); };
  const locationLink = (t: any) => t.location_url || (t.latitude != null && t.longitude != null ? `https://www.google.com/maps/search/?api=1&query=${t.latitude},${t.longitude}` : t.location_text ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.location_text)}` : null);
  const shareLocation = async (t: any) => {
    const url = locationLink(t);
    if (!url) return void toast.error(pick("This order has no customer location.", "الأوردر ده مفيهوش موقع للعميل."));
    try {
      if (navigator.share) { await navigator.share({ title: pick("Customer location", "موقع العميل"), text: String(t.customer_name ?? ""), url }); return; }
      await navigator.clipboard.writeText(url);
      toast.success(pick("Location link copied", "تم نسخ رابط الموقع"));
    } catch (error) { if ((error as any)?.name !== "AbortError") toast.error(pick("Could not share the location.", "تعذر مشاركة الموقع.")); }
  };
  const sendOrderToSupport = async (t: any) => {
    if (!user?.id || supportBusy) return;
    setSupportBusy(String(t.id));
    const paymentText = t.payment_method === "cash" ? pick("Cash", "كاش") : t.payment_method === "smart_wallet" ? pick("Smart Wallet", "محفظة") : t.payment_method === "instapay" ? "InstaPay" : t.payment_method === "bank_transfer" ? pick("Bank transfer", "تحويل بنكي") : String(t.payment_method ?? "—");
    const lines = [
      pick("I can't use NFC for this order. Order details:", "مش قادر أستخدم NFC في الأوردر ده. تفاصيل الأوردر:"),
      `${pick("Order", "الأوردر")}: #${t.serial_number || String(t.id).slice(0, 8).toUpperCase()}${t.title ? ` · ${t.title}` : ""}`,
      `${pick("Status", "الحالة")}: ${t.status ?? "—"}`,
      `${pick("Customer", "العميل")}: ${t.customer_name ?? "—"} · ${t.customer_phone ?? "—"}`,
      `${pick("Location", "الموقع")}: ${t.location_text || locationLink(t) || "—"}`,
      `${pick("Appointment", "الموعد")}: ${t.scheduled_at ? `${fmtDate(t.scheduled_at)} · ${formatTime(t.scheduled_at)}` : "—"}`,
      `${pick("Amount", "المبلغ")}: ${Number(t.collection_amount ?? t.amount ?? 0).toFixed(2)} EGP · ${paymentText}`,
      `${pick("Package / offer", "الاشتراك / العرض")}: ${t.package_name || t.offer_name || "—"}`,
    ];
    const { error } = await (supabase as any).from("support_messages").insert({ employee_id: user.id, sender_id: user.id, sender_role: "employee", body: lines.join("\n") });
    setSupportBusy(null);
    if (error) return void toast.error(friendlyError(error.message));
    toast.success(pick("Sent to support", "تم إرسال تفاصيل الأوردر للدعم"));
    setSupportOpen(true);
  };
  const mapTask = active.find((task: any) => String(task.id) === selectedMapTaskId) || active[0] || null;
  const customerMapQuery = mapTask ? (mapTask.latitude != null && mapTask.longitude != null ? String(mapTask.latitude) + "," + String(mapTask.longitude) : String(mapTask.location_text || mapTask.location_url || "").trim()) : "";
  const customerMapPoint = mapTask ? parseCustomerMapPoint(mapTask) : null;
  const [geoPoint, setGeoPoint] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    setGeoPoint(null);
    if (employeePage !== "map" || !mapTask?.id || customerMapPoint) return;
    const q = String(mapTask.location_text || "").trim();
    if (!q) return;
    let alive = true;
    fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q)).then((res) => res.json()).then((rows) => {
      const first = rows && rows[0];
      if (alive && first && Number.isFinite(Number(first.lat)) && Number.isFinite(Number(first.lon))) setGeoPoint({ lat: Number(first.lat), lng: Number(first.lon) });
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [employeePage, mapTask?.id, customerMapPoint?.lat, customerMapPoint?.lng]);
  const destPoint = customerMapPoint || geoPoint;
  const driverPoint = driverLocation && Number.isFinite(Number(driverLocation.latitude)) && Number.isFinite(Number(driverLocation.longitude)) ? { lat: Number(driverLocation.latitude), lng: Number(driverLocation.longitude), updatedAt: driverLocation.updated_at } : null;

  useEffect(() => {
    if (employeePage !== "map" || !mapTask?.id || !user?.id) { setDriverLocation(null); return; }
    let mounted = true;
    let watchId: number | null = null;
    const savePosition = async (position: GeolocationPosition) => {
      if (!mounted) return;
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const updated_at = new Date().toISOString();
      setMap({ lat: latitude, lng: longitude });
      setDriverLocation({ latitude, longitude, updated_at });
      const { error } = await (supabase as any).from("employee_locations").upsert({
        task_id: mapTask.id, employee_id: user.id, latitude, longitude,
        accuracy: position.coords.accuracy ?? null,
        heading: position.coords.heading ?? null,
        speed: position.coords.speed ?? null, updated_at,
      }, { onConflict: "task_id" });
      if (error && mounted) {
        console.error("Could not save courier location", error);
        toast.error(pick("Your live location is visible on this phone but could not be synced: ", "موقعك ظاهر على الهاتف لكن تعذر مزامنته: ") + error.message);
      }
    };
    const loadAndTrack = async () => {
      const { data, error } = await (supabase as any).from("employee_locations").select("task_id,employee_id,latitude,longitude,updated_at").eq("task_id", mapTask.id).eq("employee_id", user.id).maybeSingle();
      if (!mounted) return;
      if (data) setDriverLocation(data);
      if (error) console.warn("Could not load saved courier location", error);
      if (!navigator.geolocation) { toast.error(pick("Location is not supported by this browser.", "هذا المتصفح لا يدعم تحديد الموقع.")); return; }
      navigator.geolocation.getCurrentPosition(
        position => { void savePosition(position); },
        error => {
          if (!mounted) return;
          const message = error.code === 1 ? pick("Allow location permission for TapWash to show your position.", "اسمح لتطبيق TapWash باستخدام الموقع حتى يظهر مكانك.") : error.code === 2 ? pick("The phone could not determine your location. Turn on GPS.", "تعذر تحديد موقع الهاتف. شغّل GPS.") : pick("Location request timed out. Try again with GPS enabled.", "انتهت مهلة تحديد الموقع. حاول مجددًا مع تشغيل GPS.");
          toast.error(message);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
      );
      watchId = navigator.geolocation.watchPosition(
        position => { void savePosition(position); },
        error => { if (mounted && error.code === 1) toast.error(pick("Location permission was denied.", "تم رفض إذن الوصول للموقع.")); },
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 }
      );
    };
    void loadAndTrack();
    const channel = supabase.channel("employee-map-location-" + user.id + "-" + String(mapTask.id)).on("postgres_changes", { event: "*", schema: "public", table: "employee_locations", filter: "task_id=eq." + mapTask.id }, (payload: any) => {
      const row = payload.new as any;
      if (row?.employee_id === user.id && Number.isFinite(Number(row.latitude)) && Number.isFinite(Number(row.longitude))) setDriverLocation(row);
    }).subscribe();
    return () => { mounted = false; if (watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId); void supabase.removeChannel(channel); };
  }, [employeePage, mapTask?.id, user?.id]);
  const openCustomerMap = (provider: "google" | "waze" | "apple" | "osm") => {
    if (!customerMapQuery) return toast.error(pick("The current order has no customer location.", "الأوردر الحالي لا يحتوي على موقع للعميل."));
    const q = encodeURIComponent(customerMapQuery);
    const urls = {
      google: "https://www.google.com/maps/search/?api=1&query=" + q,
      waze: "https://waze.com/ul?q=" + q + "&navigate=yes",
      apple: "https://maps.apple.com/?q=" + q,
      osm: "https://www.openstreetmap.org/search?query=" + q,
    };
    window.open(urls[provider], "_blank", "noopener,noreferrer");
  };

  const displayValue = (value: any) => {
    if (value == null || value === "") return "—";
    if (typeof value === "object") return String(value.title_ar || value.title_en || value.name || value.label || "—");
    return String(value);
  };
  const packageLabel = (value: any) => displayValue(value === "—" ? "" : value);
  const normalizeSubscription = (subscription: any) => {
    if (!subscription || typeof subscription !== "object") return subscription || {};
    const label = packageLabel(subscription.package_name ?? subscription.package);
    return { ...subscription, package: label, package_name: label };
  };
  const normalizeCard = (data: any, value: string) => {
    const customer = data?.customer && typeof data.customer === "object" ? data.customer : {};
    const car = data?.car && typeof data.car === "object" ? data.car : {};
    const subscription = normalizeSubscription(data?.subscription);
    const customerName = displayValue(customer.full_name);
    const customerPhone = displayValue(customer.phone);
    return { ...data, _cardValue: value, customer, car, subscription, name: customerName === "—" ? "" : customerName, full_name: customerName === "—" ? "" : customerName, phone: customerPhone === "—" ? "" : customerPhone, package: subscription.package_name || "", package_name: subscription.package_name || "", remaining_washes: subscription.remaining_washes };
  };

  const extractCardValue = (event: any) => {
    for (const record of event?.message?.records ?? []) {
      try {
        const text = new TextDecoder(record.encoding || "utf-8").decode(record.data).trim();
        try {
          const parsed = JSON.parse(text);
          const id = parsed.uid || parsed.card_serial || parsed.serial_number || parsed.url;
          if (id) return String(id).trim();
        } catch {}
        try {
          const url = new URL(text);
          const parts = url.pathname.split("/").filter(Boolean);
          const i = parts.findIndex((x: string) => x.toLowerCase() === "nfc");
          if (i >= 0 && parts[i + 1]) return decodeURIComponent(parts[i + 1]).trim();
        } catch {}
        if (text) return text.replace(/^\u0000+/, "").trim();
      } catch {}
    }
    return "";
  };

  const scanNfc = async () => {
    if (!window.NDEFReader) return toast.error(pick("Web NFC is not supported here. Use Chrome on Android with NFC enabled.", "المتصفح لا يدعم NFC. استخدم Chrome على Android مع تشغيل NFC."));
    try {
      setScanning(true);
      const reader = new window.NDEFReader();
      await reader.scan();
      toast.info(pick("Bring the customer NFC card close to the phone.", "قرّب كارت العميل من الموبايل."));
      reader.onreadingerror = () => { setScanning(false); toast.error(pick("Could not read the NFC card.", "تعذر قراءة كارت العميل.")); };
      reader.onreading = async (event: any) => {
        const value = extractCardValue(event);
        setScanning(false);
        if (!value) return toast.error(pick("The card has no readable NFC value.", "الكارت لا يحتوي على قيمة NFC قابلة للقراءة."));
        const { data, error } = await (supabase as any).rpc("public_nfc_lookup", { p_uid: value });
        if (error) return toast.error(friendlyError(error.message));
        if (!data) return toast.error(pick("NFC card not found.", "كارت NFC غير موجود."));
        setCard(normalizeCard(data, value));
        toast.success(pick("Customer card scanned", "تمت قراءة كارت العميل"));
      };
    } catch (e) {
      setScanning(false);
      toast.error(e instanceof Error && !/permission|denied|NotAllowed|aborted/i.test(`${e.name} ${e.message}`) ? e.message : pick("Allow NFC access for this site in your browser settings, make sure NFC is on, then try again.", "اسمح للموقع باستخدام NFC من إعدادات المتصفح وتأكد إن NFC مفعّل، وبعدين جرّب تاني."));
    }
  };

  const deductScannedWash = async () => {
    if (!card?._cardValue || loading === "nfc") return;
    const remaining = Number(card.subscription?.remaining_washes ?? card.remaining_washes ?? 0);
    if (remaining <= 0) return toast.error(pick("No remaining subscription washes.", "لا توجد غسلات متبقية في الاشتراك."));
    if (!window.confirm(pick("Confirm recording this wash? One wash will be deducted.", "هل تريد تأكيد تسجيل الغسلة؟ سيتم خصم غسلة واحدة."))) return;
    setLoading("nfc");
    const { error } = await (supabase as any).rpc("checkin_nfc_card", { p_card_value: card._cardValue, p_booking_id: null });
    if (error) { setLoading(null); return toast.error(friendlyError(error.message)); }
    const { data: refreshed, error: refreshError } = await (supabase as any).rpc("public_nfc_lookup", { p_uid: card._cardValue });
    if (refreshError) { setLoading(null); return toast.error(friendlyError(refreshError.message)); }
    setCard(refreshed ? normalizeCard(refreshed, card._cardValue) : null);
    setLoading(null);
    toast.success(pick("Wash recorded successfully.", "تم تسجيل الغسلة بنجاح."));
  };

  const uploadOrderPhoto = async (task: any, kind: "before" | "after", file: File) => {
    if (!user?.id) return;
    const key = `${task.id}:${kind}`;
    try {
      setPhotoBusy(key);
      const result = await uploadImage(file, `orders/${task.id}/${kind}`);
      const { error } = await (supabase as any).from("order_photos").insert({
        task_id: task.id,
        uploaded_by: user.id,
        kind,
        path: result.path,
        url: result.url,
      });
      if (error) throw error;
      if (kind === "after") void loadAfterPhotos();
      toast.success(kind === "before" ? pick("Before-wash photo uploaded", "تم رفع صورة قبل الغسيل") : pick("After-cleaning photo uploaded", "تم رفع صورة بعد التنظيف"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : pick("Photo upload failed", "فشل رفع الصورة"));
    } finally {
      setPhotoBusy(null);
    }
  };

  const renderOrder = (t: any) => {
    const paymentMethod = displayValue(t.payment_method === "cash" ? pick("Cash", "كاش") : t.payment_method === "smart_wallet" ? pick("Smart Wallet", "محفظة") : t.payment_method === "instapay" ? "InstaPay" : t.payment_method === "bank_transfer" ? pick("Bank transfer", "تحويل بنكي") : t.payment_method || pick("Not specified", "غير محدد"));
    const isOnlinePaid = ["smart_wallet", "instapay", "bank_transfer", "visa", "card"].includes(String(t.payment_method ?? ""));
    const paymentState = displayValue(isOnlinePaid ? pick("Paid online", "مدفوع أونلاين") : t.payment_status === "paid" ? pick("Paid online", "مدفوع أونلاين") : t.payment_status === "pending" ? pick("Payment pending", "الدفع معلّق") : t.payment_status || (t.payment_method === "cash" ? pick("Pay on delivery", "الدفع كاش") : "—"));
    const amount = isOnlinePaid ? 0 : Number(t.collection_amount ?? t.amount ?? 0);
    const carLine = [[t.car_brand, t.car_model].filter(Boolean).join(" "), t.car_color, t.plate_number].filter(Boolean).join(" · ");
    const noteText = String(t.notes ?? "").trim();
    const cardTitle = isOnlinePaid ? String(t.title || "").split(" · ").filter((part: string) => !part.trim().endsWith("EGP")).join(" · ") : t.title;
    const appointmentTime = t.scheduled_at ? formatTime(t.scheduled_at) : "—";
    return <article key={t.id} className="rounded-2xl border border-blue-200/70 bg-card p-4 shadow-sm dark:border-blue-900/60 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-bold">{displayValue(cardTitle || pick("Order", "أوردر"))}</h3><Badge>{displayValue(t.status)}</Badge><Badge variant="outline">#{displayValue(t.serial_number || String(t.id).slice(0, 8).toUpperCase())}</Badge></div><p className="text-sm text-muted-foreground">{displayValue(t.wash_type)}</p></div>{t.scheduled_at && <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary"><Clock3 className="size-4" />{fmtDate(t.scheduled_at)} · {appointmentTime}</span>}</div><div className="mt-4 grid gap-3 md:grid-cols-2"><div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{pick("Customer", "العميل")}</p><p className="font-bold">{displayValue(t.customer_name)}</p><div className="flex items-center justify-between gap-2"><p>{displayValue(t.customer_phone)}</p>{t.customer_phone ? <a href={"tel:" + String(t.customer_phone).replace(/[^0-9+]/g, "")} aria-label={pick("Call customer", "اتصل بالعميل")} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#c9a227] text-[#1b1605] no-underline"><Phone className="size-4" /></a> : null}</div>{carLine ? <p className="text-sm">{carLine}</p> : null}</div><div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">{pick("Appointment", "موعد الغسيل")}</p><p className="font-bold">{t.scheduled_at ? `${fmtDate(t.scheduled_at)} · ${appointmentTime}` : "—"}</p></div><div className="rounded-2xl border border-border bg-card p-4 md:col-span-2"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">{pick("Order amount", "سعر الأوردر")}</p><p className="text-xl font-bold">{amount.toFixed(2)} EGP</p></div><div className="text-end"><p className="text-xs text-muted-foreground">{pick("Payment", "الدفع")}</p><p className="font-semibold">{paymentMethod}</p><p className="text-sm text-muted-foreground">{paymentState}</p></div></div></div><div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">{pick("Subscription / offer", "الاشتراك / العرض")}</p><p className="font-bold">{displayValue(t.package_name || t.offer_name)}</p><p>{t.remaining_washes != null ? `${displayValue(t.remaining_washes)} ${pick("remaining", "متبقي")}` : "—"}</p></div><div className="rounded-xl border p-4 md:col-span-2"><p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-4" />{displayValue(t.location_text || t.location_url)}</p>{(t.location_url || t.location_text || t.latitude != null) && <div className="tw-location-actions mt-2 flex flex-wrap justify-center gap-2"><Button size="sm" variant="outline" onClick={() => openLocation(t)}><Navigation className="me-1 size-4" />{pick("Open in Maps", "فتح في الخرائط")}</Button><Button size="sm" variant="outline" onClick={() => void shareLocation(t)}><MapPin className="me-1 size-4" />{pick("Open with…", "فتح بتطبيق…")}</Button></div>}</div></div>{noteText ? <div className="mt-3 rounded-xl border p-4"><p className="text-xs text-muted-foreground">{pick("Note from admin", "ملاحظة من الإدارة")}</p><p className="whitespace-pre-wrap font-semibold">{noteText}</p></div> : null}<div className="tw-order-actions mt-4 flex flex-wrap gap-2">{t.status === "in_progress" && !afterPhotoTasks.includes(String(t.id)) && <p className="tw-photo-hint">{pick("Upload an after-wash photo first to complete the order", "ارفع صورة بعد الغسيل أولاً عشان تقدر تنهي الأوردر")}</p>}
      {t.status === "pending" && <Button className="rounded-full" disabled={loading === t.id} onClick={() => setStatus(t.id, "accepted")}>{pick("Accept order", "استلام الأوردر")}</Button>}
      {t.status === "accepted" && (t.delivery_status ?? "not_started") === "not_started" && <Button className="rounded-full" disabled={loading === t.id} onClick={() => setDelivery(t.id, "on_the_way")}>{pick("On the way", "في الطريق")}</Button>}
      {t.status === "accepted" && t.delivery_status === "on_the_way" && <Button className="rounded-full" disabled={loading === t.id} onClick={() => setDelivery(t.id, "arrived")}>{pick("Arrived", "تم الوصول")}</Button>}
      {t.status === "accepted" && t.delivery_status === "arrived" && <Button className="rounded-full" disabled={loading === t.id} onClick={() => setDelivery(t.id, "picked_up")}>{pick("Car received", "تم استلام السيارة")}</Button>}
      {t.status === "accepted" && t.delivery_status === "picked_up" && <Button className="rounded-full" disabled={loading === t.id} onClick={() => setStatus(t.id, "in_progress")}>{pick("Start", "بدء التنفيذ")}</Button>}
      {t.status === "in_progress" && <Button className="rounded-full bg-blue-600 text-white hover:bg-blue-700" disabled={loading === t.id || !afterPhotoTasks.includes(String(t.id))} onClick={() => setStatus(t.id, "completed")}><CheckCircle2 className="me-1 size-4" />{pick("Complete order", "إنهاء الأوردر")}</Button>}
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted">
        <Camera className="size-4" />{pick("Before wash", "قبل الغسيل")}
        <input type="file" accept="image/*" multiple capture="environment" className="hidden" disabled={photoBusy === `${t.id}:before`} onChange={e => { const files = Array.from(e.target.files ?? []); files.forEach(file => void uploadOrderPhoto(t, "before", file)); e.currentTarget.value = ""; }} />
      </label>
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted">
        <Camera className="size-4" />{pick("After wash", "بعد الغسيل")}
        <input type="file" accept="image/*" multiple capture="environment" className="hidden" disabled={photoBusy === `${t.id}:after`} onChange={e => { const files = Array.from(e.target.files ?? []); files.forEach(file => void uploadOrderPhoto(t, "after", file)); e.currentTarget.value = ""; }} />
      </label>
      {(t.subscription_id || t.package_name || t.total_washes) && <Button type="button" variant="outline" className="tw-order-support" disabled={supportBusy === String(t.id)} onClick={() => void sendOrderToSupport(t)}><MessageCircle className="me-1 size-4" />{pick("Can't use NFC? Contact support", "تعذر استخدام NFC؟ تواصل مع الدعم")}</Button>}
    </div></article>;
  };

  return <div className="employee-dashboard-shell min-h-screen w-full overflow-x-hidden bg-background text-foreground">
    <header className="employee-topbar-glass sticky top-0 z-20 w-full border-b border-blue-300/30 bg-gradient-to-br from-[oklch(0.67_0.17_255)] to-[oklch(0.43_0.19_260)] text-white shadow-lg dark:from-[#0c1a45] dark:to-[#0b1536]">
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-6">
        <div className="flex min-h-[68px] items-center justify-between gap-3 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl">
              <img src="/icons/tapwash-logo.svg" alt="TapWash" className="h-10 w-10 object-contain" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-black tracking-wide text-white">TapWash</p>
              <p className="hidden text-xs text-white/75 sm:block">{pick("Employee workspace", "مساحة عمل الموظف")}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="outline" size="sm" className="rounded-full border-white/25 bg-white/15 px-3 text-white hover:bg-white/25 hover:text-white" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "English" : "العربية"}</Button>
            <Button variant="ghost" size="icon" className="rounded-full bg-white/15 text-white hover:bg-white/25 hover:text-white" aria-label={pick("Log out", "تسجيل الخروج")} onClick={logout}><LogOut className="size-4" /></Button>
          </div>
        </div>
      </div>
    </header>
    <main className="mx-auto w-full max-w-7xl overflow-x-hidden px-3 pb-28 pt-4 sm:px-6 sm:pb-32 sm:pt-6">
      {employeePage === "profile" && <section className="glass-employee-card mb-4 rounded-3xl border border-white/45 bg-white/10 p-4 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-white/[0.06] sm:mb-6 sm:p-5">
        <div className="flex items-center gap-4">
          <div className="shrink-0">{profile?.avatar_url ? <img src={profile.avatar_url} alt={employee?.full_name || profile.full_name || "Employee"} className="size-16 rounded-2xl border border-white/40 object-cover shadow-md sm:size-20" /> : <div className="glass-soft flex size-16 items-center justify-center rounded-2xl border border-white/40 text-2xl font-bold shadow-md sm:size-20">{(employee?.full_name || profile?.full_name || user?.email || "E").slice(0, 1).toUpperCase()}</div>}</div>
          <div className="min-w-0 flex-1"><p className="text-xs uppercase tracking-widest text-muted-foreground">{pick("Employee account", "حساب الموظف")}</p><h1 className="truncate text-xl font-bold sm:text-2xl">{employee?.full_name || profile?.full_name || user?.email}</h1><Badge variant="secondary">{pick("Employee", "موظف")}</Badge></div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [pick("Employee ID", "رقم ID الموظف"), employee?.employee_id],
            [pick("Job title", "المسمى الوظيفي"), employee?.job_title],
            [pick("Branch", "الفرع"), employee?.branch],
            [pick("Date of birth", "تاريخ الميلاد"), employee?.birth_date ? fmtDate(employee.birth_date) : null],
            [pick("Qualification", "المؤهل"), employee?.qualification],
            [pick("National ID", "الرقم القومي"), employee?.national_id],
            [pick("Phone", "رقم الهاتف"), profile?.phone],
            [pick("Email", "البريد الإلكتروني"), profile?.email || user?.email],
          ].map(([label, value]) => <div key={String(label)} className="min-w-0 rounded-2xl border border-white/35 bg-white/15 p-3 shadow-inner backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06]"><p className="truncate text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words font-semibold">{value ? String(value) : "—"}</p></div>)}
        </div>
      </section>}
      {employeePage === "scan" && <section className="panel mb-4 p-4 sm:mb-6 sm:p-5"><div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"><div className="min-w-0"><h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl"><ScanLine className="size-5 shrink-0 text-primary" />{pick("Scan customer NFC card", "مسح كارت العميل NFC")}</h2></div><Button className="w-full shrink-0 sm:w-auto" size="lg" onClick={scanNfc} disabled={scanning}>{scanning ? pick("Bring card closer...", "قرّب الكارت...") : pick("Scan NFC", "مسح NFC")}</Button></div>{card && <div className="mt-5 space-y-4 rounded-2xl border p-4 sm:p-5"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-xs text-muted-foreground">{pick("Customer", "العميل")}</p><b>{displayValue(card.customer?.full_name || card.name || card.full_name)}</b><p className="text-xs text-muted-foreground">{displayValue(card.customer?.phone || card.phone)}</p></div><div><p className="text-xs text-muted-foreground">{pick("Vehicle", "العربية")}</p><b>{[card.car?.brand, card.car?.model, card.car?.color, card.car?.plate_number].filter(Boolean).map(displayValue).join(" · ") || "—"}</b></div><div><p className="text-xs text-muted-foreground">{pick("Package", "الباقة")}</p><b>{displayValue(card.subscription?.package_name || card.subscription?.package || card.package_name || card.package)}</b></div><div><p className="text-xs text-muted-foreground">{pick("Remaining washes", "الغسلات المتبقية")}</p><b className="text-2xl text-primary">{displayValue(card.subscription?.remaining_washes ?? card.remaining_washes)}</b></div></div><div className="flex flex-wrap items-center justify-end gap-3"><Button onClick={() => void deductScannedWash()} disabled={loading === "nfc" || Number(card.subscription?.remaining_washes ?? card.remaining_washes ?? 0) <= 0}><Droplets className="me-1 size-4" />{loading === "nfc" ? pick("Recording...", "جاري التسجيل...") : pick("Record wash — deduct 1", "تسجيل الغسلة — خصم 1")}</Button></div></div>}</section>}
      {(employeePage === "current" || employeePage === "archive") && <section className="panel p-4 sm:p-5"><div className="mb-4"><h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">{employeePage === "current" ? <ClipboardList className="size-5 text-primary" /> : <Archive className="size-5 text-primary" />}{employeePage === "current" ? pick("Current orders", "الأوردرات الحالية") : pick("Previous orders", "الأوردرات السابقة")}</h2></div><div className="space-y-4">
        {employeePage === "current" && shiftLoaded && !shiftError && <div className="tw-shift-card">
          <div><p className="text-xs text-muted-foreground">{pick("Shift", "الشفت")}</p><p className="tw-shift-status"><span className={`tw-shift-dot ${shiftOpen ? "is-on" : ""}`} />{shiftOpen ? `${pick("Shift running since", "الشفت شغال منذ")} ${formatTime(shift.started_at)}` : pick("Shift not started", "الشفت لم يبدأ")}</p></div>
          <Button type="button" className={`tw-shift-button ${shiftOpen ? "is-end" : ""}`} disabled={shiftBusy || (shiftOpen && shiftBlockers.length > 0)} onClick={() => void (shiftOpen ? endShift() : startShift())}>{shiftOpen ? pick("End shift", "إنهاء الشفت") : pick("Start shift", "بدء الشفت")}</Button>
          {shiftOpen && shiftBlockers.length > 0 && <p className="tw-shift-note w-full text-xs font-semibold text-destructive">{pick("You cannot end the shift while you have an active order. Finish it first.", "مش هينفع تنهي الشفت وفيه أوردر شغال. خلّص الأوردر الأول.")}</p>}
        </div>}
        {employeePage === "current" && <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl border border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300"><ClipboardList className="size-5" /></span><div><p className="text-xs text-muted-foreground">{pick("Today's orders", "إجمالي الأوردرات اليوم")}</p><p className="text-2xl font-extrabold tabular-nums">{todayOrders.length}</p></div></div></div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted/60 text-foreground"><Banknote className="size-5" /></span><div><p className="text-xs text-muted-foreground">{pick("Today's collection", "إجمالي التحصيل اليوم")}</p><p className="text-2xl font-extrabold tabular-nums">{money(todayCollection)}</p></div></div></div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted/60 text-foreground"><Clock3 className="size-5" /></span><div><p className="text-xs text-muted-foreground">{pick("Available orders", "الأوردرات المتاحة")}</p><p className="text-2xl font-extrabold tabular-nums">{active.length}</p></div></div></div>
        </div>}
        {employeePage === "current" ? (
          shiftGated ? <div className="tw-shift-note rounded-2xl border p-5 text-center text-sm"><p className="font-bold">{pick("Start your shift to receive orders", "ابدأ الشفت عشان تستقبل أوردرات")}</p><p className="mt-1 text-muted-foreground">{pick("Your orders appear here once your shift is running.", "أوردراتك هتظهر هنا أول ما الشفت يبدأ.")}</p></div> : active.length ? active.map(renderOrder) : <p className="py-8 text-center text-sm text-muted-foreground">{pick("No orders", "لا توجد أوردرات")}</p>
        ) : completed.length ? completed.slice().sort((a: any, b: any) => new Date(b.completed_at || b.updated_at || b.created_at).getTime() - new Date(a.completed_at || a.updated_at || a.created_at).getTime()).map((task: any) => {
          const executedAt = task.completed_at || task.updated_at || task.created_at;
          return <article key={task.id} className="rounded-2xl border bg-card p-4">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <p><span className="text-muted-foreground">{pick("Order number", "رقم الأوردر")}: </span><strong>#{displayValue(task.serial_number || String(task.id).slice(0, 8).toUpperCase())}</strong></p>
              <p><span className="text-muted-foreground">{pick("Customer", "اسم العميل")}: </span><strong>{displayValue(task.customer_name)}</strong></p>
              <p><span className="text-muted-foreground">{pick("Collection", "التحصيل")}: </span><strong>{money(Number(task.collection_amount ?? task.amount ?? 0))}</strong></p>
              <p><span className="text-muted-foreground">{pick("Execution time", "وقت التنفيذ")}: </span><strong>{executedAt ? formatDateTime(executedAt) : "—"}</strong></p>
            </div>
          </article>;
        }) : <p className="py-8 text-center text-sm text-muted-foreground">{pick("No completed orders", "لا توجد أوردرات مكتملة")}</p>}
      </div></section>}
      {supportOpen && typeof document !== "undefined" ? createPortal(<EmployeeSupportPage title={pick("TapWash support", "دعم TapWash")} closeLabel={pick("Close", "إغلاق")} onClose={() => setSupportOpen(false)}>{user?.id && <SupportChatThread employeeId={user.id} isAdmin={false} />}</EmployeeSupportPage>, document.body) : null}
      {employeePage === "map" && <section className="panel tw-dark-map space-y-3 p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl"><MapPin className="size-5 text-primary" />{pick("Customer location — current order", "موقع العميل — الأوردر الحالي")}</h2>
          {active.length > 1 && <div className="flex flex-wrap gap-2">{active.map((task: any) => <Button key={task.id} size="sm" variant={String(mapTask?.id) === String(task.id) ? "default" : "outline"} onClick={() => setSelectedMapTaskId(String(task.id))}>#{displayValue(task.serial_number || String(task.id).slice(0, 8).toUpperCase())}</Button>)}</div>}
        {mapTask ? <>
          <div className="rounded-2xl border border-border bg-card p-3"><p className="font-semibold">{displayValue(mapTask.customer_name)}</p><p className="text-sm text-muted-foreground">{displayValue(mapTask.location_text || mapTask.location_url || customerMapQuery)}</p></div>
          {destPoint || driverPoint ? <div className="overflow-hidden rounded-2xl border border-blue-200/70 dark:border-blue-900/60"><DeliveryMap destination={destPoint} driver={driverPoint} height="360px" /></div> : <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">{pick("No customer or delivery GPS location is available yet.", "لا يتوفر موقع GPS للعميل أو الدليفري حتى الآن.")}</p>}
        </> : <p className="py-8 text-center text-sm text-muted-foreground">{pick("There is no active order assigned to you.", "لا يوجد أوردر حالي مسند إليك.")}</p>}
      </section>}
      <nav aria-label={pick("Employee work navigation", "قائمة تنقل الموظف")} className="tw-employee-bar">
        {([
          ["current", pick("Current", "الحالي"), ClipboardList],
          ["archive", pick("Previous", "السابقة"), Archive],
          ["map", pick("Map", "الخريطة"), MapPin],
        ] as const).map(([key, label, Icon]) => <button key={key} type="button" className={`tw-bar-item ${employeePage === key ? "is-active" : ""}`} onClick={() => { if (key === "map") setSelectedMapTaskId(active[0] ? String(active[0].id) : null); setEmployeePage(key); }}><Icon className="size-[22px]" /><span>{label}</span></button>)}
        <div className="tw-bar-center"><button type="button" title={pick("Scan NFC", "مسح NFC")} aria-label={pick("Scan NFC", "مسح NFC")} className={`tw-bar-scan ${employeePage === "scan" ? "is-active" : ""} ${active.length > 0 && !shiftGated ? "is-pulsing" : ""}`} onClick={() => { setEmployeePage("scan"); void scanNfc(); }} disabled={scanning}><ScanLine className="size-[30px]" strokeWidth={2.2} /></button><span>NFC</span></div>
        <button type="button" className="tw-bar-item" onClick={() => setSupportOpen(true)}><MessageCircle className="size-[22px]" /><span>{pick("Support", "الدعم")}</span></button>
        <button type="button" className={`tw-bar-item ${employeePage === "profile" ? "is-active" : ""}`} onClick={() => setEmployeePage("profile")}><UserCog className="size-[22px]" /><span>{pick("My data", "بياناتي")}</span></button>
      </nav>
    </main></div>;
}
