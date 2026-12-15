"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarDays, Plus, Printer, Save, Trash2 } from "lucide-react";
import { DEFAULT_CLASSES, dayNameOf, parseYmd, periodStart, sortClasses, ymd } from "@/lib/diary";
import { ARABIC_MONTH_NAMES } from "@/lib/progression";
import {
  SUGGESTED_TIMETABLE,
  TIMETABLE_KIND_LABELS,
  TIMETABLE_PERIODS,
  checkStart,
  dayName,
  missingSessions,
  offScheduleEntries,
  slotAt,
  sortSlots,
  weeklyLoad,
  type Break,
  type Timetable,
  type TimetableKind,
} from "@/lib/timetable";
import { noTeachingBreaks } from "@/lib/calendar";
import { ClassBadge, DiaryGate, Toast, classColors, useDiary } from "@/components/diary/shared";
import DiaryPrintShell from "@/components/diary/DiaryPrintShell";

const DAYS = [0, 1, 2, 3, 4];
const shortDate = (s: string) => {
  const d = parseYmd(s);
  return `${dayNameOf(s)} ${d.getDate()} ${ARABIC_MONTH_NAMES[d.getMonth()]}`;
};

export default function TimetablePage() {
  const { entries, progression, timetable, calendar, settings, status, saving, toast, saveTimetable, saveSettings } = useDiary();
  const [draft, setDraft] = useState<Timetable | null>(null);
  const [printing, setPrinting] = useState(false);
  const [today, setToday] = useState("");
  useEffect(() => setToday(ymd(new Date())), []);

  const tt: Timetable = draft || timetable || SUGGESTED_TIMETABLE;
  const suggested = !draft && !timetable;
  const dirty = Boolean(draft) || suggested;
  const update = (p: Partial<Timetable>) => setDraft({ ...tt, ...p });

  const classes = useMemo(
    () => sortClasses([...DEFAULT_CLASSES, ...entries.map((e) => e.className).filter((c) => /^\d\s*م\s*\d/.test(c))]),
    [entries]
  );
  const breaks: Break[] = useMemo(() => {
    const seen = new Set<string>();
    return [...progression.flatMap((p) => p.breaks || []), ...noTeachingBreaks(calendar)].filter((b) =>
      seen.has(b.from + b.to) ? false : (seen.add(b.from + b.to), true)
    );
  }, [progression, calendar]);

  const periods = useMemo(() => {
    const extra = tt.slots.map((x) => x.periodTime).filter((p) => !TIMETABLE_PERIODS.some((q) => periodStart(q) === periodStart(p)));
    return [...TIMETABLE_PERIODS, ...new Set(extra)].sort((a, b) => (periodStart(a) ?? 0) - (periodStart(b) ?? 0));
  }, [tt.slots]);

  const from = checkStart(tt, entries, today);
  const missing = useMemo(() => (today && timetable ? missingSessions(timetable, entries, from, today, breaks) : []), [timetable, entries, from, today, breaks]);
  const offSchedule = useMemo(() => (today && timetable ? offScheduleEntries(timetable, entries, from, today) : []), [timetable, entries, from, today]);
  const missingByDate = useMemo(() => {
    const m = new Map<string, typeof missing>();
    for (const x of missing) m.set(x.date, [...(m.get(x.date) || []), x]);
    return [...m.entries()].reverse();
  }, [missing]);

  if (status !== "ready") {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status} />
      </main>
    );
  }

  const setCell = (day: number, periodTime: string, value: string, kind?: TimetableKind) => {
    const m = periodStart(periodTime);
    const rest = tt.slots.filter((x) => !(x.day === day && periodStart(x.periodTime) === m));
    if (!value) return update({ slots: rest });
    const old = slotAt(tt, day, periodTime);
    const k: TimetableKind = value === "__remedial" ? "remedial" : kind ?? (old?.kind === "tafwij" ? "tafwij" : "class");
    update({ slots: sortSlots([...rest, { day, periodTime, className: value === "__remedial" ? "" : value, kind: k }]) });
  };

  const load = weeklyLoad(tt);

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-sky-50/50 to-white pb-20 text-gray-900">
      <Toast toast={toast} />
      <div className="mx-auto max-w-6xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">🕘 جدول التوقيت</h1>
              <p className="text-[11px] font-medium text-gray-500">منه يعرف الموقع حصصك المنتظرة: ينبّهك لما لم يُدوَّن، ويملأ الأسبوع بنقرة.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href="/admin/diary/weekly" className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50">
              <CalendarDays className="h-4 w-4" />
              المخطط الأسبوعي
            </Link>
            <button type="button" onClick={() => setPrinting(true)} className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50">
              <Printer className="h-4 w-4" />
              طباعة
            </button>
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={async () => {
                await saveTimetable(tt);
                setDraft(null);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              حفظ الجدول
            </button>
          </div>
        </div>

        {suggested && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-900">
            هذا الجدول مقترح من الصورة التي أرسلتها، ولم يُحفظ بعد. راجع الخانات ثم اضغط «حفظ الجدول».
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-2xs">
          <table className="w-full min-w-[720px] border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50">
                <th className="border-b border-gray-200 p-2 font-black text-gray-600">التوقيت</th>
                {DAYS.map((d) => (
                  <th key={d} className="border-b border-gray-200 p-2 font-black text-gray-700">
                    {dayName(d)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {periods.map((p) => (
                <tr key={p} className="border-t border-gray-100">
                  <td className="whitespace-nowrap p-2 text-center font-black text-gray-500">{p}</td>
                  {DAYS.map((d) => {
                    const x = slotAt(tt, d, p);
                    const tone = x && x.kind !== "remedial" ? classColors(x.className).card : x ? "bg-gray-100 border-gray-300" : "bg-white border-gray-100";
                    return (
                      <td key={d} className="p-1">
                        <div className={`flex items-center gap-1 rounded-lg border p-1 ${tone}`}>
                          <select
                            value={x ? (x.kind === "remedial" ? "__remedial" : x.className) : ""}
                            onChange={(e) => setCell(d, p, e.target.value)}
                            className="min-w-0 flex-1 rounded bg-transparent px-1 py-1 font-black"
                            aria-label={`${dayName(d)} ${p}`}
                          >
                            <option value="">—</option>
                            {classes.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                            <option value="__remedial">استدراك</option>
                          </select>
                          {x && x.kind !== "remedial" && (
                            <button
                              type="button"
                              onClick={() => setCell(d, p, x.className, x.kind === "tafwij" ? "class" : "tafwij")}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-black ${x.kind === "tafwij" ? "bg-slate-900 text-white" : "bg-white/70 text-gray-400"}`}
                              title="حصة تفويج (أعمال موجهة بنصف القسم)"
                            >
                              تفويج
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white p-3 text-xs shadow-2xs">
          <span className="font-black text-gray-600">الحجم الأسبوعي:</span>
          {load.map((l) => (
            <span key={l.className} className="flex items-center gap-1 font-bold text-gray-700">
              <ClassBadge className={l.className} small /> {l.total} حصص{l.tafwij ? ` (منها ${l.tafwij} تفويج)` : ""}
            </span>
          ))}
          <span className="mr-auto font-black text-gray-800">
            المجموع: {load.reduce((a, l) => a + l.total, 0)} ساعة
            {tt.slots.some((x) => x.kind === "remedial") && ` + ${tt.slots.filter((x) => x.kind === "remedial").length} استدراك`}
          </span>
        </div>

        <section className="space-y-2 rounded-2xl border border-gray-200 bg-white p-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black">📅 أيام بلا دراسة</h2>
            <label className="flex items-center gap-1 text-xs font-bold text-gray-600">
              بداية العمل بهذا الجدول:
              <input type="date" value={tt.validFrom || ""} onChange={(e) => update({ validFrom: e.target.value || undefined })} className="rounded-lg border border-gray-200 px-1.5 py-1" />
            </label>
          </div>
          <p className="text-[11px] font-medium text-gray-500">
            العطل المسجلة في التدرج السنوي وأيام التكوين في الرزنامة تُستثنى تلقائياً. أضف هنا ما سواها: غياب، عطلة مرضية، إضراب، أيام الامتحانات...
          </p>
          {tt.offDays.map((o, i) => (
            <div key={i} className="flex flex-wrap items-center gap-1.5 text-xs">
              <input type="date" value={o.from} onChange={(e) => update({ offDays: tt.offDays.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)) })} className="rounded-lg border border-gray-200 px-1.5 py-1" />
              ←
              <input type="date" value={o.to} onChange={(e) => update({ offDays: tt.offDays.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)) })} className="rounded-lg border border-gray-200 px-1.5 py-1" />
              <input
                value={o.reason || ""}
                placeholder="السبب"
                onChange={(e) => update({ offDays: tt.offDays.map((x, j) => (j === i ? { ...x, reason: e.target.value } : x)) })}
                className="min-w-32 flex-1 rounded-lg border border-gray-200 px-2 py-1"
              />
              <button type="button" onClick={() => update({ offDays: tt.offDays.filter((_, j) => j !== i) })} className="rounded-lg p-1 text-rose-600 hover:bg-rose-50" aria-label="حذف">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => update({ offDays: [...tt.offDays, { from: today, to: today, reason: "" }] })}
            className="flex items-center gap-1 rounded-lg border border-dashed border-gray-300 px-2 py-1 text-xs font-black text-gray-600 hover:bg-gray-50"
          >
            <Plus className="h-3.5 w-3.5" /> يوم/فترة
          </button>
        </section>

        <section className="space-y-2 rounded-2xl border border-gray-200 bg-white p-3 shadow-2xs">
          <h2 className="flex items-center gap-2 text-sm font-black">
            <AlertTriangle className={`h-4 w-4 ${missing.length ? "text-amber-600" : "text-emerald-600"}`} />
            حصص في الجدول غير مدوّنة في الدفتر
            <span className="text-[11px] font-bold text-gray-500">({missing.length}) منذ أول حصة مدوّنة: {from ? shortDate(from) : "—"}</span>
          </h2>
          {!timetable && <p className="text-xs font-bold text-gray-500">احفظ الجدول أولاً ليبدأ الفحص.</p>}
          {timetable && !missing.length && <p className="text-xs font-bold text-emerald-700">✅ كل حصص الجدول مدوّنة.</p>}
          <div className="max-h-96 space-y-1.5 overflow-y-auto">
            {missingByDate.map(([date, list]) => (
              <div key={date} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-100 bg-amber-50/60 p-2 text-xs">
                <span className="w-32 font-black text-gray-800">{shortDate(date)}</span>
                {list.map((x) => (
                  <span key={x.periodTime} className="flex items-center gap-1 font-bold text-gray-600">
                    <ClassBadge className={x.className} small />
                    {x.periodTime.slice(0, 5)}
                    {x.kind === "tafwij" && <span className="text-[10px]">تفويج</span>}
                  </span>
                ))}
                <Link href={`/admin/diary/weekly?date=${date}`} className="mr-auto rounded-lg bg-white px-2 py-0.5 font-black text-sky-700 hover:bg-sky-50">
                  تدوين ←
                </Link>
              </div>
            ))}
          </div>
          {timetable && offSchedule.length > 0 && (
            <p className="text-[11px] font-medium text-gray-500">
              ℹ️ {offSchedule.length} حصة مدوّنة في توقيت لا يطابق الجدول (تبديل أو تعويض) — لا مشكلة، للعلم فقط.
            </p>
          )}
          <p className="text-[11px] font-medium text-gray-500">
            إن كان اليوم يوم غياب أو عطلة فأضفه في «أيام بلا دراسة». حصة لنفس الفوج في نفس اليوم بتوقيت آخر تُعدّ مدوّنة.
          </p>
        </section>
      </div>

      {printing && (
        <DiaryPrintShell title="جدول التوقيت" landscape settings={settings} onSaveSettings={saveSettings} onClose={() => setPrinting(false)}>
          <div style={{ fontSize: "11pt" }}>
            <div style={{ textAlign: "center", fontWeight: 700, fontSize: "15pt", margin: "2mm 0 4mm" }}>جدول التوقيت الأسبوعي</div>
            <table>
              <thead>
                <tr>
                  <th style={{ width: "13%" }}>التوقيت</th>
                  {DAYS.map((d) => (
                    <th key={d}>{dayName(d)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map((p) => (
                  <tr key={p}>
                    <td style={{ textAlign: "center", fontWeight: 700 }}>{p}</td>
                    {DAYS.map((d) => {
                      const x = slotAt(tt, d, p);
                      return (
                        <td key={d} style={{ textAlign: "center", fontWeight: 700, height: "11mm" }}>
                          {x ? (x.kind === "remedial" ? "استدراك" : `${x.className}${x.kind === "tafwij" ? " (تفويج)" : ""}`) : ""}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: "4mm", fontWeight: 700 }}>
              {load.map((l) => `${l.className}: ${l.total} سا${l.tafwij ? ` (${TIMETABLE_KIND_LABELS.tafwij} ${l.tafwij})` : ""}`).join("   •   ")}
              {"   —   المجموع: "}
              {load.reduce((a, l) => a + l.total, 0)} سا
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginTop: "8mm" }}>
              <span>إمضاء الأستاذ(ة):</span>
              <span>إمضاء المدير(ة):</span>
            </div>
          </div>
        </DiaryPrintShell>
      )}
    </main>
  );
}
