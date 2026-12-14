"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Trash2, X } from "lucide-react";
import {
  FIELDS,
  SESSION_TYPES,
  STANDARD_PERIODS,
  firstFreeSlot,
  lessonSuggestions,
  newEntryId,
  normalizePeriod,
  sortClasses,
  suggestSlotForClass,
} from "@/lib/diary";
import type { WeeklyDiaryEntry } from "@/lib/types";
import { ClassBadge, type PlatformLesson } from "./shared";

const input =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20";
const label = "block text-[11px] font-black text-slate-600 mb-1";

type Dup = { checked: boolean; date: string; periodTime: string };

/**
 * نافذة التعديل السريع: حصة جديدة أو تعديل، مع اقتراح العناوين وتكرار الحصة لأفواج أخرى دفعة واحدة.
 */
export default function EntryEditor({
  initial,
  isNew,
  entries,
  lessons,
  classes,
  onSave,
  onDelete,
  onClose,
  startWithDuplicate,
}: {
  initial: WeeklyDiaryEntry;
  isNew: boolean;
  startWithDuplicate?: boolean;
  entries: WeeklyDiaryEntry[];
  lessons: PlatformLesson[];
  classes: string[];
  onSave: (list: WeeklyDiaryEntry[]) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const [e, setE] = useState<WeeklyDiaryEntry>(initial);
  const [showDup, setShowDup] = useState(Boolean(startWithDuplicate));
  const allClasses = useMemo(() => sortClasses([...classes, e.className]), [classes, e.className]);
  const others = allClasses.filter((c) => c !== e.className);

  const [dups, setDups] = useState<Record<string, Dup>>(() => {
    const out: Record<string, Dup> = {};
    const used = [initial.periodTime];
    for (const c of classes) {
      if (c === initial.className) continue;
      const s = suggestSlotForClass(entries, c, initial.date);
      if (s) {
        out[c] = { checked: false, ...s };
        continue;
      }
      // لا خانة معتادة لهذا الفوج: أول خانة فارغة في نفس اليوم
      const free = firstFreeSlot(entries, initial.date, used) || initial.periodTime;
      used.push(free);
      out[c] = { checked: false, date: initial.date, periodTime: free };
    }
    return out;
  });

  const suggestions = useMemo(() => lessonSuggestions(lessons, entries, e.className), [lessons, entries, e.className]);
  const sections = useMemo(
    () => [...new Set([...suggestions.map((s) => s.section), ...entries.map((x) => x.section)].filter((x): x is string => !!x))],
    [suggestions, entries]
  );

  const set = <K extends keyof WeeklyDiaryEntry>(k: K, v: WeeklyDiaryEntry[K]) => setE((p) => ({ ...p, [k]: v }));

  const pickTitle = (title: string) => {
    const s = suggestions.find((x) => x.title === title);
    setE((p) => ({
      ...p,
      lessonTitle: title,
      ...(s ? { section: s.section || p.section, field: s.field || p.field, lessonId: s.lessonId || p.lessonId } : {}),
    }));
  };

  const valid = e.lessonTitle.trim() && e.className.trim() && e.date;

  const submit = () => {
    if (!valid) return;
    const main = { ...e, periodTime: normalizePeriod(e.periodTime), lessonTitle: e.lessonTitle.trim() };
    const copies: WeeklyDiaryEntry[] = Object.entries(dups)
      .filter(([c, d]) => d.checked && c !== main.className)
      .map(([c, d]) => ({
        id: newEntryId(),
        date: d.date,
        periodTime: normalizePeriod(d.periodTime),
        className: c,
        lessonTitle: main.lessonTitle,
        section: main.section,
        field: main.field,
        sessionType: main.sessionType,
        lessonId: main.lessonId,
        createdAt: new Date().toISOString(),
      }));
    onSave([main, ...copies]);
  };

  return createPortal(
    <div className="fixed inset-0 z-[8000] flex items-center justify-center bg-slate-900/50 p-3 print:hidden" dir="rtl" onClick={onClose}>
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(ev) => ev.stopPropagation()}
        onKeyDown={(ev) => {
          if (ev.key === "Escape") onClose();
          if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) submit();
        }}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
          <h2 className="text-sm font-black text-slate-900">{isNew ? "➕ حصة جديدة" : "✏️ تعديل الحصة"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={label}>التاريخ</label>
              <input type="date" className={input} value={e.date} onChange={(ev) => set("date", ev.target.value)} />
            </div>
            <div>
              <label className={label}>التوقيت</label>
              <select className={input} value={normalizePeriod(e.periodTime)} onChange={(ev) => set("periodTime", ev.target.value)}>
                {[...new Set([normalizePeriod(e.periodTime), ...STANDARD_PERIODS])].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={label}>الفوج</label>
            <div className="flex flex-wrap gap-1.5">
              {allClasses.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set("className", c)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-black transition ${
                    e.className === c ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-emerald-400"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={label}>عنوان المورد / الحصة</label>
            <input
              autoFocus
              list="diary-lesson-list"
              className={input}
              value={e.lessonTitle}
              placeholder="اكتب أو اختر من القائمة…"
              onChange={(ev) => pickTitle(ev.target.value)}
            />
            <datalist id="diary-lesson-list">
              {suggestions.slice(0, 80).map((s) => (
                <option key={s.title} value={s.title}>
                  {s.from === "platform" ? "📘 " : "🕘 "}
                  {s.section || ""}
                </option>
              ))}
            </datalist>
            {suggestions.length > 0 && !e.lessonTitle && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {suggestions.slice(0, 6).map((s) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => pickTitle(s.title)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className={label}>المقطع</label>
            <input list="diary-section-list" className={input} value={e.section || ""} onChange={(ev) => set("section", ev.target.value)} />
            <datalist id="diary-section-list">
              {sections.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={label}>نوع الحصة</label>
              <select className={input} value={e.sessionType || ""} onChange={(ev) => set("sessionType", ev.target.value || undefined)}>
                <option value="">—</option>
                {[...new Set([...(e.sessionType ? [e.sessionType] : []), ...SESSION_TYPES])].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>الميدان</label>
              <select className={input} value={e.field || ""} onChange={(ev) => set("field", ev.target.value || undefined)}>
                <option value="">—</option>
                {[...new Set([...(e.field ? [e.field] : []), ...FIELDS])].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={label}>رقم المذكرة</label>
              <input className={input} value={e.lessonNoteNumber || ""} onChange={(ev) => set("lessonNoteNumber", ev.target.value)} />
            </div>
            <div className="col-span-2">
              <label className={label}>الواجب المنزلي</label>
              <input className={input} value={e.homework || ""} onChange={(ev) => set("homework", ev.target.value)} />
            </div>
          </div>

          {others.length > 0 && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
              <button
                type="button"
                onClick={() => setShowDup((v) => !v)}
                className="flex w-full items-center gap-1.5 text-xs font-black text-sky-800"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>نفس الحصة لأفواج أخرى</span>
                <span className="text-[10px] font-bold text-sky-600">(تُقترح خانة الفوج المعتادة)</span>
              </button>
              {showDup && (
                <div className="mt-2 space-y-1.5">
                  {others.map((c) => {
                    const d = dups[c] || { checked: false, date: e.date, periodTime: e.periodTime };
                    const upd = (p: Partial<Dup>) => setDups((all) => ({ ...all, [c]: { ...d, ...p } }));
                    return (
                      <div key={c} className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5 text-xs font-bold">
                          <input type="checkbox" checked={d.checked} onChange={(ev) => upd({ checked: ev.target.checked })} />
                          <ClassBadge className={c} small />
                        </label>
                        <input
                          type="date"
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                          value={d.date}
                          onChange={(ev) => upd({ date: ev.target.value, checked: true })}
                        />
                        <select
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                          value={normalizePeriod(d.periodTime)}
                          onChange={(ev) => upd({ periodTime: ev.target.value, checked: true })}
                        >
                          {[...new Set([normalizePeriod(d.periodTime), ...STANDARD_PERIODS])].map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-3">
          {!isNew ? (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("حذف هذه الحصة من الدفتر الأسبوعي؟")) onDelete(e.id);
              }}
              className="flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
              حذف
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-black text-slate-700">
              إلغاء
            </button>
            <button
              type="button"
              disabled={!valid}
              onClick={submit}
              className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-40"
            >
              حفظ
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
