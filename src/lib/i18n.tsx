import { formatDate, formatNumber } from "@/lib/format";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "ar" | "en";

const dict = {
  // brand / nav
  brand: { en: "TapWash", ar: "TapWash" },
  tagline: { en: "NFC Car Care", ar: "عناية سيارات بتقنية NFC" },
  nav_home: { en: "Home", ar: "الرئيسية" },
  nav_about: { en: "About Us", ar: "من نحن" },
  nav_services: { en: "Services", ar: "الخدمات" },
  nav_offers: { en: "Offers", ar: "العروض" },
  nav_packages: { en: "Packages", ar: "الباقات" },
  nav_contact: { en: "Contact", ar: "اتصل بنا" },
  nav_login: { en: "Login", ar: "تسجيل الدخول" },
  nav_dashboard: { en: "Dashboard", ar: "لوحتي" },
  nav_admin: { en: "Admin", ar: "الإدارة" },
  logout: { en: "Sign out", ar: "تسجيل الخروج" },
  language: { en: "Language", ar: "اللغة" },
  theme: { en: "Theme", ar: "المظهر" },

  // generic
  loading: { en: "Loading…", ar: "جارٍ التحميل…" },
  save: { en: "Save", ar: "حفظ" },
  cancel: { en: "Cancel", ar: "إلغاء" },
  add: { en: "Add", ar: "إضافة" },
  edit: { en: "Edit", ar: "تعديل" },
  delete: { en: "Delete", ar: "حذف" },
  search: { en: "Search", ar: "بحث" },
  actions: { en: "Actions", ar: "إجراءات" },
  status: { en: "Status", ar: "الحالة" },
  active: { en: "Active", ar: "نشط" },
  inactive: { en: "Inactive", ar: "غير نشط" },
  suspended: { en: "Suspended", ar: "موقوف" },
  expired: { en: "Expired", ar: "منتهي" },
  cancelled: { en: "Cancelled", ar: "ملغي" },
  pending: { en: "Pending", ar: "قيد الانتظار" },
  none: { en: "None", ar: "لا يوجد" },
  empty: { en: "No records yet", ar: "لا توجد بيانات بعد" },
  saved: { en: "Saved successfully", ar: "تم الحفظ بنجاح" },
  deleted: { en: "Deleted", ar: "تم الحذف" },
  error: { en: "Something went wrong", ar: "حدث خطأ ما" },
  confirm_delete: { en: "Delete this record?", ar: "هل تريد حذف هذا السجل؟" },
  egp: { en: "EGP", ar: "ج.م" },
  currency_month: { en: "/ month", ar: "/ شهرياً" },

  // home
  home_eyebrow: { en: "A more considered car-care experience", ar: "عناية استثنائية بتفاصيل سيارتك" },
  home_title: { en: "Care that feels\ndistinctly different.", ar: "عناية تليق\nبسيارتك." },
  home_intro: {
    en: "A premium wash membership designed around your time, your car, and a consistently refined experience.",
    ar: "عضوية غسيل سيارات بمستوى راقٍ، مصممة لراحتك ووقتك، مع تجربة متقنة في كل زيارة.",
  },
  home_hero_note: { en: "A better standard of everyday car care", ar: "معيار أرقى للعناية بسيارتك كل يوم" },
  home_image_caption: { en: "THE ART OF CAR CARE", ar: "فن العناية بالسيارات" },
  home_pillar_1: { en: "Memberships tailored to your routine", ar: "عضويات تناسب احتياجك" },
  home_pillar_2: { en: "Simple NFC access at every visit", ar: "استخدام سهل بتقنية NFC" },
  home_pillar_3: { en: "Your washes, clearly accounted for", ar: "رصيد غسلاتك واضح ومتابَع" },
  hero_cta: { en: "Explore memberships", ar: "اكتشف العضويات" },
  hero_cta2: { en: "Speak to our team", ar: "تواصل مع فريقنا" },
  home_process_kicker: { en: "A seamless routine", ar: "تجربة سلسة في كل مرة" },
  how_title: { en: "Effortless from the first visit.", ar: "تجربة بسيطة من أول زيارة." },
  how_intro: {
    en: "Everything is designed to make premium car care feel straightforward.",
    ar: "كل خطوة مصممة لتكون العناية بسيارتك أسهل وأكثر راحة.",
  },
  how_1_t: { en: "Choose your membership", ar: "اختر عضويتك" },
  how_1_d: {
    en: "Find the level of care and wash frequency that suits your routine.",
    ar: "اختار مستوى الخدمة وعدد الغسلات المناسب لاستخدامك.",
  },
  how_2_t: { en: "Receive your TapWash card", ar: "استلم كارت TapWash" },
  how_2_d: {
    en: "Your NFC card is securely linked to your personal membership.",
    ar: "كارت NFC مرتبط بعضويتك الشخصية بكل سهولة.",
  },
  how_3_t: { en: "Enjoy a smoother visit", ar: "استمتع بزيارة أسهل" },
  how_3_d: {
    en: "Tap your card at each visit and keep your wash balance up to date.",
    ar: "استخدم الكارت في كل زيارة وتابع رصيد غسلاتك باستمرار.",
  },
  home_memberships_kicker: { en: "Find your fit", ar: "اختر ما يناسبك" },
  home_packages_intro: {
    en: "Thoughtfully structured memberships, with the details clear from the start.",
    ar: "عضويات بتفاصيل واضحة لتختار الأنسب لاحتياجك.",
  },
  view_packages: { en: "View all memberships", ar: "عرض كل العضويات" },
  home_offers_kicker: { en: "Selected for you", ar: "اختيارات مميزة" },
  home_offers_intro: {
    en: "Explore current offers available to TapWash members.",
    ar: "اكتشف العروض المتاحة حاليًا لعملاء TapWash.",
  },
  home_contact_title: { en: "Let’s make car care easier.", ar: "خلّي العناية بسيارتك أسهل." },
  home_contact_intro: {
    en: "Our team can help you find the membership that fits your needs.",
    ar: "فريقنا جاهز لمساعدتك في اختيار العضوية المناسبة.",
  },
  stats_title: { en: "Built for scale", ar: "مبني للتوسع" },
  stat_cards: { en: "NFC tags issued", ar: "أداة NFC مُصدَرة" },
  stat_washes: { en: "Washes delivered", ar: "غسلة تم تنفيذها" },
  stat_members: { en: "Active members", ar: "عضو نشط" },
  stat_rating: { en: "Average rating", ar: "متوسط التقييم" },
  view_all_offers: { en: "View all offers", ar: "كل العروض" },
  featured_packages: { en: "Membership packages", ar: "باقات العضوية" },
  featured_offers: { en: "Live offers", ar: "عروض حالية" },
  cta_title: { en: "Ready to stop washing your own car?", ar: "جاهز تتوقف عن غسل سيارتك بنفسك؟" },
  cta_sub: {
    en: "Join TapWash today and get your NFC tag delivered anywhere in Cairo.",
    ar: "انضم إلى TapWash اليوم واستلم أداة NFC في أي مكان بالقاهرة.",
  },
  get_started: { en: "Get started", ar: "ابدأ الآن" },

  // services
  service_1_t: { en: "Exterior hand wash", ar: "غسيل خارجي يدوي" },
  service_1_d: {
    en: "pH-neutral foam, two-bucket method, microfiber dry.",
    ar: "رغوة متوازنة، طريقة الدلوين، تجفيف بالميكروفايبر.",
  },
  service_2_t: { en: "Interior deep clean", ar: "تنظيف داخلي عميق" },
  service_2_d: {
    en: "Vacuum, steam, leather conditioning and odour removal.",
    ar: "شفط، بخار، تلميع الجلد وإزالة الروائح.",
  },
  service_3_t: { en: "Ceramic protection", ar: "حماية سيراميك" },
  service_3_d: {
    en: "Hydrophobic coating that keeps dust and water off the paint.",
    ar: "طبقة عازلة تحمي الطلاء من الأتربة والمياه.",
  },
  service_4_t: { en: "Engine bay cleaning", ar: "تنظيف غرفة المحرك" },
  service_4_d: {
    en: "Safe degreasing and dressing of the engine compartment.",
    ar: "إزالة الشحوم بأمان وتلميع غرفة المحرك.",
  },
  service_5_t: { en: "Headlight restoration", ar: "تلميع الكشافات" },
  service_5_d: {
    en: "Polish and seal yellowed headlights back to clarity.",
    ar: "تلميع وحماية الكشافات المصفرة لتعود شفافة.",
  },
  service_6_t: { en: "Mobile wash on demand", ar: "غسيل متنقل عند الطلب" },
  service_6_d: {
    en: "Our van comes to your home or office across Cairo and Giza.",
    ar: "فريقنا يأتي إلى منزلك أو عملك في القاهرة والجيزة.",
  },

  // about
  about_v1_t: { en: "Premium by default", ar: "الفخامة كمعيار" },
  about_v1_d: {
    en: "Trained detailers, safe chemicals and a checklist for every car.",
    ar: "فنيون مدربون، مواد آمنة وقائمة مراجعة لكل سيارة.",
  },
  about_v2_t: { en: "Transparent balances", ar: "رصيد واضح" },
  about_v2_d: {
    en: "You always know how many washes you have left. No arguments.",
    ar: "تعرف دائماً عدد الغسلات المتبقية بدون أي جدال.",
  },
  about_v3_t: { en: "Technology first", ar: "التقنية أولاً" },
  about_v3_d: {
    en: "NFC cards, keychains and stickers replace paper punch cards.",
    ar: "كروت وميداليات وستيكرات NFC بدلاً من الكروت الورقية.",
  },

  // contact
  contact_form_title: { en: "Send us a message", ar: "أرسل لنا رسالة" },
  full_name: { en: "Full name", ar: "الاسم الكامل" },
  phone: { en: "Phone", ar: "الهاتف" },
  email: { en: "Email", ar: "البريد الإلكتروني" },
  message: { en: "Message", ar: "الرسالة" },
  send: { en: "Send", ar: "إرسال" },
  message_sent: { en: "Thanks! We will reply shortly.", ar: "شكراً لك! سنتواصل معك قريباً." },
  whatsapp: { en: "WhatsApp", ar: "واتساب" },
  call: { en: "Call", ar: "اتصال" },
  address: { en: "Address", ar: "العنوان" },
  follow_us: { en: "Follow us", ar: "تابعنا" },

  // auth
  login_title: { en: "Welcome back", ar: "مرحباً بعودتك" },
  login_sub: { en: "Sign in to manage your membership.", ar: "سجّل الدخول لإدارة عضويتك." },
  signup_title: { en: "Create your account", ar: "أنشئ حسابك" },
  signup_sub: { en: "Start your TapWash membership.", ar: "ابدأ عضويتك في TapWash." },
  password: { en: "Password", ar: "كلمة المرور" },
  sign_in: { en: "Sign in", ar: "دخول" },
  sign_up: { en: "Sign up", ar: "إنشاء حساب" },
  no_account: { en: "Don't have an account?", ar: "ليس لديك حساب؟" },
  have_account: { en: "Already have an account?", ar: "لديك حساب بالفعل؟" },
  google_sign_in: { en: "Continue with Google", ar: "المتابعة عبر جوجل" },
  or: { en: "or", ar: "أو" },
  check_email: {
    en: "Account created. You can sign in now.",
    ar: "تم إنشاء الحساب. يمكنك الدخول الآن.",
  },

  // customer dashboard
  my_membership: { en: "My membership", ar: "عضويتي" },
  welcome_back: { en: "Welcome back", ar: "مرحباً" },
  package: { en: "Package", ar: "الباقة" },
  subscription_status: { en: "Subscription status", ar: "حالة الاشتراك" },
  start_date: { en: "Start date", ar: "تاريخ البداية" },
  end_date: { en: "End date", ar: "تاريخ النهاية" },
  remaining_washes: { en: "Remaining washes", ar: "الغسلات المتبقية" },
  used_washes: { en: "Used washes", ar: "الغسلات المستخدمة" },
  last_wash: { en: "Last wash", ar: "آخر غسلة" },
  renew: { en: "Renew subscription", ar: "تجديد الاشتراك" },
  renew_requested: {
    en: "Renewal request sent. Our team will call you.",
    ar: "تم إرسال طلب التجديد. سيتواصل معك الفريق.",
  },
  edit_profile: { en: "Edit profile", ar: "تعديل الملف" },
  change_password: { en: "Change password", ar: "تغيير كلمة المرور" },
  new_password: { en: "New password", ar: "كلمة المرور الجديدة" },
  password_changed: { en: "Password updated", ar: "تم تحديث كلمة المرور" },
  avatar_url: { en: "Profile image URL", ar: "رابط صورة الملف" },
  my_cards: { en: "My NFC tags", ar: "أدوات NFC الخاصة بي" },
  wash_history: { en: "Wash history", ar: "سجل الغسلات" },
  no_subscription: { en: "No active subscription", ar: "لا يوجد اشتراك نشط" },
  no_subscription_d: {
    en: "Pick a package and our team will activate your membership.",
    ar: "اختر باقة وسيقوم الفريق بتفعيل عضويتك.",
  },

  // admin / shared labels
  total_customers: { en: "Total customers", ar: "إجمالي العملاء" },
  active_subs: { en: "Active subscriptions", ar: "الاشتراكات النشطة" },
  washes_month: { en: "Washes this month", ar: "غسلات هذا الشهر" },
  revenue_month: { en: "Revenue this month", ar: "إيرادات هذا الشهر" },
  assigned_cards: { en: "Assigned NFC cards", ar: "كروت NFC المخصصة" },
  available_cards: { en: "Available NFC cards", ar: "كروت NFC المتاحة" },
  a_packages: { en: "Packages", ar: "الباقات" },
  total_washes: { en: "Total washes", ar: "إجمالي الغسلات" },
  recent_washes: { en: "Recent washes", ar: "أحدث الغسلات" },
  recent_payments: { en: "Recent payments", ar: "أحدث المدفوعات" },
  a_subscriptions: { en: "Recent subscriptions", ar: "أحدث الاشتراكات" },
} as const;

type TKey = keyof typeof dict;
type Ctx = {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: (key: TKey) => string;
  pick: <T>(en: T, ar: T) => T;
  fmtDate: (v: unknown) => string;
  fmtMoney: (v: unknown) => string;
};

const LangContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "tapwash.lang";

function safeDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") return null;

  const date = value instanceof Date ? new Date(value.getTime()) : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "ar") setLangState(stored);
  }, []);

  useEffect(() => {
    const dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const value = useMemo<Ctx>(() => {
    const t = (key: TKey) => dict[key][lang] ?? dict[key].en;
    return {
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      setLang,
      toggleLang: () => setLang(lang === "ar" ? "en" : "ar"),
      t,
      pick: <T,>(en: T, ar: T) => (lang === "ar" ? ar : en),
      fmtDate: (v) => {
        const date = safeDate(v);
        if (!date) return "—";
        try {
          return formatDate(date);
        } catch {
          return "—";
        }
      },
      fmtMoney: (v) => {
        if (v === null || v === undefined || v === "") return "—";
        const amount = Number(v);
        if (!Number.isFinite(amount)) return "—";
        return `${formatNumber(amount, { maximumFractionDigits: 0 })} ${t("egp")}`;
      },
    };
  }, [lang, setLang]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useI18n must be used inside LanguageProvider");
  return ctx;
}
