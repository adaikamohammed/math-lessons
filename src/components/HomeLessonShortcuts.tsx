"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PlayCircle, Sparkles } from "lucide-react";
import { getLastLessonId, getSeenLessons } from "@/lib/progress";

export type ShortcutLesson = { id: string; title: string; number: number; level: number; createdAt: string };

const YEAR_LABEL: Record<number, string> = { 1: "1 متوسط", 2: "2 متوسط" };

// اختصارات للتلميذ: متابعة آخر درس فتحه + أحدث الدروس (التقدّم محفوظ على جهازه فقط)
export function HomeLessonShortcuts({ lessons }: { lessons: ShortcutLesson[] }) {
  const [last, setLast] = useState<ShortcutLesson | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());

  useEffect(() => {
    const id = getLastLessonId();
    setLast(lessons.find((l) => l.id === id) ?? null);
    setSeen(getSeenLessons());
  }, [lessons]);

  const fresh = lessons.slice(0, 3);
  if (!last && fresh.length === 0) return null;

  return (
    <section className="space-y-2" aria-label="اختصارات الدروس">
      {last && (
        <Link
          href={`/lesson/${last.id}`}
          className="flex items-center gap-3 bg-emerald-700 text-white rounded-2xl p-3.5 hover:bg-emerald-800 active:scale-[0.99] transition"
        >
          <PlayCircle className="w-8 h-8 shrink-0 text-emerald-100" />
          <span className="min-w-0">
            <span className="block text-[12px] font-bold text-emerald-100">تابع من حيث توقفت</span>
            <span className="block text-sm font-black truncate">{last.title}</span>
          </span>
        </Link>
      )}
      {fresh.length > 0 && (
        <div className="bg-white border border-slate-100 rounded-2xl p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
            <Sparkles className="w-4 h-4 text-amber-500" /> جديد الدروس
          </div>
          <ul className="space-y-1">
            {fresh.map((l) => (
              <li key={l.id}>
                <Link href={`/lesson/${l.id}`} className="flex items-center justify-between gap-2 text-xs hover:text-emerald-700">
                  <span className="font-bold truncate">{l.title}</span>
                  <span className="shrink-0 flex items-center gap-1.5 text-[12px] text-slate-500 font-bold">
                    {YEAR_LABEL[l.level] || ""}
                    {!seen.has(l.id) && <span className="bg-amber-100 text-amber-800 rounded-full px-1.5">جديد</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
