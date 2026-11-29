import { cache } from "react";
import { preload } from "react-dom";
import type { Metadata } from "next";
import { LessonView } from "./LessonView";
import { getLessonsData } from "@/lib/storage";
import { toPublicLesson } from "@/lib/lessonPublic";
import { LEVELS, isPdfFile, type Lesson } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

// قراءة واحدة لكل طلب (تُستعمل للمحتوى وللعنوان معاً)
const getLesson = cache(async (id: string): Promise<Lesson | null> => {
  try {
    const data = await getLessonsData();
    const lesson = data.lessons.find((l) => l.id === id);
    return lesson ? toPublicLesson(lesson) : null;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const lesson = await getLesson(id);
  if (lesson) {
    const level = lesson.level === 1 || lesson.level === 2 ? LEVELS[lesson.level].label : "";
    return pageMetadata(lesson.title, `${lesson.title} — ${level} — صور الدرس والتمارين.`);
  }
  return pageMetadata("درس الرياضيات", "صور الدرس والتمارين.");
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = await getLesson(id);

  // نطلب الصورة الأولى مبكراً (قبل أن تشغّل الصفحة جافاسكربت) لتظهر أسرع
  const first = lesson?.images?.find((img) => !isPdfFile(img));
  if (first?.url) preload(first.url, { as: "image", fetchPriority: "high" });

  return <LessonView id={id} initial={{ lesson }} />;
}
