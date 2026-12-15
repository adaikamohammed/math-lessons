"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Plus, Printer, Save, Trash2, X } from "lucide-react";
import { addDays, longArabicDate, parseYmd, ymd } from "@/lib/diary";
import { ARABIC_MONTH_NAMES } from "@/lib/progression";
import { SESSIONS } from "@/lib/internship";
import { checkStart, missingSessions } from "@/lib/timetable";
import { countdown } from "@/lib/announcements";
import {
  DAYS_LABELS,
  EVENT_KIND_LABELS,
  HOLIDAYS_PRESET_2026,
  PERIOD_KIND_LABELS,
  TRAINING_PRESET_2026,
  buildDayMap,
  emptyCalendar,
  findConflicts,
  monthGrid,
  noTeachingBreaks,
  schoolYearMonths,
  schoolYearOf,
  trainingStats,
  type CalEvent,
  type CalPeriod,
  type DayItem,
  type EventKind,
  type LayerKind,
  type OrgCalendar,
  type PeriodDays,
  type PeriodKind,
} from "@/lib/calendar";
import type { Announcement } from "@/lib/types";
import type { RemedialSession } from "@/lib/remedial";
import { DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import DiaryPrintShell from "@/components/diary/DiaryPrintShell";
import { GradeReminder } from "@/components/admin/GradeReminder";

const LAYERS: { kind: LayerKind; label: string; dot: string }[] = [
  { kind: "training", label: "تكوين", dot: "bg-teal-700" },
  { kind: "exam", label: "امتحان التكوين", dot: "bg-red-600" },
  { kind: "holiday", label: "عطلة", dot: "bg-slate-300" },
  { kind: "test", label: "فروض واختبارات", dot: "bg-indigo-600" },
  { kind: "remedial", label: "معالجة", dot: "bg-cyan-500" },
  { kind: "mentoring", label: "مرافقة", dot: "bg-purple-600" },
  { kind: "event", label: "مواعيدي", dot: "bg-pink-500" },
  { kind: "missing", label: "حصص غير مدوّنة", dot: "bg-orange-500" },
  { kind: "absence", label: "غياب", dot: "bg-rose-700" },
];
const DOT = Object.fromEntries(LAYERS.map((l) => [l.kind, l.dot])) as Record<LayerKind, string>;
const WEEK_HEAD = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];
const monthName = (m: string) => `${ARABIC_MONTH_NAMES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const short = (d: string) => `${parseYmd(d).getDate()} ${ARABIC_MONTH_NAMES[parseYmd(d).getMonth()]}`;
const newId = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export default function CalendarPage() {
  const { entries, progression, timetable, internship, calendar, settings, status, saving, toast, saveCalendar, saveSettings, notify } = useDiary();
  const [today, setToday] = useState("");
  const [draft, setDraft] = useState<OrgCalendar | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<LayerKind>>(new Set());
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [remedial, setRemedial] = useState<RemedialSession[]>([]);
  const [printing, setPrinting] = useState(false);
  const [newEvent, setNewEvent] = useState<{ title: string; kind: EventKind; time: string }>({ title: "", kind: "meeting", time: "" });

  useEffect(() => {
    setToday(ymd(new Date()));
    fetch("/api/announcements?all=true", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.announcements && setAnnouncements(d.announcements))
      .catch(() => {});
    fetch("/api/admin/remedial", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.sessions && setRemedial(d.sessions))
      .catch(() => {});
  }, []);

  const cal: OrgCalendar = draft || calendar || emptyCalendar();
  const dirty = Boolean(draft);
  const update = (p: Partial<OrgCalendar>) => setDraft({ ...cal, ...p });

  const year = today ? schoolYearOf(today) : 2026;
  const months = schoolYearMonths(year);
  const range = { from: `${months[0]}-01`, to: `${months[months.length - 1]}-31` };

  const breaks = useMemo(() => progression.flatMap((p) => p.breaks || []), [progression]);

  const sources = useMemo(() => {
    const perDay = [0, 0, 0, 0, 0];
    for (const x of timetable?.slots || []) if (x.kind !== "remedial") perDay[x.day]++;
    const tests = announcements
      .filter((a) => (a.category === "test" || a.category === "remedial") && a.eventDate)
      .map((a) => ({ date: a.eventDate!, title: a.title, time: a.eventTime, classes: a.classes, kind: a.category as "test" | "remedial" }));
    // حصص معالجة مسجلة في قائمة الحضور ولا يقابلها إعلان في اليوم نفسه
    for (const r of remedial)
      if (!tests.some((t) => t.kind === "remedial" && t.date === r.date))
        tests.push({ date: r.date, title: `حصة معالجة${r.topic ? ` — ${r.topic}` : ""} (حضر ${r.present.length})`, time: r.time, classes: r.classes, kind: "remedial" });
    const mentoring = (internship?.sessions || [])
      .map((s) => ({ date: s.date || s.altDate || s.proposedDate || "", title: `مرافقة — الحصة ${s.n}: ${SESSIONS.find((d) => d.n === s.n)?.title || ""}`, done: s.done || !!s.date }))
      .filter((m) => m.date);
    const missing: Record<string, number> = {};
    if (timetable && today) {
      for (const m of missingSessions(timetable, entries, checkStart(timetable, entries, today), addDays(today, -1), [...breaks, ...noTeachingBreaks(cal)]))
        missing[m.date] = (missing[m.date] || 0) + 1;
    }
    return { calendar: cal, breaks, sessionsPerWeekday: timetable ? perDay : undefined, tests, mentoring, missing };
  }, [cal, breaks, timetable, announcements, remedial, internship, entries, today]);

  const dayMap = useMemo(() => buildDayMap(sources, range.from, range.to), [sources, range.from, range.to]);
  const conflicts = useMemo(() => (today ? findConflicts(dayMap).filter((c) => c.date >= addDays(today, -30)) : []), [dayMap, today]);
  const stats = useMemo(() => trainingStats(cal, today || "2026-09-01"), [cal, today]);
  const agenda = useMemo(() => {
    if (!today) return [];
    const out: { date: string; items: DayItem[] }[] = [];
    for (let d = today; d <= addDays(today, 13); d = addDays(d, 1)) {
      const items = (dayMap.get(d) || []).filter((i) => i.kind !== "teaching" && i.kind !== "holiday" && i.kind !== "training");
      if (items.length) out.push({ date: d, items });
    }
    return out;
  }, [dayMap, today]);
  // أيام التكوين في الأسبوعين القادمين: سطر واحد بدل تكرارها
  const trainingSoon = useMemo(() => {
    if (!today) return [];
    const out: string[] = [];
    for (let d = today; d <= addDays(today, 13); d = addDays(d, 1)) if ((dayMap.get(d) || []).some((i) => i.kind === "training")) out.push(d);
    return out;
  }, [dayMap, today]);

  if (status !== "ready") {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status} />
      </main>
    );
  }

  const hasTraining = cal.periods.some((p) => p.kind === "training");
  const hasHolidays = cal.periods.some((p) => p.kind === "holiday");
  const loadPreset = (list: CalPeriod[], what: string) => {
    const ids = new Set(list.map((p) => p.id));
    update({ periods: [...cal.periods.filter((p) => !ids.has(p.id)), ...list] });
    notify(true, `أُضيفت ${what}: راجعها ثم اضغط «حفظ»`);
  };

  const doSave = async () => {
    await saveCalendar(cal);
    setDraft(null);
  };

  const cellStyle = (date: string) => {
    const items = (dayMap.get(date) || []).filter((i) => !hidden.has(i.kind));
    const has = (k: LayerKind) => items.some((i) => i.kind === k);
    const training = cal.periods.find((p) => p.kind === "training" && items.some((i) => i.kind === "training" && i.title === p.title));
    if (has("exam")) return "bg-red-600 text-white font-black";
    if (has("absence")) return "bg-white text-rose-700 font-black ring-2 ring-rose-600";
    if (has("training")) return training?.days === "saturday" ? "bg-amber-500 text-white font-black" : "bg-teal-700 text-white font-black";
    if (has("holiday")) return "bg-slate-100 text-slate-400";
    return "text-slate-700";
  };

  const dots = (date: string) =>
    [...new Set((dayMap.get(date) || []).map((i) => i.kind))].filter((k) => !hidden.has(k) && ["test", "remedial", "mentoring", "event", "missing"].includes(k));

  const Month = ({ m, compact }: { m: string; compact?: boolean }) => {
    const n = stats.byMonth.find((x) => x.month === m)?.days || 0;
    return (
      <div className={compact ? "" : "rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xs"} style={compact ? { border: "0.6pt solid #cbd5e1", borderRadius: "3mm", padding: "1.5mm" } : undefined}>
        <div className="mb-1 flex items-center justify-between">
          <span className={`font-black text-slate-800 ${compact ? "text-[9pt]" : "text-sm"}`}>{monthName(m)}</span>
          {hasTraining && (
            <span className={`rounded-full px-2 py-0.5 font-black ${compact ? "text-[7pt]" : "text-[10px]"} ${n ? "bg-teal-50 text-teal-800" : "bg-slate-100 text-slate-400"}`}>
              {n ? `${n} يوم` : "لا تكوين"}
            </span>
          )}
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {WEEK_HEAD.map((w) => (
            <span key={w} className={`font-bold text-slate-400 ${compact ? "text-[6pt]" : "text-[9px]"}`}>
              {w}
            </span>
          ))}
          {monthGrid(m).map((d, i) =>
            d ? (
              <button
                key={d}
                type="button"
                onClick={() => setSelected(d)}
                className={`relative rounded-md ${compact ? "py-0 text-[7.5pt]" : "py-1 text-xs"} ${cellStyle(d)} ${d === today ? "outline-2 outline-offset-1 outline-slate-900" : ""} ${parseYmd(d).getDay() === 5 && !cellStyle(d).includes("bg-") ? "text-slate-300" : ""}`}
              >
                {parseYmd(d).getDate()}
                {!compact && dots(d).length > 0 && (
                  <span className="absolute inset-x-0 -bottom-0.5 flex justify-center gap-0.5">
                    {dots(d).map((k) => (
                      <span key={k} className={`h-1.5 w-1.5 rounded-full ${DOT[k]}`} />
                    ))}
                  </span>
                )}
              </button>
            ) : (
              <span key={`x${i}`} />
            )
          )}
        </div>
      </div>
    );
  };

  const sel = selected ? (dayMap.get(selected) || []) : [];
  const selTraining = selected ? sel.some((i) => i.kind === "training") : false;
  const selAbsence = selected ? cal.absences.find((a) => a.date === selected) : undefined;

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-teal-50/40 to-white pb-24 text-gray-900">
      <Toast toast={toast} />
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">📆 الرزنامة التنظيمية {year} – {year + 1}</h1>
              <p className="text-[11px] font-medium text-gray-500">التكوين، العطل، الفروض، المعالجة، المرافقة ومواعيدك — في تقويم واحد يُبنى آلياً، مع كشف التعارضات.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href="/admin/diary/timetable" className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50">
              <CalendarDays className="h-4 w-4" />
              جدول التوقيت
            </Link>
            <button type="button" onClick={() => setPrinting(true)} className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50">
              <Printer className="h-4 w-4" />
              طباعة
            </button>
            <button type="button" disabled={!dirty || saving} onClick={doSave} className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-50">
              <Save className="h-4 w-4" />
              حفظ
            </button>
          </div>
        </div>

        {(!hasTraining || !hasHolidays) && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-900">
            <span>ابدأ بتحميل الجاهز ثم راجعه واحفظ:</span>
            {!hasTraining && (
              <button type="button" onClick={() => loadPreset(TRAINING_PRESET_2026, "رزنامة التكوين")} className="rounded-lg bg-teal-700 px-3 py-1.5 font-black text-white hover:bg-teal-800">
                🎓 رزنامة التكوين 2026-2027 (الوادي)
              </button>
            )}
            {!hasHolidays && (
              <button type="button" onClick={() => loadPreset(HOLIDAYS_PRESET_2026, "العطل والأعياد")} className="rounded-lg bg-slate-700 px-3 py-1.5 font-black text-white hover:bg-slate-800">
                🏖️ العطل والأعياد 2026-2027
              </button>
            )}
          </div>
        )}
        <GradeReminder />
        {dirty && <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-black text-sky-900">تعديلات غير محفوظة — اضغط «حفظ».</div>}

        {hasTraining && (
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            <Card big={`${stats.totalDays} يوم`} small="مجموع أيام التكوين" />
            <Card big={`${stats.totalHours} ساعة`} small="الحجم الساعي" />
            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
              <div className="text-lg font-black text-slate-900">
                {stats.doneDays} <span className="text-xs text-slate-400">/ {stats.totalDays}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-teal-600" style={{ width: `${(stats.doneDays / Math.max(1, stats.totalDays)) * 100}%` }} />
              </div>
              <div className="mt-1 text-[10px] font-bold text-slate-500">
                أيام حضرتها{stats.absentDays ? ` • ${stats.absentDays} غياب` : ""}
              </div>
            </div>
            <Card
              big={stats.next ? countdown(stats.next.date, today) : "—"}
              small={stats.next ? `التكوين القادم: ${longArabicDate(stats.next.date)} • ${stats.next.period.time || ""}` : "انتهى التكوين"}
              tone="teal"
            />
            <Card
              big={stats.exam ? `${parseYmd(stats.exam.from).getDate()} – ${short(stats.exam.to)}` : "—"}
              small={stats.exam ? `الامتحان النهائي ومناقشة المذكرة • ${countdown(stats.exam.from, today)}` : ""}
              tone="red"
            />
          </div>
        )}

        <div className="grid gap-3 lg:grid-cols-3">
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs lg:col-span-2">
            <h2 className="text-sm font-black">🗓️ الأسبوعان القادمان</h2>
            {trainingSoon.length > 0 && (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-2 text-xs font-bold text-teal-900">
                🎓 تكوين في {trainingSoon.length} {trainingSoon.length > 2 ? "أيام" : "يوم"}:{" "}
                <span className="font-black">{trainingSoon.map((d) => parseYmd(d).getDate()).join("، ")}</span> {ARABIC_MONTH_NAMES[parseYmd(trainingSoon[0]).getMonth()]}
                {stats.next?.period.time && <span> • {stats.next.period.time}</span>}
                {stats.next?.period.place && <span className="block text-[10px] text-teal-700">{stats.next.period.place}</span>}
              </div>
            )}
            {!agenda.length && !trainingSoon.length && <p className="text-xs font-bold text-slate-500">لا مواعيد في الأيام الـ14 القادمة.</p>}
            {agenda.map((a) => (
              <button key={a.date} type="button" onClick={() => setSelected(a.date)} className="flex w-full flex-wrap items-start gap-2 rounded-xl border border-slate-100 p-2 text-right hover:bg-slate-50">
                <span className="w-28 shrink-0 text-xs font-black text-slate-800">
                  {longArabicDate(a.date).split(" ").slice(0, 3).join(" ")}
                  <span className="block text-[10px] font-bold text-slate-400">{countdown(a.date, today)}</span>
                </span>
                <span className="flex flex-1 flex-col gap-1">
                  {a.items.map((i, k) => (
                    <span key={k} className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[i.kind]}`} />
                      {i.title}
                      {i.time && <span className="text-slate-400">• {i.time}</span>}
                      {i.detail && <span className="text-[10px] text-slate-400">— {i.detail}</span>}
                    </span>
                  ))}
                </span>
              </button>
            ))}
          </section>
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
            <h2 className="text-sm font-black">{conflicts.length ? "⚠️ تنبيهات وتعارضات" : "✅ لا تعارضات"}</h2>
            {!conflicts.length && <p className="text-xs font-bold text-slate-500">لا يوجد تكوين يتعارض مع حصصك، ولا فرض في عطلة أو يوم تكوين.</p>}
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {conflicts.map((c, i) => (
                <button key={i} type="button" onClick={() => setSelected(c.date)} className="block w-full rounded-lg bg-amber-50 px-2 py-1.5 text-right text-xs font-bold text-amber-900 hover:bg-amber-100">
                  <span className="font-black">{short(c.date)}:</span> {c.text}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {LAYERS.map((l) => (
            <button
              key={l.kind}
              type="button"
              onClick={() => setHidden((h) => (h.has(l.kind) ? new Set([...h].filter((x) => x !== l.kind)) : new Set([...h, l.kind])))}
              className={`flex items-center gap-1 rounded-full border px-2 py-1 font-black ${hidden.has(l.kind) ? "border-slate-200 bg-white text-slate-300" : "border-slate-300 bg-white text-slate-700"}`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${l.dot} ${hidden.has(l.kind) ? "opacity-30" : ""}`} />
              {l.label}
            </button>
          ))}
          <span className="flex items-center gap-1 rounded-full border border-amber-300 bg-white px-2 py-1 font-black text-amber-700">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> تكوين يوم السبت
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {months.map((m) => (
            <Month key={m} m={m} />
          ))}
        </div>

        <details className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
          <summary className="cursor-pointer text-sm font-black">📋 الفترات (تكوين، عطل، امتحانات) — {cal.periods.length}</summary>
          <div className="mt-3 space-y-2">
            {[...cal.periods].sort((a, b) => a.from.localeCompare(b.from)).map((p) => (
              <PeriodRow
                key={p.id}
                p={p}
                onChange={(q) => update({ periods: cal.periods.map((x) => (x.id === p.id ? q : x)) })}
                onDelete={() => update({ periods: cal.periods.filter((x) => x.id !== p.id) })}
              />
            ))}
            <button
              type="button"
              onClick={() => update({ periods: [...cal.periods, { id: newId("p"), title: "فترة جديدة", kind: "other", from: today, to: today, days: "all" }] })}
              className="flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2 py-1 text-xs font-black text-slate-600 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" /> فترة
            </button>
          </div>
        </details>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-3 sm:items-center" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
          <div className="w-full max-w-md space-y-3 rounded-3xl bg-white p-4 shadow-2xl" dir="rtl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">{longArabicDate(selected)}</h3>
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg p-1 hover:bg-slate-100" aria-label="إغلاق">
                <X className="h-4 w-4" />
              </button>
            </div>
            {!sel.length && <p className="text-xs font-bold text-slate-500">لا شيء في هذا اليوم.</p>}
            <ul className="space-y-1.5">
              {sel.map((i, k) => (
                <li key={k} className="flex items-start gap-2 text-xs font-bold text-slate-700">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${DOT[i.kind] || "bg-emerald-500"}`} />
                  <span>
                    {i.title}
                    {i.time && <span className="text-slate-400"> • {i.time}</span>}
                    {i.detail && <span className="block text-[10px] text-slate-400">{i.detail}</span>}
                  </span>
                </li>
              ))}
            </ul>
            {cal.events.filter((e) => e.date === selected).map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-lg bg-pink-50 px-2 py-1 text-xs font-bold">
                <span>{e.title}</span>
                <button type="button" onClick={() => update({ events: cal.events.filter((x) => x.id !== e.id) })} className="text-rose-600" aria-label="حذف">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {selTraining && (
              <div className="space-y-1.5 rounded-xl border border-teal-200 bg-teal-50 p-2 text-xs font-bold text-teal-900">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={!!selAbsence}
                    onChange={(e) =>
                      update({ absences: e.target.checked ? [...cal.absences, { date: selected }] : cal.absences.filter((a) => a.date !== selected) })
                    }
                    className="h-4 w-4 accent-rose-600"
                  />
                  غبت عن هذا اليوم التكويني
                </label>
                {selAbsence && (
                  <>
                    <input
                      value={selAbsence.reason || ""}
                      placeholder="السبب (مثلاً: شهادة طبية)"
                      onChange={(e) => update({ absences: cal.absences.map((a) => (a.date === selected ? { ...a, reason: e.target.value } : a)) })}
                      className="w-full rounded-lg border border-teal-200 bg-white px-2 py-1"
                    />
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={!!selAbsence.excuseSubmitted}
                        onChange={(e) => update({ absences: cal.absences.map((a) => (a.date === selected ? { ...a, excuseSubmitted: e.target.checked } : a)) })}
                        className="h-4 w-4 accent-teal-700"
                      />
                      قدّمت الاعتذار المكتوب واحتفظت بنسخة مؤشر عليها
                    </label>
                  </>
                )}
              </div>
            )}
            <div className="space-y-1.5 border-t border-slate-100 pt-2">
              <span className="text-[11px] font-black text-slate-600">+ موعد في هذا اليوم</span>
              <div className="flex flex-wrap gap-1.5">
                <input value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} placeholder="مثلاً: مجلس القسم 1م1" className="min-w-40 flex-1 rounded-lg border border-slate-200 px-2 py-1 text-xs" />
                <select value={newEvent.kind} onChange={(e) => setNewEvent({ ...newEvent, kind: e.target.value as EventKind })} className="rounded-lg border border-slate-200 px-1 py-1 text-xs">
                  {Object.entries(EVENT_KIND_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <input type="time" value={newEvent.time} onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })} className="rounded-lg border border-slate-200 px-1 py-1 text-xs" />
                <button
                  type="button"
                  disabled={!newEvent.title.trim()}
                  onClick={() => {
                    const ev: CalEvent = { id: newId("e"), date: selected, title: newEvent.title.trim(), kind: newEvent.kind, ...(newEvent.time ? { time: newEvent.time } : {}) };
                    update({ events: [...cal.events, ev] });
                    setNewEvent({ title: "", kind: "meeting", time: "" });
                  }}
                  className="rounded-lg bg-pink-600 px-3 py-1 text-xs font-black text-white disabled:opacity-40"
                >
                  إضافة
                </button>
              </div>
            </div>
            {dirty && (
              <button type="button" onClick={doSave} disabled={saving} className="w-full rounded-xl bg-emerald-700 py-2 text-xs font-black text-white disabled:opacity-50">
                حفظ التعديلات
              </button>
            )}
          </div>
        </div>
      )}

      {printing && (
        <DiaryPrintShell title="الرزنامة التنظيمية" landscape settings={settings} onSaveSettings={saveSettings} onClose={() => setPrinting(false)}>
          <div style={{ fontSize: "8pt" }}>
            <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", margin: "0 0 2mm" }}>
              {hasTraining ? "رزنامة التكوين البيداغوجي التحضيري والمواعيد" : "الرزنامة التنظيمية"} {year} – {year + 1}
            </div>
            <div style={{ display: "flex", gap: "3mm", justifyContent: "center", marginBottom: "2mm", fontWeight: 700 }}>
              <span>■ تكوين كل الأيام (عدا الجمعة)</span>
              <span style={{ color: "#f59e0b" }}>■ تكوين يوم السبت فقط</span>
              <span style={{ color: "#dc2626" }}>■ امتحان نهاية التكوين</span>
              <span style={{ color: "#94a3b8" }}>■ عطلة</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "2mm" }}>
              {months.map((m) => (
                <Month key={m} m={m} compact />
              ))}
            </div>
            {hasTraining && (
              <div style={{ display: "flex", justifyContent: "space-around", marginTop: "2mm", fontWeight: 700, fontSize: "9pt" }}>
                <span>مجموع أيام التكوين: {stats.totalDays} يوم</span>
                <span>الحجم الساعي: {stats.totalHours} ساعة</span>
                {stats.firstDay && <span>بداية التكوين: {longArabicDate(stats.firstDay)}</span>}
                {stats.exam && <span>الامتحان النهائي: {short(stats.exam.from)} – {short(stats.exam.to)}</span>}
              </div>
            )}
          </div>
        </DiaryPrintShell>
      )}
    </main>
  );
}

function Card({ big, small, tone }: { big: string; small: string; tone?: "teal" | "red" }) {
  const c = tone === "teal" ? "border-teal-200 bg-teal-50 text-teal-900" : tone === "red" ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-white text-slate-900";
  return (
    <div className={`rounded-2xl border p-3 shadow-2xs ${c}`}>
      <div className="text-lg font-black">{big}</div>
      <div className="text-[10px] font-bold opacity-70">{small}</div>
    </div>
  );
}

function PeriodRow({ p, onChange, onDelete }: { p: CalPeriod; onChange: (p: CalPeriod) => void; onDelete: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-2 text-xs">
      <select value={p.kind} onChange={(e) => onChange({ ...p, kind: e.target.value as PeriodKind })} className="rounded-lg border border-slate-200 px-1 py-1 font-black">
        {Object.entries(PERIOD_KIND_LABELS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <input value={p.title} onChange={(e) => onChange({ ...p, title: e.target.value })} className="min-w-48 flex-1 rounded-lg border border-slate-200 px-2 py-1 font-bold" />
      <input type="date" value={p.from} onChange={(e) => onChange({ ...p, from: e.target.value })} className="rounded-lg border border-slate-200 px-1 py-1" />
      ←
      <input type="date" value={p.to} onChange={(e) => onChange({ ...p, to: e.target.value })} className="rounded-lg border border-slate-200 px-1 py-1" />
      <select value={p.days} onChange={(e) => onChange({ ...p, days: e.target.value as PeriodDays })} className="rounded-lg border border-slate-200 px-1 py-1">
        {Object.entries(DAYS_LABELS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <button type="button" onClick={onDelete} className="rounded-lg p-1 text-rose-600 hover:bg-rose-50" aria-label="حذف">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
