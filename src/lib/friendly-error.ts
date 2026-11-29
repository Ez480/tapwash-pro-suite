const rules: { match: (m: string) => boolean; text: string }[] = [
  { match: (m) => m.includes("duplicate key") || m.includes("already exists") || m.includes("unique constraint"), text: "القيمة دي موجودة بالفعل. جرّب قيمة مختلفة." },
  { match: (m) => m.includes("foreign key"), text: "العملية مرفوضة لأن البيانات مرتبطة بسجلات تانية." },
  { match: (m) => m.includes("not-null") || m.includes("null value in column"), text: "فيه خانة مطلوبة ناقصة. أكمل البيانات وحاول مرة أخرى." },
  { match: (m) => m.includes("check constraint"), text: "القيمة المدخلة غير مقبولة. راجع البيانات وحاول مرة أخرى." },
  { match: (m) => m.includes("row-level security") || m.includes("permission denied") || m.includes("not authorized") || m.includes("jwt"), text: "مش مسموح بتنفيذ العملية دي. سجّل الدخول مرة أخرى أو كلّم المدير." },
  { match: (m) => m.includes("failed to fetch") || m.includes("network") || m.includes("timeout") || m.includes("timed out"), text: "مشكلة في الاتصال بالإنترنت. حاول مرة أخرى." },
  { match: (m) => m.includes("invalid input syntax"), text: "صيغة البيانات المدخلة غير صحيحة." },
];

export function friendlyError(message: unknown): string {
  const m = String(message ?? "").trim();
  if (!m) return "حصل خطأ غير متوقع. حاول مرة أخرى.";
  const lower = m.toLowerCase();
  const rule = rules.find((r) => r.match(lower));
  return rule ? rule.text : m;
}
