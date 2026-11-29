// اختبار قصير لكل درس: أسئلة اختيار من متعدد يصحّحها المتصفح فوراً (للتدرّب لا للتقييم الرسمي).
import type { QuizQuestion } from "./types";

export const QUIZ_LIMITS = {
  maxQuestions: 30,
  maxQuestionLength: 500,
  minChoices: 2,
  maxChoices: 5,
  maxChoiceLength: 200,
  maxExplanationLength: 500,
  maxHintLength: 300,
} as const;

type Result = { ok: true; quiz: QuizQuestion[] } | { ok: false; error: string };

const text = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** تنظيف وفحص أسئلة الاختبار القادمة من الواجهة قبل حفظها */
export function sanitizeQuiz(input: unknown): Result {
  if (!Array.isArray(input)) return { ok: false, error: "صيغة الاختبار غير صالحة" };
  if (input.length > QUIZ_LIMITS.maxQuestions) {
    return { ok: false, error: `الحد الأقصى ${QUIZ_LIMITS.maxQuestions} سؤالاً` };
  }

  const quiz: QuizQuestion[] = [];
  for (let i = 0; i < input.length; i++) {
    const raw = input[i] as Record<string, unknown> | null;
    const n = i + 1;
    if (!raw || typeof raw !== "object") return { ok: false, error: `السؤال ${n} غير صالح` };

    const question = text(raw.question, QUIZ_LIMITS.maxQuestionLength);
    if (!question) return { ok: false, error: `اكتب نص السؤال ${n}` };

    const rawChoices = Array.isArray(raw.choices) ? raw.choices : [];
    const choices = rawChoices.map((c) => text(c, QUIZ_LIMITS.maxChoiceLength));
    if (choices.length < QUIZ_LIMITS.minChoices || choices.length > QUIZ_LIMITS.maxChoices) {
      return { ok: false, error: `السؤال ${n}: عدد الخيارات بين ${QUIZ_LIMITS.minChoices} و${QUIZ_LIMITS.maxChoices}` };
    }
    if (choices.some((c) => !c)) return { ok: false, error: `السؤال ${n}: لا يُسمح بخيار فارغ` };
    if (new Set(choices).size !== choices.length) return { ok: false, error: `السؤال ${n}: خيارات مكررة` };

    const correctIndex = Number(raw.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= choices.length) {
      return { ok: false, error: `السؤال ${n}: اختر الإجابة الصحيحة` };
    }

    const explanation = text(raw.explanation, QUIZ_LIMITS.maxExplanationLength);
    const hint = text(raw.hint, QUIZ_LIMITS.maxHintLength);
    const id = text(raw.id, 60) || `q_${Date.now()}_${i}`;
    quiz.push({
      id,
      question,
      choices,
      correctIndex,
      ...(explanation ? { explanation } : {}),
      ...(hint ? { hint } : {}),
    });
  }
  return { ok: true, quiz };
}

/** عدد الإجابات الصحيحة. answers[i] هو فهرس الخيار الذي اختاره التلميذ للسؤال i (أو undefined) */
export function scoreQuiz(quiz: QuizQuestion[], answers: (number | undefined)[]): number {
  return quiz.reduce((sum, q, i) => sum + (answers[i] === q.correctIndex ? 1 : 0), 0);
}

export type QuizStats = Record<string, { attempts: number; correct: number }>;

/** يضيف نتائج محاولة واحدة إلى العدّادات المجهولة، ويتجاهل أي سؤال غير موجود في الاختبار */
export function applyQuizResults(
  stats: QuizStats | undefined,
  quiz: QuizQuestion[],
  results: unknown
): QuizStats {
  const next: QuizStats = { ...(stats || {}) };
  if (!Array.isArray(results)) return next;
  const known = new Set(quiz.map((q) => q.id));
  const seen = new Set<string>();
  for (const r of results.slice(0, QUIZ_LIMITS.maxQuestions)) {
    const id = r && typeof r.questionId === "string" ? r.questionId : "";
    if (!known.has(id) || seen.has(id) || typeof r.correct !== "boolean") continue;
    seen.add(id);
    const prev = next[id] || { attempts: 0, correct: 0 };
    next[id] = { attempts: prev.attempts + 1, correct: prev.correct + (r.correct ? 1 : 0) };
  }
  return next;
}
