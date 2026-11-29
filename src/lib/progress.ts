// تقدّم التلميذ على جهازه فقط (بلا حساب ولا بيانات شخصية): الدروس التي فتحها.
const SEEN_KEY = "jusoor_seen_lessons_v1";
const LAST_KEY = "jusoor_last_lesson_v1";

/** آخر درس فتحه التلميذ على جهازه */
export function getLastLessonId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}

export function getSeenLessons(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(list) ? list.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function markLessonSeen(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    window.localStorage.setItem(LAST_KEY, id);
    const seen = getSeenLessons();
    if (seen.has(id)) return;
    seen.add(id);
    window.localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
  } catch {
    // التخزين غير متاح (وضع خاص)؛ نتجاهل
  }
}

/** توحيد النص العربي للبحث: يتجاهل التشكيل وأشكال الألف والهمزة والتاء المربوطة */
export function normalizeSearchText(text: string): string {
  return (text || "")
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

// أفضل نتيجة للتلميذ في الاختبار القصير لكل درس (على جهازه فقط)
const QUIZ_KEY = "jusoor_quiz_best_v1";
export type QuizBest = { score: number; total: number };

export function getAllQuizBest(): Record<string, QuizBest> {
  if (typeof window === "undefined") return {};
  try {
    const raw = JSON.parse(window.localStorage.getItem(QUIZ_KEY) || "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

export function getQuizBest(lessonId: string): QuizBest | null {
  return getAllQuizBest()[lessonId] ?? null;
}

/** يحفظ النتيجة إن كانت أفضل من السابقة، ويعيد الأفضل */
export function saveQuizBest(lessonId: string, score: number, total: number): QuizBest {
  const all = getAllQuizBest();
  const prev = all[lessonId];
  const better = !prev || prev.total !== total || score > prev.score;
  const best: QuizBest = better ? { score, total } : prev;
  if (better) {
    try {
      window.localStorage.setItem(QUIZ_KEY, JSON.stringify({ ...all, [lessonId]: best }));
    } catch {
      // التخزين غير متاح؛ نتجاهل
    }
  }
  return best;
}
