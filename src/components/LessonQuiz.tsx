"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Lightbulb, ListChecks, RotateCcw, XCircle } from "lucide-react";
import type { QuizQuestion } from "@/lib/types";
import { scoreQuiz } from "@/lib/quiz";
import Link from "next/link";
import { getQuizBest, saveQuizBest, type QuizBest } from "@/lib/progress";

const countLabel = (n: number) =>
  n === 1 ? "سؤال واحد" : n === 2 ? "سؤالان" : n <= 10 ? `${n} أسئلة` : `${n} سؤالاً`;

// اختبار قصير تدريبي: يصحَّح فوراً في المتصفح، وتُحفظ أفضل نتيجة على جهاز التلميذ فقط
export function LessonQuiz({ lessonId, quiz }: { lessonId: string; quiz: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<(number | undefined)[]>([]);
  const [best, setBest] = useState<QuizBest | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setBest(getQuizBest(lessonId));
  }, [lessonId]);

  const answeredCount = answers.filter((a) => a !== undefined).length;
  const finished = quiz.length > 0 && answeredCount === quiz.length;
  const score = useMemo(() => scoreQuiz(quiz, answers), [quiz, answers]);

  useEffect(() => {
    if (!finished) return;
    setBest(saveQuizBest(lessonId, score, quiz.length));
    // إحصاءات مجهولة للأستاذ: أي الأسئلة يخطئ فيها التلاميذ (بلا أي هوية)
    fetch("/api/quiz/result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonId,
        results: quiz.map((q, i) => ({ questionId: q.id, correct: answers[i] === q.correctIndex })),
      }),
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  if (quiz.length === 0) return null;

  const choose = (qi: number, ci: number) =>
    setAnswers((prev) => {
      if (prev[qi] !== undefined) return prev; // لا تغيير بعد الإجابة
      const next = [...prev];
      next[qi] = ci;
      return next;
    });

  const restart = () => {
    setAnswers([]);
    setHintsShown({});
    setAttempt((n) => n + 1);
  };

  return (
    <section key={attempt} className="bg-white rounded-3xl border border-indigo-100 p-4 space-y-4 shadow-2xs" aria-label="اختبار قصير">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-black text-sm text-indigo-900 flex items-center gap-1.5">
          <ListChecks className="w-4 h-4 text-indigo-600" />
          <span>اختبر نفسك ({countLabel(quiz.length)})</span>
        </h2>
        {best && (
          <span className="text-[11px] font-black text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
            أفضل نتيجة: {best.score}/{best.total}
          </span>
        )}
      </div>

      {quiz.map((q, qi) => {
        const picked = answers[qi];
        const done = picked !== undefined;
        return (
          <div key={q.id} className="space-y-2">
            <p className="text-xs font-black text-slate-800 leading-relaxed">
              {qi + 1}. {q.question}
            </p>
            {!done && q.hint && (
              hintsShown[q.id] ? (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
                  💡 {q.hint}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setHintsShown((h) => ({ ...h, [q.id]: true }))}
                  className="flex items-center gap-1 text-[11px] font-black text-amber-700 hover:text-amber-900"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> أحتاج تلميحاً
                </button>
              )
            )}
            <div className="grid grid-cols-1 gap-1.5">
              {q.choices.map((c, ci) => {
                const isCorrect = ci === q.correctIndex;
                const isPicked = ci === picked;
                let style = "border-slate-200 bg-white hover:bg-slate-50 text-slate-800";
                if (done && isCorrect) style = "border-emerald-500 bg-emerald-50 text-emerald-900";
                else if (done && isPicked) style = "border-red-400 bg-red-50 text-red-900";
                else if (done) style = "border-slate-100 bg-slate-50 text-slate-400";
                return (
                  <button
                    key={ci}
                    type="button"
                    disabled={done}
                    onClick={() => choose(qi, ci)}
                    className={`w-full text-right text-xs font-bold rounded-xl border px-3 py-2 transition flex items-center justify-between gap-2 ${style}`}
                  >
                    <span>{c}</span>
                    {done && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-label="إجابة صحيحة" />}
                    {done && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-red-500 shrink-0" aria-label="إجابة خاطئة" />}
                  </button>
                );
              })}
            </div>
            {done && q.explanation && (
              <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5 leading-relaxed">
                💡 {q.explanation}
              </p>
            )}
          </div>
        );
      })}

      {finished && (
        <div className="rounded-2xl bg-indigo-50 border border-indigo-100 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-black text-indigo-900">
            نتيجتك: {score} من {quiz.length}
            {score === quiz.length ? " 🎉 ممتاز!" : score >= quiz.length / 2 ? " 👍 أحسنت" : " — راجع الدرس وأعد المحاولة"}
          </div>
          <button
            type="button"
            onClick={restart}
            className="flex items-center gap-1.5 text-xs font-black text-indigo-700 hover:text-indigo-900"
          >
            <RotateCcw className="w-3.5 h-3.5" /> أعد المحاولة
          </button>
          <Link href="/platforms" className="w-full text-[11px] font-bold text-indigo-700 underline underline-offset-2">
            تريد المزيد من التحديات؟ جرّب تطبيقات LearnQuiz من شبكة تعلّم بلس ←
          </Link>
        </div>
      )}
    </section>
  );
}
