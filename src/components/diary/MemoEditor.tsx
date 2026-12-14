"use client";

import { Plus, Trash2 } from "lucide-react";
import { levelOfClass } from "@/lib/diary";
import { levelName, PHASE_LABEL, PHASE_SHORT, PHASES } from "@/lib/memo";
import type { DailyPlan, MemoPhase, MemoStage, WeeklyDiaryEntry } from "@/lib/types";

const base =
  "rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20";
const input = `${base} w-full`;
const area = `${input} leading-relaxed`;
const lbl = "mb-1 block text-[11px] font-black text-slate-600";

const PHASE_TONE: Record<MemoPhase, string> = {
  intro: "border-sky-200 bg-sky-50/60",
  build: "border-emerald-200 bg-emerald-50/60",
  final: "border-amber-200 bg-amber-50/60",
};

type Memo = DailyPlan & { stages: MemoStage[] };

/** تحرير مذكرة حصة بشكل المفتش (الحقول وجدول المراحل) */
export default function MemoEditor({
  entry,
  plan,
  onPlan,
  onEntry,
}: {
  entry: WeeklyDiaryEntry;
  plan: Memo;
  onPlan: (p: Partial<DailyPlan>) => void;
  onEntry: (p: Partial<WeeklyDiaryEntry>) => void;
}) {
  const setStage = (i: number, p: Partial<MemoStage>) => onPlan({ stages: plan.stages.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const addStage = () => {
    const phase: MemoPhase = plan.stages.length === 0 ? "intro" : "build";
    onPlan({
      stages: [
        ...plan.stages,
        { id: `s${Date.now().toString(36)}`, phase, label: PHASE_LABEL[phase], duration: "", teacher: "", student: "", evaluation: "" },
      ],
    });
  };

  const text = (key: keyof DailyPlan, label: string, rows = 2, placeholder?: string) => (
    <div>
      <label className={lbl}>{label}</label>
      <textarea
        rows={rows}
        className={area}
        placeholder={placeholder}
        value={(plan[key] as string) || ""}
        onChange={(e) => onPlan({ [key]: e.target.value } as Partial<DailyPlan>)}
      />
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div>
          <span className={lbl}>المستوى</span>
          <div className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-sm font-bold text-slate-700">{levelName(levelOfClass(entry.className)) || "—"}</div>
        </div>
        <div>
          <label className={lbl}>المدة</label>
          <input className={input} value={plan.duration || ""} placeholder="1 سا" onChange={(e) => onPlan({ duration: e.target.value })} />
        </div>
        <div>
          <label className={lbl}>رقم المذكرة</label>
          <input className={input} value={entry.lessonNoteNumber || ""} onChange={(e) => onEntry({ lessonNoteNumber: e.target.value })} />
        </div>
        <div>
          <label className={lbl}>الميدان</label>
          <input className={input} value={entry.field || ""} onChange={(e) => onEntry({ field: e.target.value })} />
        </div>
        <div className="col-span-2">
          <label className={lbl}>المقطع</label>
          <input className={input} value={entry.section || ""} onChange={(e) => onEntry({ section: e.target.value })} />
        </div>
        <div className="col-span-2">
          <label className={lbl}>المورد / عنوان الدرس</label>
          <input className={input} value={entry.lessonTitle} onChange={(e) => onEntry({ lessonTitle: e.target.value })} />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {text("finalCompetence", "🏁 الكفاءة الختامية")}
        {text("components", "🧩 مركبات الكفاءة")}
        {text("objectives", "🎯 مؤشرات الكفاءة / الأهداف التعلمية")}
        {text("materials", "🧰 الوسائل")}
      </div>
      {text("situation", "💡 الوضعية الانطلاقية / التعلمية (اختياري)", 2)}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black text-slate-600">🪜 سير الحصة</span>
          <button type="button" onClick={addStage} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-black text-sky-700 hover:bg-sky-50">
            <Plus className="h-3.5 w-3.5" />
            مرحلة
          </button>
        </div>
        {plan.stages.map((s, i) => (
          <div key={s.id} className={`space-y-2 rounded-xl border p-2.5 ${PHASE_TONE[s.phase]}`}>
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-black"
                value={s.phase}
                onChange={(e) => {
                  const phase = e.target.value as MemoPhase;
                  const keepLabel = s.label && !Object.values(PHASE_LABEL).includes(s.label);
                  setStage(i, { phase, label: keepLabel ? s.label : PHASE_LABEL[phase] });
                }}
                aria-label="المرحلة"
              >
                {PHASES.map((p) => (
                  <option key={p} value={p}>
                    {PHASE_SHORT[p]}
                  </option>
                ))}
              </select>
              <input className={`${base} min-w-0 flex-1 text-xs font-black`} value={s.label} onChange={(e) => setStage(i, { label: e.target.value })} aria-label="عنوان المرحلة" />
              <input className={`${base} w-20 text-xs`} value={s.duration} placeholder="10 د" onChange={(e) => setStage(i, { duration: e.target.value })} aria-label="المدة" />
              <button
                type="button"
                onClick={() => onPlan({ stages: plan.stages.filter((_, j) => j !== i) })}
                className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                aria-label="حذف المرحلة"
                title="حذف المرحلة"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-2 md:grid-cols-3">
              <div>
                <label className={lbl}>نشاط الأستاذ</label>
                <textarea rows={3} className={area} value={s.teacher} onChange={(e) => setStage(i, { teacher: e.target.value })} />
              </div>
              <div>
                <label className={lbl}>نشاط التلميذ</label>
                <textarea rows={3} className={area} value={s.student} onChange={(e) => setStage(i, { student: e.target.value })} />
              </div>
              <div>
                <label className={lbl}>التقويم</label>
                <textarea rows={3} className={area} value={s.evaluation} onChange={(e) => setStage(i, { evaluation: e.target.value })} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {text("assessment", "✅ التقويم الختامي")}
        <div>
          <label className={lbl}>🏠 الواجب المنزلي</label>
          <textarea rows={2} className={area} value={entry.homework || ""} onChange={(e) => onEntry({ homework: e.target.value })} />
        </div>
      </div>
      {text("reflection", "📝 ملاحظة بعد الحصة (ما نجح، ما يُعدَّل)", 2)}
    </div>
  );
}
