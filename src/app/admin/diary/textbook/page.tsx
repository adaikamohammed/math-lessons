"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenText, CalendarDays, Printer } from "lucide-react";
import { dayNameOf, parseYmd, sortClasses, ymd } from "@/lib/diary";
import { ARABIC_MONTH_NAMES } from "@/lib/progression";
import { KIND_SHORT, TEXTBOOK_KINDS, classifyEntry, isClassSession, textbookRows, textbookSections, type TextbookKind, type TextbookRow } from "@/lib/textbook";
import type { WeeklyDiaryEntry } from "@/lib/types";
import { ClassBadge, DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import DiaryPrintShell from "@/components/diary/DiaryPrintShell";
import TextbookPrint from "@/components/diary/TextbookPrint";

const KIND_TONE: Record<TextbookKind, string> = {
  lesson: "bg-sky-100 text-sky-800 border-sky-200",
  homework: "bg-amber-100 text-amber-800 border-amber-200",
  quiz: "bg-violet-100 text-violet-800 border-violet-200",
  practice: "bg-emerald-100 text-emerald-800 border-emerald-200",
  test: "bg-rose-100 text-rose-800 border-rose-200",
};

const fullDate = (s: string) => {
  const d = parseYmd(s);
  return `${dayNameOf(s)} ${d.getDate()} ${ARABIC_MONTH_NAMES[d.getMonth()]}`;
};

/** بداية السنة الدراسية الجارية (سبتمبر) */
function schoolYearStart(today: string) {
  const [y, m] = today.split("-").map(Number);
  return `${m >= 9 ? y : y - 1}-09-01`;
}

export default function TextbookPage() {
  const { entries, settings, status, saving, toast, save, saveSettings } = useDiary();
  const today = ymd(new Date());
  const [cls, setCls] = useState("");
  const [from, setFrom] = useState(schoolYearStart(today));
  const [to, setTo] = useState(today);
  const [view, setView] = useState<"sections" | "chrono">("sections");
  const [printing, setPrinting] = useState(false);

  const classes = useMemo(() => sortClasses(entries.filter(isClassSession).map((e) => e.className)), [entries]);
  useEffect(() => {
    if (!cls && classes.length) {
      const q = new URLSearchParams(window.location.search).get("class");
      setCls(q && classes.includes(q) ? q : classes[0]);
    }
  }, [classes, cls]);

  const rows = useMemo(() => (cls ? textbookRows(entries, cls, from, to) : []), [entries, cls, from, to]);
  const sections = useMemo(() => textbookSections(rows), [rows]);

  const toggleKind = (row: TextbookRow, k: TextbookKind) => {
    const e = entries.find((x) => x.id === row.id);
    if (!e) return;
    const cur = classifyEntry(e);
    const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
    if (!next.length) return; // حصة بلا صفة: استعمل «إعادة آلي» أو احذفها من الأسبوعي
    save([{ ...e, textbookKinds: TEXTBOOK_KINDS.filter((x) => next.includes(x)) }], [], "تم تعديل التصنيف ✅");
  };
  const resetKinds = (row: TextbookRow) => {
    const e = entries.find((x) => x.id === row.id);
    if (!e) return;
    const { textbookKinds: _drop, ...rest } = e;
    void _drop;
    save([rest as WeeklyDiaryEntry], [], "عاد التصنيف آلياً ✅");
  };

  if (status !== "ready") {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status} />
      </main>
    );
  }

  const Row = ({ r }: { r: TextbookRow }) => (
    <tr className="border-t border-gray-100 align-top">
      <td className="whitespace-nowrap p-2 text-[11px] text-gray-600">
        <div className="font-black text-gray-800">{fullDate(r.date)}</div>
        <div>{r.periodTime}</div>
      </td>
      <td className="p-2 text-xs font-bold text-gray-900">
        {r.title}
        {r.section && <div className="text-[10px] font-medium text-gray-500">{r.section}</div>}
      </td>
      <td className="p-2">
        <div className="flex flex-wrap gap-1">
          {TEXTBOOK_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              disabled={saving}
              onClick={() => toggleKind(r, k)}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-black transition ${r.kinds.includes(k) ? KIND_TONE[k] : "border-gray-200 bg-white text-gray-300 hover:text-gray-500"}`}
            >
              {KIND_SHORT[k]}
            </button>
          ))}
          {r.manual && (
            <button type="button" onClick={() => resetKinds(r)} className="text-[10px] font-bold text-gray-400 underline">
              آلي
            </button>
          )}
        </div>
      </td>
    </tr>
  );

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-sky-50/50 to-white pb-20 text-gray-900">
      <Toast toast={toast} />
      <div className="mx-auto max-w-5xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">📘 دفتر النصوص</h1>
              <p className="text-[11px] font-medium text-gray-500">يُبنى تلقائياً من الدفتر الأسبوعي: الدروس، الوظائف، الاستجوابات، التطبيقات، والفروض. صحّح أي سطر بنقرة.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href="/admin/diary/weekly" className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50">
              <CalendarDays className="h-4 w-4" />
              المخطط الأسبوعي
            </Link>
            <button type="button" disabled={!rows.length} onClick={() => setPrinting(true)} className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-50">
              <Printer className="h-4 w-4" />
              طباعة
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white p-3 text-xs shadow-2xs">
          <span className="font-black text-gray-600">الفوج:</span>
          {classes.map((c) => (
            <button key={c} type="button" onClick={() => setCls(c)} className={`rounded-xl border-2 p-0.5 ${c === cls ? "border-sky-500" : "border-transparent"}`}>
              <ClassBadge className={c} />
            </button>
          ))}
          <span className="mr-auto flex items-center gap-1 font-bold text-gray-600">
            من <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-gray-200 px-1.5 py-1" />
            إلى <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-gray-200 px-1.5 py-1" />
          </span>
          <span className="flex overflow-hidden rounded-lg border border-gray-200">
            {(["sections", "chrono"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} className={`px-2.5 py-1 font-black ${view === v ? "bg-slate-900 text-white" : "bg-white text-gray-600"}`}>
                {v === "sections" ? "حسب الأقسام" : "زمنياً"}
              </button>
            ))}
          </span>
        </div>

        {!classes.length && (
          <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm font-bold text-gray-500">
            لا حصص في الدفتر الأسبوعي بعد. سجّل حصصك هناك فيُبنى دفتر النصوص تلقائياً.
          </p>
        )}

        {cls && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {sections.map((s) => (
              <div key={s.kind} className={`rounded-xl border p-2 text-center ${KIND_TONE[s.kind]}`}>
                <div className="text-[10px] font-black">{s.label}</div>
                <div className="text-lg font-black tabular-nums">{s.rows.length}</div>
              </div>
            ))}
          </div>
        )}

        {view === "sections"
          ? sections
              .filter((s) => s.rows.length)
              .map((s) => (
                <section key={s.kind} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs">
                  <h2 className={`flex items-center gap-2 border-b px-3 py-2 text-sm font-black ${KIND_TONE[s.kind]}`}>
                    <BookOpenText className="h-4 w-4" /> {s.label} <span className="text-[11px] font-bold opacity-70">({s.rows.length})</span>
                  </h2>
                  <table className="w-full">
                    <tbody>
                      {s.rows.map((r) => (
                        <Row key={`${s.kind}-${r.id}`} r={r} />
                      ))}
                    </tbody>
                  </table>
                </section>
              ))
          : rows.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs">
                <table className="w-full">
                  <tbody>
                    {rows.map((r) => (
                      <Row key={r.id} r={r} />
                    ))}
                  </tbody>
                </table>
              </section>
            )}
        {cls && !rows.length && <p className="text-center text-sm font-bold text-gray-500">لا حصص لهذا الفوج في هذه الفترة.</p>}
      </div>

      {printing && cls && (
        <DiaryPrintShell title={`دفتر النصوص — ${cls}`} settings={settings} onSaveSettings={saveSettings} onClose={() => setPrinting(false)}>
          <TextbookPrint className={cls} rows={rows} from={from} to={to} />
        </DiaryPrintShell>
      )}
    </main>
  );
}
