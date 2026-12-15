// دفتر النصوص: يُبنى تلقائياً من الدفتر الأسبوعي، لكل فوج، مقسّماً كما في شبكة المفتش:
// الدروس، الوظائف، الاستجوابات، التطبيقات (+ الفروض والاختبارات).
import type { WeeklyDiaryEntry } from "./types";

export type TextbookKind = "lesson" | "homework" | "quiz" | "practice" | "test";

export const TEXTBOOK_KINDS: TextbookKind[] = ["lesson", "homework", "quiz", "practice", "test"];

export const KIND_LABELS: Record<TextbookKind, string> = {
  lesson: "الدروس",
  homework: "الوظائف",
  quiz: "الاستجوابات",
  practice: "التطبيقات",
  test: "الفروض والاختبارات",
};

export const KIND_SHORT: Record<TextbookKind, string> = {
  lesson: "درس",
  homework: "وظيفة",
  quiz: "استجواب",
  practice: "تطبيق",
  test: "فرض/اختبار",
};

export function sanitizeKinds(raw: unknown): TextbookKind[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = TEXTBOOK_KINDS.filter((k) => raw.includes(k));
  return out.length ? out : undefined;
}

const norm = (s: string) =>
  (s || "")
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

/** حصة ليست حصة قسم: فراغ، استقبال الأولياء، غياب... */
export function isClassSession(e: Pick<WeeklyDiaryEntry, "className" | "lessonTitle" | "sessionType">): boolean {
  if (!/^\s*\d\s*م\s*\d/.test(e.className || "")) return false; // فوج حقيقي مثل 1م2
  const t = norm(`${e.sessionType || ""} ${e.lessonTitle || ""}`);
  return !/فراغ|شاغره|استقبال|اوليا|مسافر|عطله|غياب الاستاذ|اكتب العنوان/.test(t);
}

/**
 * تصنيف آلي من العنوان ونوع الحصة. قد تكون للحصة أكثر من صفة
 * (مثل «مورد 14 + استجواب 2» = درس واستجواب).
 */
export function classifyEntry(e: Pick<WeeklyDiaryEntry, "lessonTitle" | "sessionType" | "className" | "textbookKinds">): TextbookKind[] {
  if (e.textbookKinds?.length) return e.textbookKinds;
  if (!isClassSession(e)) return [];
  const title = norm(e.lessonTitle || "");
  const type = norm(e.sessionType || "");
  const all = `${type} ${title}`;
  const kinds = new Set<TextbookKind>();

  if (/استجواب/.test(all)) kinds.add("quiz");
  if (/وظيف|واجب منزلي|فرض منزلي/.test(title)) kinds.add("homework");
  // إجراء فرض/اختبار، أو تصحيحه وتوزيع أوراقه
  if (/فرض محروس/.test(type) || /اجراء (ال)?(فرض|اختبار)|المحروس|اختبارات (ال)?فصل/.test(title)) kinds.add("test");
  if (/تصحيح|توزيع اوراق|عرض حال/.test(title) && /فرض|اختبار|امتحان/.test(title)) kinds.add("test");
  // تطبيقات: حل سلاسل وتمارين واختبارات سابقة، أعمال موجهة، إدماج، مراجعة
  if (/حل (ال)?(اختبار|فرض|فروض|امتحان)|مراجع|اعمال موجهه|تمارين|تطبيق|سلسل|تفويج|ادماج|وضعيه/.test(all)) kinds.add("practice");
  // درس: مورد معرفي، أو حصة درس لم تُعرف لها صفة أخرى
  if (/مورد|(^|\s)درس(?! ومورد)/.test(title)) kinds.add("lesson");
  if (!kinds.size) kinds.add("lesson");
  return TEXTBOOK_KINDS.filter((k) => kinds.has(k));
}

export type TextbookRow = {
  id: string;
  date: string;
  periodTime: string;
  title: string;
  section?: string;
  kinds: TextbookKind[];
  manual: boolean;
};

/** سطور دفتر النصوص لفوج بين تاريخين، مرتبة زمنياً */
export function textbookRows(entries: WeeklyDiaryEntry[], className: string, from?: string, to?: string): TextbookRow[] {
  const cls = className.replace(/\s+/g, "");
  return entries
    .filter((e) => e.className.replace(/\s+/g, "") === cls && (!from || e.date >= from) && (!to || e.date <= to))
    .map((e) => ({
      id: e.id,
      date: e.date,
      periodTime: e.periodTime,
      title: e.lessonTitle,
      section: e.section,
      kinds: classifyEntry(e),
      manual: !!e.textbookKinds?.length,
    }))
    .filter((r) => r.kinds.length > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.periodTime.localeCompare(b.periodTime));
}

/** الأقسام الرسمية: كل قسم بسطوره (حصة بصفتين تظهر في القسمين) */
export function textbookSections(rows: TextbookRow[]): { kind: TextbookKind; label: string; rows: TextbookRow[] }[] {
  return TEXTBOOK_KINDS.map((k) => ({ kind: k, label: KIND_LABELS[k], rows: rows.filter((r) => r.kinds.includes(k)) }));
}
