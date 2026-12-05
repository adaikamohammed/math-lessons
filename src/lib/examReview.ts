import type { ExamReview, ExamReviewItem } from "./types";

export const REVIEW_LIMITS = { title: 80, message: 1500, note: 200, examDate: 40, items: 40, reviews: 30 };

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** يتحقق من مدخلات الأستاذ وينظّفها؛ يعيد null إن كانت غير صالحة (العنوان مطلوب ودرس واحد على الأقل) */
export function sanitizeReview(input: unknown, existing?: ExamReview, validLessonIds?: Set<string>): ExamReview | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const title = clean(r.title, REVIEW_LIMITS.title);
  if (!title) return null;

  const seen = new Set<string>();
  const items: ExamReviewItem[] = [];
  for (const raw of Array.isArray(r.items) ? r.items : []) {
    if (!raw || typeof raw !== "object") continue;
    const lessonId = clean((raw as Record<string, unknown>).lessonId, 80);
    if (!lessonId || seen.has(lessonId)) continue;
    if (validLessonIds && !validLessonIds.has(lessonId)) continue;
    seen.add(lessonId);
    const note = clean((raw as Record<string, unknown>).note, REVIEW_LIMITS.note);
    items.push(note ? { lessonId, note } : { lessonId });
    if (items.length >= REVIEW_LIMITS.items) break;
  }
  if (items.length === 0) return null;

  const now = new Date().toISOString();
  const level = r.level === 1 || r.level === 2 ? r.level : null;
  const message = clean(r.message, REVIEW_LIMITS.message);
  const examDate = clean(r.examDate, REVIEW_LIMITS.examDate);
  return {
    id: existing?.id || `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    ...(message ? { message } : {}),
    level,
    ...(examDate ? { examDate } : {}),
    items,
    active: r.active === false ? false : true,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}
