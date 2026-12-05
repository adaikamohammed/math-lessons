"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, ListChecks, Loader2, Plus, Trash2, X } from "lucide-react";
import type { Lesson, QuizQuestion } from "@/lib/types";
import { QUIZ_LIMITS } from "@/lib/quiz";
import { DIRECTED_QUIZZES } from "@/lib/seed/directedQuizzes";

const newQuestion = (): QuizQuestion => ({
  id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  question: "",
  choices: ["", ""],
  correctIndex: 0,
});

// محرّر الاختبار القصير لدرس: أسئلة اختيار من متعدد يراها التلميذ أسفل الدرس
export function QuizEditor({
  lesson,
  onClose,
  onSaved,
}: {
  lesson: Lesson;
  onClose: () => void;
  onSaved: (updated: Lesson) => void;
}) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    (lesson.quiz || []).map((q) => ({ ...q, choices: [...q.choices] }))
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState<Record<string, { attempts: number; correct: number }>>({});

  useEffect(() => {
    fetch(`/api/quiz/result?lessonId=${encodeURIComponent(lesson.id)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { stats: {} }))
      .then((d) => setStats(d.stats || {}))
      .catch(() => {});
  }, [lesson.id]);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const ready = DIRECTED_QUIZZES[lesson.id];
  const loadReady = () => {
    if (!ready) return;
    if (questions.length > 0 && !window.confirm("سيتم استبدال الأسئلة الحالية بالأسئلة الجاهزة (لن تُحفظ إلا بعد ضغط حفظ). متابعة؟")) return;
    setQuestions(ready.map((q) => ({ ...q, choices: [...q.choices] })));
  };

  const update = (index: number, patch: Partial<QuizQuestion>) =>
    setQuestions((qs) => qs.map((q, i) => (i === index ? { ...q, ...patch } : q)));

  const setChoice = (qi: number, ci: number, value: string) =>
    setQuestions((qs) =>
      qs.map((q, i) => (i === qi ? { ...q, choices: q.choices.map((c, j) => (j === ci ? value : c)) } : q))
    );

  const addChoice = (qi: number) =>
    setQuestions((qs) =>
      qs.map((q, i) =>
        i === qi && q.choices.length < QUIZ_LIMITS.maxChoices ? { ...q, choices: [...q.choices, ""] } : q
      )
    );

  const removeChoice = (qi: number, ci: number) =>
    setQuestions((qs) =>
      qs.map((q, i) => {
        if (i !== qi || q.choices.length <= QUIZ_LIMITS.minChoices) return q;
        const choices = q.choices.filter((_, j) => j !== ci);
        let correctIndex = q.correctIndex;
        if (ci === correctIndex) correctIndex = 0;
        else if (ci < correctIndex) correctIndex -= 1;
        return { ...q, choices, correctIndex };
      })
    );

  const save = async () => {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/lessons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lesson.id, quiz: questions }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذر حفظ الاختبار");
      onSaved(data.lesson);
      onClose();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "تعذر حفظ الاختبار");
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
              <ListChecks className="w-4 h-4 text-emerald-700" />
              <span>الاختبار القصير</span>
            </h3>
            <p className="text-[11px] text-slate-500 truncate">{lesson.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="إغلاق"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          {ready && (
            <button
              type="button"
              onClick={loadReady}
              className="w-full py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-black hover:bg-indigo-100"
            >
              ✨ تحميل {ready.length} أسئلة جاهزة لهذا الملف (راجعها ثم اضغط حفظ)
            </button>
          )}
          {questions.length === 0 && (
            <p className="text-xs text-center text-slate-500 py-6">
              لا توجد أسئلة بعد. أضف سؤالاً ليظهر الاختبار للتلاميذ أسفل الدرس (يصحَّح فوراً على هاتف التلميذ).
            </p>
          )}

          {questions.map((q, qi) => (
            <div key={q.id} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-800 flex items-center gap-2">
                  <span>السؤال {qi + 1}</span>
                  {stats[q.id]?.attempts ? (
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md px-1.5 py-0.5">
                      {Math.round((stats[q.id].correct / stats[q.id].attempts) * 100)}% أجابوا صحيحاً ({stats[q.id].attempts} محاولة)
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}
                  className="flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" /> حذف السؤال
                </button>
              </div>

              <textarea
                className="input text-xs min-h-[56px]"
                value={q.question}
                maxLength={QUIZ_LIMITS.maxQuestionLength}
                onChange={(e) => update(qi, { question: e.target.value })}
                placeholder="نص السؤال..."
              />

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-600">الخيارات (اختر الإجابة الصحيحة بالدائرة):</div>
                {q.choices.map((c, ci) => (
                  <div key={ci} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${q.id}`}
                      checked={q.correctIndex === ci}
                      onChange={() => update(qi, { correctIndex: ci })}
                      aria-label={`الإجابة الصحيحة هي الخيار ${ci + 1}`}
                      className="accent-emerald-600 w-4 h-4 shrink-0"
                    />
                    <input
                      className="input text-xs flex-1"
                      value={c}
                      maxLength={QUIZ_LIMITS.maxChoiceLength}
                      onChange={(e) => setChoice(qi, ci, e.target.value)}
                      placeholder={`الخيار ${ci + 1}`}
                    />
                    {q.choices.length > QUIZ_LIMITS.minChoices && (
                      <button
                        type="button"
                        onClick={() => removeChoice(qi, ci)}
                        aria-label="حذف الخيار"
                        className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {q.choices.length < QUIZ_LIMITS.maxChoices && (
                  <button
                    type="button"
                    onClick={() => addChoice(qi)}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> إضافة خيار
                  </button>
                )}
              </div>

              <input
                className="input text-xs"
                value={q.hint || ""}
                maxLength={QUIZ_LIMITS.maxHintLength}
                onChange={(e) => update(qi, { hint: e.target.value })}
                placeholder="تلميح (اختياري، يظهر عند طلب التلميذ قبل الإجابة)"
              />
              <input
                className="input text-xs"
                value={q.explanation || ""}
                maxLength={QUIZ_LIMITS.maxExplanationLength}
                onChange={(e) => update(qi, { explanation: e.target.value })}
                placeholder="شرح الإجابة (اختياري، يظهر للتلميذ بعد الإجابة)"
              />
            </div>
          ))}

          {questions.length < QUIZ_LIMITS.maxQuestions && (
            <button
              type="button"
              onClick={() => setQuestions((qs) => [...qs, newQuestion()])}
              className="w-full py-2.5 rounded-xl border-2 border-dashed border-emerald-300 text-emerald-700 text-xs font-black hover:bg-emerald-50 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> إضافة سؤال
            </button>
          )}

          {err && <p className="text-xs text-center text-red-600 font-bold">{err}</p>}
        </div>

        <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 rounded-b-3xl shrink-0 flex gap-2">
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="btn-primary flex-1 py-2.5 text-xs flex items-center justify-center gap-1.5"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{questions.length === 0 && (lesson.quiz?.length || 0) > 0 ? "حذف الاختبار" : "حفظ الاختبار"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
