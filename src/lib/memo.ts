// مذكرة الحصة بشكل المفتش: الحقول، ونقل النص القديم (أهداف + مراحل) إلى جدول المراحل، والمسودة الجاهزة.
import type { DailyPlan, DiaryStep, MemoPhase, MemoStage, WeeklyDiaryEntry } from "./types";

export const PHASES: MemoPhase[] = ["intro", "build", "final"];

export const PHASE_LABEL: Record<MemoPhase, string> = {
  intro: "مرحلة الانطلاق (تمهيدي)",
  build: "بناء التعلمات (وسيطي)",
  final: "إعادة الاستثمار والحوصلة (نهائي)",
};

export const PHASE_SHORT: Record<MemoPhase, string> = {
  intro: "تمهيدي",
  build: "وسيطي",
  final: "نهائي",
};

export const LEVEL_NAMES: Record<number, string> = {
  1: "السنة الأولى متوسط",
  2: "السنة الثانية متوسط",
  3: "السنة الثالثة متوسط",
  4: "السنة الرابعة متوسط",
};

export function levelName(level: number | null): string {
  return (level && LEVEL_NAMES[level]) || "";
}

/** مرحلة العنوان: "تمهيدي/انطلاق" ← intro، "نهائي/استثمار/حوصلة" ← final، "وسيطي/بناء" ← build */
export function phaseOfLabel(label: string, index = 1, count = 3): MemoPhase {
  const l = label || "";
  if (/تمهيد|انطلاق|تهيئ|استذكار|تشخيص|التحضير/.test(l)) return "intro";
  if (/نهائ|استثمار|حوصل|ختام|خاتم|إدماج|واجب/.test(l)) return "final";
  if (/وسيط|بناء|تعلم|نشاط|إنجاز|اكتشاف|تصحيح/.test(l)) return "build";
  if (index === 0) return "intro";
  if (index === count - 1 && count > 1) return "final";
  return "build";
}

const stageId = (i: number) => `s${i + 1}`;

export function emptyStages(): MemoStage[] {
  return PHASES.map((phase, i) => ({
    id: stageId(i),
    phase,
    label: PHASE_LABEL[phase],
    duration: "",
    teacher: "",
    student: "",
    evaluation: "",
  }));
}

/** جدول المراحل لخطة قديمة أو جديدة: stages إن وُجدت، وإلا تُبنى من steps (جسور، المسودات القديمة) */
export function stagesOf(plan?: Partial<DailyPlan> | null): MemoStage[] {
  if (plan?.stages && plan.stages.length) return plan.stages;
  const steps = plan?.steps || [];
  if (!steps.length) return emptyStages();
  return steps.map((s, i) => ({
    id: s.id || stageId(i),
    phase: phaseOfLabel(s.label, i, steps.length),
    label: s.label,
    duration: "",
    teacher: s.content,
    student: "",
    evaluation: "",
  }));
}

/** الشكل القديم (عنوان + نص) مشتقاً من جدول المراحل، حتى يبقى كل ما يقرأ steps سليماً */
export function stagesToSteps(stages: MemoStage[]): DiaryStep[] {
  return stages
    .map((s) => ({
      id: s.id,
      label: s.label || PHASE_LABEL[s.phase],
      content: [s.teacher, s.student && `التلاميذ: ${s.student}`, s.evaluation && `التقويم: ${s.evaluation}`]
        .filter(Boolean)
        .join("\n"),
    }))
    .filter((s) => s.content);
}

/** المذكرة كاملة الحقول (للتحرير والطباعة) مع الحفاظ على كل ما كُتب سابقاً */
export function toMemo(plan?: DailyPlan | null): DailyPlan & { stages: MemoStage[] } {
  return {
    objectives: plan?.objectives || "",
    steps: plan?.steps || [],
    assessment: plan?.assessment || "",
    finalCompetence: plan?.finalCompetence || "",
    components: plan?.components || "",
    materials: plan?.materials || "",
    situation: plan?.situation || "",
    duration: plan?.duration || "",
    reflection: plan?.reflection || "",
    stages: stagesOf(plan),
    source: plan?.source,
    updatedAt: plan?.updatedAt,
  };
}

/** قبل الحفظ: steps تُشتق من stages */
export function finalizeMemo(plan: DailyPlan): DailyPlan {
  const stages = plan.stages && plan.stages.length ? plan.stages : undefined;
  return { ...plan, steps: stages ? stagesToSteps(stages) : plan.steps };
}

export function memoHasContent(plan?: DailyPlan | null): boolean {
  if (!plan) return false;
  return Boolean(
    plan.objectives ||
      plan.steps?.length ||
      plan.finalCompetence ||
      plan.stages?.some((s) => s.teacher || s.student || s.evaluation)
  );
}

// ───────── المسودة الجاهزة (بلا ذكاء اصطناعي) ─────────

const FINAL_COMPETENCE: { test: RegExp; text: string }[] = [
  {
    test: /هندس|أشكال|مجسم|تناظر|زوايا|مثلث|دائرة|متوازي/,
    text: "يحل مشكلات متعلقة بالأشكال المستوية والمجسمات، موظفاً خواصها والإنشاءات الهندسية، ويستعمل المصطلحات والترميز المناسبين.",
  },
  {
    test: /تنظيم|معطيات|دوال|تناسب|إحصاء|نسب/,
    text: "يحل مشكلات متعلقة بتنظيم معطيات وتمثيلها وقراءتها، وبالتناسبية، في وضعيات من الحياة اليومية.",
  },
  {
    test: /.*/,
    text: "يحل مشكلات متعلقة بالأعداد والحساب، موظفاً العمليات وخواصها في وضعيات من الحياة اليومية.",
  },
];

export function suggestFinalCompetence(field?: string, section?: string): string {
  const s = `${field || ""} ${section || ""}`;
  return FINAL_COMPETENCE.find((f) => f.test.test(s))!.text;
}

const DEFAULT_COMPONENTS =
  "• يوظف مكتسباته القبلية في وضعيات جديدة.\n• يتحكم في الموارد المستهدفة ويستعملها بشكل سليم.\n• يتواصل بلغة رياضية سليمة ويبرر نتائجه.";

const stage = (i: number, phase: MemoPhase, duration: string, teacher: string, student: string, evaluation: string, label = PHASE_LABEL[phase]): MemoStage => ({
  id: stageId(i),
  phase,
  label,
  duration,
  teacher,
  student,
  evaluation,
});

type TemplateInput = Pick<WeeklyDiaryEntry, "lessonTitle" | "section" | "sessionType" | "className" | "field">;

/** مسودة منظمة حسب نوع الحصة، يعدّلها الأستاذ؛ تُستعمل حين لا يتوفر الذكاء الاصطناعي */
export function memoTemplate(e: TemplateInput, now = new Date().toISOString()): DailyPlan {
  const t = e.lessonTitle.trim().replace(/^(?:كتابة\s+)?(?:ال)?مورد\s*(?:رقم\s*)?\d+\s*[:\-–.]\s*/, "") || e.lessonTitle.trim();
  const type = e.sessionType || "";
  const geometry = /هندس/.test(`${e.field || ""} ${e.section || ""}`);
  const base = {
    finalCompetence: suggestFinalCompetence(e.field, e.section),
    components: DEFAULT_COMPONENTS,
    materials: geometry ? "الكتاب المدرسي، السبورة، الأدوات الهندسية، ورقة نشاط." : "الكتاب المدرسي، السبورة، ورقة نشاط.",
    duration: "1 سا",
    reflection: "",
    source: "template" as const,
    updatedAt: now,
  };
  let plan: DailyPlan;
  if (/فرض|اختبار/.test(type) && !/تصحيح/.test(type)) {
    plan = {
      ...base,
      objectives: `قياس مدى تحكم تلاميذ ${e.className} في موارد ${e.section || "المقطع"}.`,
      situation: "",
      materials: "أوراق الموضوع، أوراق الإجابة.",
      stages: [
        stage(0, "intro", "5 د", "تنظيم القسم، توزيع الأوراق وشرح التعليمات ومدة الإنجاز.", "يستمع ويقرأ الموضوع.", "التأكد من فهم التعليمات."),
        stage(1, "build", "50 د", `مراقبة إنجاز: ${t}، دون تدخل في الحل.`, "ينجز فردياً.", "—"),
        stage(2, "final", "5 د", "جمع الأوراق والتأكد من الأسماء.", "يراجع ورقته ويسلمها.", "—"),
      ],
      assessment: "تصحيح وفق سلم التنقيط وتحليل الأخطاء الشائعة.",
      steps: [],
    };
  } else if (/تصحيح|معالجة/.test(type) || /تصحيح|مراجعة|معالجة/.test(t)) {
    plan = {
      ...base,
      objectives: "تصحيح الأخطاء: يصحح التلميذ أخطاءه ويتجاوز النقائص الملاحظة.",
      situation: "",
      stages: [
        stage(0, "intro", "10 د", "عرض الأخطاء الأكثر تكراراً وتصنيفها.", "يتعرف على أخطائه ويناقش أسبابها.", "أسئلة شفهية."),
        stage(1, "build", "35 د", `${t}: حل نموذجي تشاركي على السبورة.`, "يشارك في الحل ويصحح ورقته.", "متابعة التصحيح الفردي."),
        stage(2, "final", "15 د", "تمرين قصير مشابه.", "ينجز التمرين فردياً.", "التأكد من تجاوز الخطأ."),
      ],
      assessment: "تمرين قصير مشابه للتأكد من تجاوز الخطأ.",
      steps: [],
    };
  } else {
    plan = {
      ...base,
      objectives: `أن يتمكن التلميذ من: ${t}${e.section ? ` (${e.section})` : ""}.`,
      situation: "",
      stages: [
        stage(0, "intro", "10 د", "استذكار المكتسبات القبلية اللازمة بأسئلة قصيرة أو تمرين سريع.", "يجيب ويستحضر مكتسباته.", "تشخيصي: أسئلة شفهية."),
        stage(1, "build", "35 د", `اقتراح نشاط حول: ${t}، توجيه العمل الفردي ثم إدارة المناقشة الجماعية، ثم صياغة الحوصلة.`, "ينجز النشاط فردياً، يناقش ويبرر، ويدوّن الحوصلة في الكراس.", "تكويني: مراقبة الإنجاز وتصحيح الأخطاء."),
        stage(2, "final", "15 د", "اقتراح تمرين تطبيقي وتحديد الواجب المنزلي.", "ينجز التمرين التطبيقي.", "تحصيلي: تصحيح التمرين."),
      ],
      assessment: "مراقبة الإنجاز الفردي وتصحيح التمرين التطبيقي.",
      steps: [],
    };
  }
  return finalizeMemo(plan);
}

// ───────── تنظيف ما يرسله المتصفح ─────────

type Loose = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function sanitizeStages(raw: unknown): MemoStage[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = raw
    .filter((s): s is Loose => typeof s === "object" && s !== null)
    .slice(0, 12)
    .map((s, i) => {
      const phase = (PHASES as string[]).includes(str(s.phase)) ? (str(s.phase) as MemoPhase) : phaseOfLabel(str(s.label), i, raw.length);
      return {
        id: str(s.id).slice(0, 40) || stageId(i),
        phase,
        label: str(s.label).slice(0, 120) || PHASE_LABEL[phase],
        duration: str(s.duration).slice(0, 30),
        teacher: str(s.teacher).slice(0, 4000),
        student: str(s.student).slice(0, 4000),
        evaluation: str(s.evaluation).slice(0, 2000),
      };
    });
  return out.length ? out : undefined;
}
