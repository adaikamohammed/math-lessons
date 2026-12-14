// صياغة مسودة مذكرة الحصة بالذكاء الاصطناعي: التعليمات وشكل الرد وتحليله
import type { DailyPlan, MemoPhase, WeeklyDiaryEntry } from "./types";
import { finalizeMemo, PHASE_LABEL, PHASES } from "./memo";

export const DRAFT_SYSTEM = `أنت مساعد لأستاذ رياضيات في التعليم المتوسط بالجزائر (مناهج الجيل الثاني، المقاربة بالكفاءات).
تكتب مسودة "مذكرة الحصة" كما يراجعها المفتش، بالعربية الفصحى، بجمل قصيرة وعملية، بلا مقدمات ولا مجاملات.
- الكفاءة الختامية: جملة واحدة للميدان المعني.
- مركبات الكفاءة: 2 إلى 3 أسطر تبدأ بـ "•".
- مؤشرات الكفاءة / الأهداف التعلمية: 1 إلى 3 مؤشرات قابلة للملاحظة.
- الوسائل: سطر واحد.
- الوضعية الانطلاقية: وضعية قصيرة من الحياة اليومية إن ناسبت الحصة، وإلا اتركها فارغة.
- جدول سير الحصة: ثلاث مراحل عادةً (intro = تمهيدي/الانطلاق، build = وسيطي/بناء التعلمات، final = نهائي/إعادة الاستثمار والحوصلة)، أو ما يناسب نوع الحصة (فرض، تصحيح، أعمال موجهة...). لكل مرحلة: المدة بالدقائق (المجموع 60 د تقريباً)، نشاط الأستاذ، نشاط التلميذ، والتقويم (تشخيصي/تكويني/تحصيلي). أدرج مثالاً عددياً أو نشاطاً مختصراً في بناء التعلمات إن أمكن.
- التقويم الختامي: سطر أو سطران.
لا تخترع أرقام صفحات أو تمارين من كتاب محدد. لا تذكر أسماء تلاميذ.`;

export const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    finalCompetence: { type: "string" },
    components: { type: "string" },
    objectives: { type: "string" },
    materials: { type: "string" },
    situation: { type: "string" },
    stages: {
      type: "array",
      items: {
        type: "object",
        properties: {
          phase: { type: "string", enum: ["intro", "build", "final"] },
          label: { type: "string" },
          duration: { type: "string" },
          teacher: { type: "string" },
          student: { type: "string" },
          evaluation: { type: "string" },
        },
        required: ["phase", "label", "duration", "teacher", "student", "evaluation"],
        additionalProperties: false,
      },
    },
    assessment: { type: "string" },
  },
  required: ["finalCompetence", "components", "objectives", "materials", "situation", "stages", "assessment"],
  additionalProperties: false,
} as const;

export function buildDraftPrompt(e: WeeklyDiaryEntry, lessonNotes?: string): string {
  const lines = [
    `الفوج: ${e.className} (السنة ${e.className.match(/^\d/)?.[0] ?? "؟"} متوسط)`,
    `المورد / عنوان الحصة: ${e.lessonTitle}`,
    e.section ? `المقطع: ${e.section}` : "",
    e.field ? `الميدان: ${e.field}` : "",
    e.sessionType ? `نوع الحصة: ${e.sessionType}` : "",
    `المدة: ساعة واحدة (${e.periodTime})`,
    lessonNotes ? `وصف الدرس في موقع الأستاذ: ${lessonNotes}` : "",
    e.notes ? `ملاحظات الأستاذ: ${e.notes}` : "",
  ].filter(Boolean);
  return `اكتب مسودة مذكرة هذه الحصة:\n${lines.join("\n")}`;
}

type Loose = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** يقبل الشكل الجديد (stages) والقديم (steps: label/content) */
export function parseDraft(text: string): DailyPlan | null {
  let j: Loose;
  try {
    j = JSON.parse(text);
  } catch {
    return null;
  }
  if (!j || typeof j !== "object" || typeof j.objectives !== "string") return null;
  const now = new Date().toISOString();

  if (Array.isArray(j.stages)) {
    const stages = (j.stages as unknown[])
      .filter((x): x is Loose => !!x && typeof x === "object")
      .slice(0, 8)
      .map((x, i) => {
        const phase: MemoPhase = (PHASES as string[]).includes(s(x.phase)) ? (s(x.phase) as MemoPhase) : "build";
        return {
          id: `s${i + 1}`,
          phase,
          label: s(x.label) || PHASE_LABEL[phase],
          duration: s(x.duration),
          teacher: s(x.teacher),
          student: s(x.student),
          evaluation: s(x.evaluation),
        };
      })
      .filter((x) => x.teacher || x.student);
    if (stages.length === 0) return null;
    return finalizeMemo({
      objectives: s(j.objectives),
      finalCompetence: s(j.finalCompetence),
      components: s(j.components),
      materials: s(j.materials),
      situation: s(j.situation),
      duration: "1 سا",
      stages,
      steps: [],
      assessment: s(j.assessment),
      source: "ai",
      updatedAt: now,
    });
  }

  if (typeof j.assessment !== "string" || !Array.isArray(j.steps)) return null;
  const steps = (j.steps as unknown[])
    .filter((x): x is { label: string; content: string } => !!x && typeof (x as Loose).label === "string" && typeof (x as Loose).content === "string")
    .slice(0, 8)
    .map((x, i) => ({ id: String(i + 1), label: x.label.trim(), content: x.content.trim() }));
  if (steps.length === 0) return null;
  return { objectives: s(j.objectives), steps, assessment: s(j.assessment), source: "ai", updatedAt: now };
}
