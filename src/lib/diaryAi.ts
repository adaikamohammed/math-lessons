// صياغة مسودة الدفتر اليومي بالذكاء الاصطناعي: التعليمات وشكل الرد وتحليله
import type { DailyPlan, WeeklyDiaryEntry } from "./types";

export const DRAFT_SYSTEM = `أنت مساعد لأستاذ رياضيات في التعليم المتوسط بالجزائر (المنهاج الجزائري، المقاربة بالكفاءات).
تكتب مسودة "الدفتر اليومي" لحصة واحدة بالعربية الفصحى، بأسلوب مذكرة الأستاذ: جمل قصيرة وعملية، بلا مقدمات ولا مجاملات.
- الأهداف: مؤشرات كفاءة قابلة للملاحظة (1 إلى 3 أسطر).
- السيرورة: 3 مراحل عادةً (وضعية الانطلاق، بناء التعلمات، إعادة الاستثمار)، أو ما يناسب نوع الحصة (فرض، تصحيح، أعمال موجهة، تفويج...). في كل مرحلة ما يفعله الأستاذ والتلاميذ، مع مثال عددي أو نشاط مختصر إن أمكن.
- التقويم: كيف يتحقق الأستاذ من بلوغ الهدف (سطر أو سطران).
لا تخترع أرقام صفحات أو تمارين من كتاب محدد. لا تذكر أسماء تلاميذ.`;

export const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    objectives: { type: "string" },
    steps: {
      type: "array",
      items: {
        type: "object",
        properties: { label: { type: "string" }, content: { type: "string" } },
        required: ["label", "content"],
        additionalProperties: false,
      },
    },
    assessment: { type: "string" },
  },
  required: ["objectives", "steps", "assessment"],
  additionalProperties: false,
} as const;

export function buildDraftPrompt(e: WeeklyDiaryEntry, lessonNotes?: string): string {
  const lines = [
    `الفوج: ${e.className} (السنة ${e.className.match(/^\d/)?.[0] ?? "؟"} متوسط)`,
    `عنوان الحصة: ${e.lessonTitle}`,
    e.section ? `المقطع: ${e.section}` : "",
    e.field ? `الميدان: ${e.field}` : "",
    e.sessionType ? `نوع الحصة: ${e.sessionType}` : "",
    `المدة: ساعة واحدة (${e.periodTime})`,
    lessonNotes ? `وصف الدرس في موقع الأستاذ: ${lessonNotes}` : "",
    e.notes ? `ملاحظات الأستاذ: ${e.notes}` : "",
  ].filter(Boolean);
  return `اكتب مسودة الدفتر اليومي لهذه الحصة:\n${lines.join("\n")}`;
}

export function parseDraft(text: string): DailyPlan | null {
  try {
    const j = JSON.parse(text) as { objectives?: unknown; steps?: unknown; assessment?: unknown };
    if (typeof j.objectives !== "string" || typeof j.assessment !== "string" || !Array.isArray(j.steps)) return null;
    const steps = j.steps
      .filter((s): s is { label: string; content: string } => !!s && typeof s.label === "string" && typeof s.content === "string")
      .slice(0, 8)
      .map((s, i) => ({ id: String(i + 1), label: s.label.trim(), content: s.content.trim() }));
    if (steps.length === 0) return null;
    return { objectives: j.objectives.trim(), steps, assessment: j.assessment.trim(), source: "ai", updatedAt: new Date().toISOString() };
  } catch {
    return null;
  }
}
