"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Filter,
  ListChecks,
  NotebookPen,
  Printer,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_CLASSES,
  MORNING_SLOTS,
  addDays,
  afternoonSlots,
  copyWeek,
  dayNameOf,
  longArabicDate,
  newEntryId,
  periodStart,
  schoolWeek,
  sortClasses,
  timeToMinutes,
  ymd,
  type Slot,
} from "@/lib/diary";
import type { WeeklyDiaryEntry } from "@/lib/types";
import { DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import { ProgressChip } from "@/components/diary/ProgressBadges";
import { classesOfLevel, compareClass, flatten } from "@/lib/progression";
import { fillWeek, missingSessions } from "@/lib/timetable";
import { noTeachingBreaks } from "@/lib/calendar";
import { levelOfClass } from "@/lib/diary";
import EntryEditor from "@/components/diary/EntryEditor";
import WeeklyGrid, { WeeklyPrintTable, type Orientation } from "@/components/diary/WeeklyGrid";
import DiaryPrintShell, { SignatureRow } from "@/components/diary/DiaryPrintShell";

const ORIENTATION_KEY = "math_weekly_diary_orientation";

// الحقول التي نأخذها من ملف جسور (لا شيء عن التلاميذ)
const JUSOOR_FIELDS = [
  "id", "date", "periodTime", "className", "lessonTitle", "section", "field", "sessionType",
  "lessonNoteNumber", "homework", "notes", "stages", "objectives", "activities", "createdAt",
];

function pickJusoorEntries(json: unknown): Record<string, unknown>[] {
  const list = Array.isArray(json)
    ? json
    : json && typeof json === "object" && Array.isArray((json as { diaryEntries?: unknown }).diaryEntries)
    ? (json as { diaryEntries: unknown[] }).diaryEntries
    : [];
  return list
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x) => Object.fromEntries(JUSOOR_FIELDS.filter((k) => k in x).map((k) => [k, x[k]])));
}

export default function WeeklyDiaryPage() {
  const diary = useDiary();
  const { entries, lessons, settings, progression, timetable, calendar, status, saving, toast, save, saveSettings, importJusoor, notify } = diary;

  const [today, setToday] = useState("");
  const [refDate, setRefDate] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [orientation, setOrientation] = useState<Orientation>("days-as-cols");
  const [editing, setEditing] = useState<{ entry: WeeklyDiaryEntry; isNew: boolean; dup?: boolean } | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showPrint, setShowPrint] = useState(false);

  useEffect(() => {
    const t = ymd(new Date());
    setToday(t);
    const q = new URLSearchParams(window.location.search).get("date");
    setRefDate(q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : t);
    try {
      const o = localStorage.getItem(ORIENTATION_KEY);
      if (o === "days-as-rows" || o === "days-as-cols") setOrientation(o);
    } catch {}
  }, []);

  const changeOrientation = (o: Orientation) => {
    setOrientation(o);
    try {
      localStorage.setItem(ORIENTATION_KEY, o);
    } catch {}
  };

  const week = useMemo(() => schoolWeek(refDate || ymd(new Date())), [refDate]);

  const classes = useMemo(() => sortClasses([...DEFAULT_CLASSES, ...entries.map((e) => e.className)]), [entries]);

  const byDate = useMemo(() => {
    const map: Record<string, WeeklyDiaryEntry[]> = {};
    for (const d of week.days) map[d.dateStr] = [];
    for (const e of entries) {
      if (!map[e.date]) continue;
      if (classFilter !== "all" && e.className !== classFilter) continue;
      map[e.date].push(e);
    }
    return map;
  }, [entries, week, classFilter]);

  // أين وصل كل فوج مقارنة بالتدرج السنوي (إن كان مُدخلاً)
  const progressSummary = useMemo(
    () =>
      today
        ? progression
            .filter((p) => flatten(p).length > 0)
            .flatMap((p) => classesOfLevel(entries, p.level).map((c) => compareClass(p, entries, c, today)))
        : [],
    [progression, entries, today]
  );

  const slots = useMemo<Slot[]>(() => [...MORNING_SLOTS, ...afternoonSlots(entries)], [entries]);
  const weekCount = Object.values(byDate).reduce((n, l) => n + l.length, 0);
  // من جدول التوقيت: حصص هذا الأسبوع (حتى اليوم) غير المدوّنة
  const ttBreaks = useMemo(() => [...progression.flatMap((p) => p.breaks || []), ...noTeachingBreaks(calendar)], [progression, calendar]);
  const weekMissing = useMemo(() => {
    if (!timetable || !today) return [];
    const to = week.thursday < today ? week.thursday : today;
    return to < week.sunday ? [] : missingSessions(timetable, entries, week.sunday, to, ttBreaks);
  }, [timetable, entries, week, today, ttBreaks]);

  const handleFillFromTimetable = () => {
    if (!timetable) return notify(false, "أدخل جدول التوقيت أولاً");
    const titleFor = (c: string) => {
      const plan = progression.find((p) => p.level === levelOfClass(c));
      return plan && flatten(plan).length ? compareClass(plan, entries, c, week.sunday).reached?.title : undefined;
    };
    const fresh = fillWeek(timetable, entries, week.sunday, titleFor, ttBreaks);
    if (!fresh.length) return notify(false, "كل خانات هذا الأسبوع مشغولة أو عطلة");
    if (!window.confirm(`إنشاء ${fresh.length} حصة من جدول التوقيت في الخانات الفارغة؟ العناوين مقترحة من آخر مورد في التدرج، فعدّلها بعد ذلك.`)) return;
    save(fresh, [], `أُنشئت ${fresh.length} حصة ✅ عدّل عناوينها`);
  };

  const lastWeekCount = useMemo(
    () => entries.filter((e) => e.date >= addDays(week.sunday, -7) && e.date <= addDays(week.sunday, -3)).length,
    [entries, week]
  );

  // الفوج الذي يُدرَّس عادة في هذا اليوم وهذه الساعة (آخر مرة خلال 4 أسابيع)
  const usualClass = (date: string, s: Slot) => {
    const start = timeToMinutes(s.start);
    const day = dayNameOf(date);
    const hit = [...entries]
      .filter((e) => e.date < week.sunday && e.date >= addDays(week.sunday, -28) && dayNameOf(e.date) === day && periodStart(e.periodTime) === start)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    return hit?.className;
  };

  const openNew = (date: string, s: Slot) => {
    const cls = (classFilter !== "all" && classFilter) || usualClass(date, s) || classes[0];
    setEditing({
      isNew: true,
      entry: { id: newEntryId(), date, periodTime: s.label, className: cls, lessonTitle: "", createdAt: new Date().toISOString() },
    });
  };

  const handleCopyLastWeek = () => {
    const copies = copyWeek(entries, addDays(week.sunday, -7), week.sunday);
    if (copies.length === 0) {
      notify(false, lastWeekCount ? "كل خانات هذا الأسبوع مشغولة مسبقاً" : "لا توجد حصص في الأسبوع الماضي");
      return;
    }
    if (!window.confirm(`نسخ ${copies.length} حصة من الأسبوع الماضي إلى هذا الأسبوع؟ (الخانات المشغولة لا تُمس، ثم عدّل العناوين)`)) return;
    save(copies, [], `تم نسخ ${copies.length} حصة ✅`);
  };

  if (status !== "ready") {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status} />
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-gray-50 to-white pb-20 text-gray-900">
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-5">
        {/* ─── الترويسة ─── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="flex items-center gap-2 text-lg font-black">
                <CalendarDays className="h-5 w-5 text-emerald-700" />
                المخطط الأسبوعي للدفتر اليومي
              </h1>
              <p className="text-[11px] font-medium text-gray-500">
                تُدوَّن الحصص هنا مرة واحدة، ومنها يُبنى الدفتر اليومي. {saving && <span className="text-emerald-700">جاري الحفظ…</span>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/admin/diary/daily?date=${week.days.some((d) => d.dateStr === today) ? today : week.sunday}`}
              className="flex items-center gap-1.5 rounded-xl bg-sky-700 px-3 py-2 text-xs font-black text-white hover:bg-sky-800"
            >
              <NotebookPen className="h-4 w-4" />
              الدفتر اليومي
            </Link>
            <Link
              href="/admin/diary/progression"
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              <ListChecks className="h-4 w-4" />
              التدرج السنوي
            </Link>
            <Link
              href="/admin/diary/monthly"
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              <CalendarDays className="h-4 w-4" />
              الشهري
            </Link>
            <Link
              href="/admin/diary/textbook"
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              📘 دفتر النصوص
            </Link>
            <Link
              href="/admin/diary/readiness"
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              ✅ جاهزية الملف
            </Link>
            <Link
              href="/admin/diary/timetable"
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              🕘 جدول التوقيت
            </Link>
            <Link
              href="/admin/diary/calendar"
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              📆 الرزنامة
            </Link>
            <button
              type="button"
              onClick={handleFillFromTimetable}
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
              title="ينشئ حصص الأسبوع من جدول التوقيت في الخانات الفارغة"
            >
              🕘 ملء من الجدول
            </button>
            <button
              type="button"
              onClick={handleCopyLastWeek}
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
              title="ينسخ حصص الأسبوع الماضي إلى الخانات الفارغة"
            >
              <ClipboardCopy className="h-4 w-4" />
              نسخ الأسبوع الماضي {lastWeekCount > 0 && <span className="text-gray-400">({lastWeekCount})</span>}
            </button>
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              <Upload className="h-4 w-4" />
              استيراد من جسور
            </button>
            <button
              type="button"
              onClick={() => setShowPrint(true)}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800"
            >
              <Printer className="h-4 w-4" />
              طباعة
            </button>
          </div>
        </div>

        {/* ─── شريط الأسبوع والتحكم ─── */}
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-gray-500">نطاق الأسبوع:</span>
              <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 font-black text-emerald-900">
                من {longArabicDate(week.sunday)} إلى {longArabicDate(week.thursday)}
              </span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setRefDate(addDays(week.sunday, -7))} className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50" aria-label="الأسبوع السابق" title="الأسبوع السابق">
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setRefDate(today)} className="rounded-lg border border-gray-200 px-2 py-1 font-black text-gray-700 hover:bg-gray-50">
                  الأسبوع الحالي
                </button>
                <button type="button" onClick={() => setRefDate(addDays(week.sunday, 7))} className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50" aria-label="الأسبوع التالي" title="الأسبوع التالي">
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-gray-600">شكل الجدول:</span>
              <div className="flex rounded-xl border border-gray-200 bg-gray-50 p-0.5">
                {(
                  [
                    ["days-as-rows", "▤ الأيام صفوف"],
                    ["days-as-cols", "▥ الأيام أعمدة"],
                  ] as const
                ).map(([o, t]) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => changeOrientation(o)}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1 font-black ${orientation === o ? "bg-white text-emerald-800 shadow-2xs" : "text-gray-500"}`}
                  >
                    {t}
                    {orientation === o && <Check className="h-3 w-3 text-emerald-600" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <label className="flex items-center gap-2">
              <span className="text-[11px] text-gray-500">الانتقال لتاريخ:</span>
              <input
                type="date"
                value={refDate}
                onChange={(e) => e.target.value && setRefDate(e.target.value)}
                className="rounded-lg border border-gray-300 px-2 py-1 font-mono"
              />
            </label>
            <label className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-gray-500" />
              <span className="font-bold text-gray-600">الفوج:</span>
              <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="rounded-lg border border-gray-300 px-2 py-1 font-black">
                <option value="all">كل الأفواج ({weekCount})</option>
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {weekMissing.length > 0 && (
          <Link
            href="/admin/diary/timetable"
            className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            ⚠️ {weekMissing.length} حصة في جدول التوقيت لم تُدوَّن هذا الأسبوع:
            {weekMissing.slice(0, 6).map((x) => (
              <span key={x.date + x.periodTime} className="font-black">
                {dayNameOf(x.date)} {x.periodTime.slice(0, 5)} {x.className}
              </span>
            ))}
            {weekMissing.length > 6 && <span>…</span>}
          </Link>
        )}

        {progressSummary.length > 0 && (
          <Link
            href="/admin/diary/progression"
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-xs shadow-2xs hover:border-sky-300"
          >
            <span className="font-black text-gray-700">🗺️ التدرج السنوي:</span>
            {progressSummary.map((p) => (
              <ProgressChip key={p.className} p={p} compact />
            ))}
          </Link>
        )}

        {/* ─── الجدول ─── */}
        <div className="overflow-x-auto rounded-2xl border border-gray-300 bg-white shadow-2xs">
          <WeeklyGrid
            week={week}
            slots={slots}
            byDate={byDate}
            orientation={orientation}
            today={today}
            onAdd={openNew}
            onEdit={(e) => setEditing({ entry: e, isNew: false })}
            onDuplicate={(e) => setEditing({ entry: e, isNew: false, dup: true })}
            onDelete={(e) => {
              if (window.confirm(`حذف حصة ${e.className}: ${e.lessonTitle}؟`)) save([], [e.id], "تم الحذف 🗑️");
            }}
          />
        </div>
        <p className="text-[11px] text-gray-500">
          💡 انقر خانة فارغة لإضافة حصة (يُقترح الفوج المعتاد في تلك الساعة). من نافذة الحصة يمكن تكرارها لأفواج أخرى دفعة واحدة. Ctrl+Enter للحفظ.
        </p>
      </div>

      {editing && (
        <EntryEditor
          key={editing.entry.id}
          initial={editing.entry}
          isNew={editing.isNew}
          startWithDuplicate={editing.dup}
          entries={entries}
          lessons={lessons}
          classes={classes}
          onClose={() => setEditing(null)}
          onDelete={(id) => {
            setEditing(null);
            save([], [id], "تم الحذف 🗑️");
          }}
          onSave={(list) => {
            setEditing(null);
            save(list, [], list.length > 1 ? `تم حفظ الحصة و${list.length - 1} نسخة ✅` : "تم الحفظ ✅");
          }}
        />
      )}

      {showImport && (
        <ImportDialog
          onClose={() => setShowImport(false)}
          onImport={async (raw) => {
            const res = await importJusoor(raw);
            if (res?.imported) {
              setShowImport(false);
              notify(true, `استيراد: ${res.imported.added} جديدة، ${res.imported.updated} محدّثة، ${res.imported.skipped} مكررة تُركت`);
            }
          }}
        />
      )}

      {showPrint && (
        <DiaryPrintShell
          title={`الدفتر الأسبوعي ${week.sunday} - ${week.thursday}`}
          landscape
          settings={settings}
          onSaveSettings={saveSettings}
          onClose={() => setShowPrint(false)}
        >
          <div style={{ textAlign: "center", fontWeight: 700, fontSize: "12pt", margin: "1mm 0 3mm" }}>
            المخطط الأسبوعي للدفتر اليومي — من {longArabicDate(week.sunday)} إلى {longArabicDate(week.thursday)}
            {classFilter !== "all" && ` — الفوج ${classFilter}`}
          </div>
          <WeeklyPrintTable week={week} slots={slots} byDate={byDate} orientation={orientation} />
          <SignatureRow settings={settings} />
        </DiaryPrintShell>
      )}

      <Toast toast={toast} />
    </main>
  );
}

function ImportDialog({ onClose, onImport }: { onClose: () => void; onImport: (raw: unknown) => Promise<void> }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (raw: string) => {
    setError("");
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      setError("الملف ليس JSON صالحاً");
      return;
    }
    const list = pickJusoorEntries(json);
    if (list.length === 0) {
      setError("لم نجد حصص الدفتر (diaryEntries) في هذا الملف");
      return;
    }
    setBusy(true);
    await onImport(list);
    setBusy(false);
  };

  return createPortal(
    <div className="fixed inset-0 z-[8000] flex items-center justify-center bg-slate-900/50 p-3" dir="rtl" onClick={onClose}>
      <div className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black">استيراد الأسابيع المسجلة في جسور</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ol className="list-decimal space-y-1 pr-5 text-xs leading-relaxed text-slate-700">
          <li>سجّل الدخول في jusoor-dz.vercel.app ثم افتح الرابط jusoor-dz.vercel.app/api/lessons واحفظ الصفحة كملف (Ctrl+S).</li>
          <li>اختر الملف هنا (أو الصق محتواه). نقرأ حصص الدفتر فقط داخل متصفحك، ولا نرسل شيئاً عن التلاميذ.</li>
          <li>إعادة الاستيراد آمنة: الحصص الموجودة تُحدَّث ولا تتكرر.</li>
        </ol>
        <input
          type="file"
          accept=".json,application/json,text/plain"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) await run(await f.text());
          }}
          className="block w-full text-xs"
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="…أو الصق JSON هنا"
          className="h-28 w-full rounded-xl border border-slate-300 p-2 font-mono text-[11px]"
          dir="ltr"
        />
        {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-black text-slate-700">
            إلغاء
          </button>
          <button
            type="button"
            disabled={!text.trim() || busy}
            onClick={() => run(text)}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white disabled:opacity-40"
          >
            {busy ? "جاري الاستيراد…" : "استيراد"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
