import type { Lesson } from "./types";

/** نسخة الدرس المعروضة للعموم: بدون معرّفات أجهزة الزوار */
export function toPublicLesson(lesson: Lesson): Lesson {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { viewedDevices, ...rest } = lesson;
  return rest as Lesson;
}
