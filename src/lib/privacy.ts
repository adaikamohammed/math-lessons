// خصوصية الصفحات العامة: إخفاء ألقاب التلاميذ (الاسم + الحرف الأول من اللقب)
// قوائم المؤسسة تكتب اللقب أولاً ثم الاسم: «بن علي يوسف» → «يوسف ب.»

export type PublicPrivacy = {
  maskSummons: boolean; // صفحة «أولياء أود استقبالهم»
  maskHonors: boolean; // لوحة الشرف
  updatedAt?: string;
};

/** الافتراضي: الإخفاء مفعّل (الأكثر أماناً للأطفال) */
export const DEFAULT_PRIVACY: PublicPrivacy = { maskSummons: true, maskHonors: true };

export function privacyOf(raw: Partial<PublicPrivacy> | undefined): PublicPrivacy {
  return {
    maskSummons: raw?.maskSummons !== false,
    maskHonors: raw?.maskHonors !== false,
    ...(raw?.updatedAt ? { updatedAt: raw.updatedAt } : {}),
  };
}

const COMPOUND = new Set(["عبد", "ابو", "أبو", "ام", "أم"]);

export function maskStudentName(full: string): string {
  const t = (full || "").trim().split(/\s+/).filter(Boolean);
  if (t.length <= 1) return t[0] || "";
  // الاسم في الآخر، وقد يكون مركباً: «عبد الرحمان»
  const givenLen = t.length >= 3 && COMPOUND.has(t[t.length - 2]) ? 2 : 1;
  const given = t.slice(-givenLen).join(" ");
  const surname = t.slice(0, -givenLen);
  if (!surname.length) return given;
  return `${given} ${[...surname[0]][0]}.`;
}

export function maskList<T extends { studentName: string }>(list: T[], on: boolean): T[] {
  return on ? list.map((x) => ({ ...x, studentName: maskStudentName(x.studentName) })) : list;
}
