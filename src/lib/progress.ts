// تقدّم التلميذ على جهازه فقط (بلا حساب ولا بيانات شخصية): الدروس التي فتحها.
const SEEN_KEY = "jusoor_seen_lessons_v1";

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
