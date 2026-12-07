// Derives the customer page hero from the car data the site actually stores.
// Stored fields (public.cars): brand, model, color (free text), plate_number.
// There is no body-type column anywhere, so body type is inferred from the model text.

export type Paint = { key: string; hex: string; lift: number; sat: number; label: string };

const PAINTS: Record<string, Paint> = {
  black: { key: "black", hex: "#1a1c21", lift: 0.72, sat: 0.5, label: "أسود" },
  white: { key: "white", hex: "#f4f6f8", lift: 2.35, sat: 0.6, label: "أبيض" },
  silver: { key: "silver", hex: "#cdd2da", lift: 1.9, sat: 0.6, label: "فضي" },
  grey: { key: "grey", hex: "#7d838c", lift: 1.02, sat: 0.7, label: "رمادي" },
  red: { key: "red", hex: "#b0202a", lift: 0.96, sat: 0.92, label: "أحمر" },
  maroon: { key: "maroon", hex: "#5c1a22", lift: 0.86, sat: 0.9, label: "نبيتي" },
  blue: { key: "blue", hex: "#1f4f9c", lift: 1.0, sat: 0.92, label: "أزرق" },
  navy: { key: "navy", hex: "#1b2a4a", lift: 0.9, sat: 0.86, label: "كحلي" },
  green: { key: "green", hex: "#1f5c3a", lift: 0.96, sat: 0.88, label: "أخضر" },
  beige: { key: "beige", hex: "#cbb695", lift: 1.26, sat: 0.8, label: "بيج" },
  brown: { key: "brown", hex: "#5a3a26", lift: 0.94, sat: 0.86, label: "بني" },
  gold: { key: "gold", hex: "#c3a06a", lift: 1.18, sat: 0.8, label: "ذهبي" },
  orange: { key: "orange", hex: "#c2681c", lift: 1.04, sat: 0.9, label: "برتقالي" },
  yellow: { key: "yellow", hex: "#d9b52c", lift: 1.18, sat: 0.86, label: "أصفر" },
  purple: { key: "purple", hex: "#4a2f6b", lift: 0.92, sat: 0.88, label: "بنفسجي" },
  pink: { key: "pink", hex: "#c96b8a", lift: 1.2, sat: 0.82, label: "وردي" },
  teal: { key: "teal", hex: "#1c5b60", lift: 0.98, sat: 0.86, label: "تركواز" },
};

const ALIASES: Record<string, string> = {
  أسود: "black", اسود: "black", سوداء: "black", "black": "black",
  أبيض: "white", ابيض: "white", بيضاء: "white", "white": "white",
  فضي: "silver", فضى: "silver", "silver": "silver", "فضي فاتح": "silver",
  رمادي: "grey", رمادى: "grey", "grey": "grey", "gray": "grey",
  أحمر: "red", احمر: "red", حمراء: "red", "red": "red",
  نبيتي: "maroon", "maroon": "maroon",
  أزرق: "blue", ازرق: "blue", زرقاء: "blue", "blue": "blue",
  كحلي: "navy", "navy": "navy", "كحلى": "navy",
  أخضر: "green", اخضر: "green", "green": "green",
  بيج: "beige", "beige": "beige",
  بني: "brown", "brown": "brown",
  ذهبي: "gold", "gold": "gold", "ذهبي فاتح": "gold",
  برتقالي: "orange", "orange": "orange",
  أصفر: "yellow", اصفر: "yellow", "yellow": "yellow",
  بنفسجي: "purple", "purple": "purple",
  وردي: "pink", "pink": "pink",
  تركواز: "teal", "teal": "teal",
};

const clean = (v: string) => v.replace(/[\u064B-\u0652\u0640]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Colour text as stored on the car or the order, resolved to a paint. Null when nothing usable is stored. */
export function resolvePaint(raw?: string | null): Paint | null {
  if (!raw) return null;
  const v = clean(String(raw));
  if (!v) return null;
  if (ALIASES[v]) return PAINTS[ALIASES[v]];
  if (PAINTS[v]) return PAINTS[v];
  const hex = v.match(/^#?([0-9a-f]{6})$/i);
  if (hex) {
    const h = `#${hex[1]}`;
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return { key: "custom", hex: h, lift: lum < 0.35 ? 0.9 : lum > 0.7 ? 1.4 : 1.05, sat: 0.85, label: String(raw).trim() };
  }
  for (const [word, key] of Object.entries(ALIASES)) {
    if (v.includes(word)) return PAINTS[key];
  }
  return null;
}

export type Body = "suv" | "coupe" | "sedan";

const SUV_WORDS = ["suv", "x5", "x6", "x7", "glc", "gle", "gls", "q5", "q7", "q8", "tucson", "sportage", "creta", "rav4", "prado", "patrol", "tahoe", "sequoia", "crossover", "كروس", "جيب", "santa fe", "كابتن"];
const COUPE_WORDS = ["coupe", "coupé", "كوبيه", "ferrari", "porsche", "911", "mustang", "camaro", "corvette", "gt", "sport"];

/** Body type is not stored anywhere on the site; it is read off the model text, defaulting to sedan. */
export function resolveBody(model?: string | null): Body {
  const v = clean(String(model ?? ""));
  if (!v) return "sedan";
  if (SUV_WORDS.some((w) => v.includes(w))) return "suv";
  if (COUPE_WORDS.some((w) => v.includes(w))) return "coupe";
  return "sedan";
}

export const BODY_LABEL: Record<Body, string> = { suv: "SUV", coupe: "كوبيه", sedan: "سيدان" };

// The only two car photographs in the repo: the home hero (a crossover) and the side-profile coupe.
// No car on file, or a sedan, keeps today's home hero photo.
export function heroPhoto(body: Body): string {
  return body === "coupe" ? "/hero-tapwash.jpg" : "/hero-home-option1.jpg";
}

export function paintVars(p: Paint | null): Record<string, string> {
  const paint = p ?? { hex: "#2b3a55" };
  return { "--paint": paint.hex, "--lift": String((p as Paint)?.lift ?? 1), "--sat": String((p as Paint)?.sat ?? 0.7) } as Record<string, string>;
}

// The customer hero writes the car in English only. Stored brand text is Arabic, so the
// brand is mapped to its English name and any leftover Arabic is dropped.
const BRAND_EN: Record<string, string> = {
  "مرسيدس بنز": "Mercedes", "مرسيدس": "Mercedes",
  "بي إم دبليو": "BMW", "بي ام دبليو": "BMW", "بي ام": "BMW", "bmw": "BMW",
  "أودي": "Audi", "اودي": "Audi",
  "تويوتا": "Toyota", "هيونداي": "Hyundai", "هيونداى": "Hyundai", "كيا": "Kia",
  "نيسان": "Nissan", "هوندا": "Honda", "شيفروليه": "Chevrolet", "فورد": "Ford",
  "فولكس فاجن": "Volkswagen", "فولكسفاجن": "Volkswagen", "سكودا": "Skoda", "بيجو": "Peugeot",
  "رينو": "Renault", "سيات": "Seat", "ميتسوبيشي": "Mitsubishi", "سوزوكي": "Suzuki",
  "شيري": "Chery", "إم جي": "MG", "ام جي": "MG", "جيلي": "Geely", "بي واي دي": "BYD",
  "تشانجان": "Changan", "هافال": "Haval", "أوبل": "Opel", "اوبل": "Opel", "سوبارو": "Subaru",
  "مازدا": "Mazda", "جيب": "Jeep", "لاند روفر": "Land Rover", "بورش": "Porsche",
  "جاكوار": "Jaguar", "فولفو": "Volvo", "تسلا": "Tesla", "ميني": "Mini", "فيات": "Fiat",
  "ستروين": "Citroen", "دايو": "Daewoo", "فيراري": "Ferrari", "لامبورغيني": "Lamborghini",
  "بنتلي": "Bentley", "رولز رويس": "Rolls-Royce", "إنفينيتي": "Infiniti", "الفا روميو": "Alfa Romeo",
};

export function englishCar(raw?: string | null): string | null {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  let out = text;
  for (const [ar, en] of Object.entries(BRAND_EN)) {
    out = out.split(ar).join(en);
  }
  out = out.replace(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+/g, " ");
  out = out.replace(/\s+/g, " ").trim();
  return out || null;
}
