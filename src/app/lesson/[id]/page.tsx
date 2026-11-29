import type { Metadata } from "next";
import { LessonView } from "./LessonView";
import { getLessonsData } from "@/lib/storage";
import { LEVELS } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const data = await getLessonsData();
    const lesson = data.lessons.find((l) => l.id === id);
    if (lesson) {
      const level = lesson.level === 1 || lesson.level === 2 ? LEVELS[lesson.level].label : "";
      return pageMetadata(lesson.title, `${lesson.title} — ${level} — صور الدرس والتمارين.`);
    }
  } catch {
    // نعرض العنوان العام إن تعذر جلب الدرس
  }
  return pageMetadata("درس الرياضيات", "صور الدرس والتمارين.");
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LessonView id={id} />;
}
