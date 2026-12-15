"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, ListChecks, Printer, Save } from "lucide-react";
import { levelOfClass, parseYmd, ymd } from "@/lib/diary";
import { ARABIC_MONTH_NAMES, classesOfLevel, levelName, monthLabel, monthView } from "@/lib/progression";
import type { MonthlyPlan } from "@/lib/types";
import { ClassBadge, DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import DiaryPrintShell from "@/components/diary/DiaryPrintShell";

const area =
  "w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20";

const shiftMonth = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const dm = (s: string) => {
  const d = parseYmd(s);
  return `${d.getDate()} ${ARABIC_MONTH_NAMES[d.getMonth()]}`;
};

export default function MonthlyPlanPage() {
  const { entries, progression, monthlyPlans, settings, status, saving, toast, saveSettings, saveMonthly } = useDiary();
  const [month, setMonth] = useState("");
  const [level, setLevel] = useState(1);
  const [draft, setDraft] = useState<MonthlyPlan | null>(null);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const m = q.get("month");
    setMonth(m && /^\d{4}-\d{2}$/.test(m) ? m : ymd(new Date()).slice(0, 7));
    const l = Number(q.get("level"));
    if (l >= 1 && l <= 4) setLevel(l);
  }, []);

  const go = (m: string, l = level) => {
    if (draft && !window.confirm("لديك تعديلات غير محفوظة. تجاهلها؟")) return;
    setDraft(null);
    setMonth(m);
    setLevel(l);
    window.history.replaceState(null, "", `?month=${m}&level=${l}`);
  };

  const levels = useMemo(() => {
    const s = new Set<number>([1, 2]);
    for (const e of entries) {
      const l = levelOfClass(e.className);
      if (l) s.add(l);
    }
    return [...s].sort();
  }, [entries]);

  const plan = progression.find((p) => p.level === level);
  const classes = useMemo(() => classesOfLevel(entries, level), [entries, level]);
  const view = useMemo(() => (month ? monthView(plan, entries, month, classes) : []), [plan, entries, month, classes]);
  const saved = monthlyPlans.find((p) => p.id === `${level}-${month}`);
  const current: MonthlyPlan = draft || saved || { id: `${level}-${month}`, level, month, weeks: [] };
  const weekOf = (sunday: string) => current.weeks.find((w) => w.sunday === sunday) || { sunday };
  const editWeek = (sunday: string, p: { planned?: string; notes?: string }) =>
    setDraft({ ...current, weeks: [...current.weeks.filter((w) => w.sunday !== sunday), { ...weekOf(sunday), ...p }] });

  if (status !== "ready" || !month) {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status === "ready" ? "loading" : status} />
      </main>
    );
  }

  const plannedText = (v: (typeof view)[number]) =>
    weekOf(v.sunday).planned ??
    (v.holiday ? "عطلة" : [...v.markers, ...v.planned.map((r) => (r.kind ? `• ${r.title}` : r.title))].join("\n"));
  const weekName = (v: (typeof view)[number]) =>
    v.holiday ? "عطلة" : v.slot ? `الأسبوع ${v.slot.slice(-1).padStart(2, "0")}` : v.week ? `الأسبوع ${v.week}` : "—";

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-sky-50/50 to-white pb-20 text-gray-900">
      <div className="mx-auto max-w-6xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">🗓️ المخطط الشهري</h1>
              <p className="text-[11px] font-medium text-gray-500">المبرمج من التدرج السنوي لكل أسبوع، وبجانبه ما أُنجز فعلاً في الدفتر الأسبوعي.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href="/admin/diary/progression" className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50">
              <ListChecks className="h-4 w-4" />
              التدرج السنوي
            </Link>
            <Link href="/admin/diary/weekly" className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50">
              <CalendarDays className="h-4 w-4" />
              المخطط الأسبوعي
            </Link>
            <button type="button" onClick={() => setPrinting(true)} className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800">
              <Printer className="h-4 w-4" />
              طباعة الشهر
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white p-3 text-xs shadow-2xs">
          <button type="button" onClick={() => go(shiftMonth(month, -1))} className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50" aria-label="الشهر السابق">
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1 font-black text-sky-900">{monthLabel(month)}</span>
          <button type="button" onClick={() => go(shiftMonth(month, 1))} className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50" aria-label="الشهر التالي">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input type="month" value={month} onChange={(e) => e.target.value && go(e.target.value)} className="rounded-lg border border-gray-300 px-2 py-1 font-mono" />
          <div className="flex overflow-hidden rounded-xl border border-gray-200">
            {levels.map((l) => (
              <button key={l} type="button" onClick={() => go(month, l)} className={`px-3 py-1.5 font-black ${l === level ? "bg-sky-700 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}>
                {l}م
              </button>
            ))}
          </div>
          <span className="font-black text-gray-800">{levelName(level)}</span>
          <div className="mr-auto">
            <button
              type="button"
              disabled={!draft || saving}
              onClick={async () => {
                if (draft && (await saveMonthly(draft))) setDraft(null);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 font-black text-white hover:bg-sky-800 disabled:opacity-30"
            >
              <Save className="h-4 w-4" />
              حفظ
            </button>
          </div>
        </div>

        {!plan && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[11px] font-bold text-amber-900">
            لا يوجد تدرج سنوي لهذا المستوى بعد، فخانة «المبرمج» فارغة حتى تُدخله (أو تكتبه هنا يدوياً).{" "}
            <Link href={`/admin/diary/progression?level=${level}`} className="underline">
              إدخال التدرج السنوي
            </Link>
          </div>
        )}

        <div>
          <label className="mb-1 block text-[11px] font-black text-slate-600">🎯 أهداف الشهر / ملاحظات عامة</label>
          <textarea rows={2} className={area} value={current.objectives || ""} onChange={(e) => setDraft({ ...current, objectives: e.target.value })} />
        </div>

        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-2xs">
          <table className="w-full min-w-[720px] text-xs">
            <thead className="bg-gray-50 text-[11px] font-black text-gray-600">
              <tr>
                <th className="w-28 p-2 text-right">الأسبوع</th>
                <th className="p-2 text-right">المبرمج (من التدرج، قابل للتعديل)</th>
                {classes.map((c) => (
                  <th key={c} className="p-2 text-right">
                    المنجز <ClassBadge className={c} small />
                  </th>
                ))}
                <th className="w-48 p-2 text-right">ملاحظات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 align-top">
              {view.map((v) => (
                <tr key={v.sunday} className={v.holiday ? "bg-gray-50" : ""}>
                  <td className="p-2">
                    <div className="font-black">{weekName(v)}</div>
                    <div className="text-[10px] text-gray-500">
                      {dm(v.sunday)} ← {dm(v.thursday)}
                    </div>
                    {v.guided && <div className="mt-1 rounded bg-violet-50 px-1 text-[10px] font-bold text-violet-800">{v.guided}</div>}
                  </td>
                  <td className="p-2">
                    <textarea rows={3} className={area} value={plannedText(v)} onChange={(e) => editWeek(v.sunday, { planned: e.target.value })} />
                  </td>
                  {classes.map((c) => (
                    <td key={c} className="p-2">
                      {v.done[c]?.length ? (
                        <ul className="list-inside list-disc space-y-0.5 text-gray-800">
                          {v.done[c].map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  ))}
                  <td className="p-2">
                    <textarea rows={3} className={area} value={weekOf(v.sunday).notes || ""} onChange={(e) => editWeek(v.sunday, { notes: e.target.value })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {printing && (
        <DiaryPrintShell landscape title={`المخطط الشهري ${level}م ${month}`} settings={settings} onSaveSettings={saveSettings} onClose={() => setPrinting(false)}>
          <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", margin: "1mm 0 3mm" }}>
            المخطط الشهري لبناء التعلمات — {monthLabel(month)} — {levelName(level)}
          </div>
          {current.objectives && (
            <div style={{ fontSize: "9.5pt", marginBottom: "2mm", whiteSpace: "pre-wrap" }}>
              <b>أهداف الشهر:</b> {current.objectives}
            </div>
          )}
          <table style={{ fontSize: "9pt", tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: "28mm" }} />
              <col />
              {classes.map((c) => (
                <col key={c} />
              ))}
              <col style={{ width: "40mm" }} />
            </colgroup>
            <thead>
              <tr style={{ background: "#e5e7eb", fontWeight: 700, textAlign: "center" }}>
                <th>الأسبوع</th>
                <th>المبرمج</th>
                {classes.map((c) => (
                  <th key={c}>المنجز {c}</th>
                ))}
                <th>ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {view.map((v) => (
                <tr key={v.sunday} className="dp-avoid">
                  <td>
                    <b>{weekName(v)}</b>
                    <div style={{ fontSize: "8pt" }}>
                      {dm(v.sunday)} - {dm(v.thursday)}
                    </div>
                    {v.guided && <div style={{ fontSize: "8pt", marginTop: "1mm" }}>أعمال موجهة: {v.guided}</div>}
                  </td>
                  <td style={{ whiteSpace: "pre-wrap" }}>{plannedText(v)}</td>
                  {classes.map((c) => (
                    <td key={c} style={{ whiteSpace: "pre-wrap" }}>
                      {(v.done[c] || []).join("\n")}
                    </td>
                  ))}
                  <td style={{ whiteSpace: "pre-wrap" }}>{weekOf(v.sunday).notes || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="dp-avoid" style={{ display: "flex", gap: "6mm", marginTop: "6mm", fontSize: "9.5pt", fontWeight: 700 }}>
            {[
              ["الأستاذ(ة)", settings.teacherName],
              ["المدير", settings.principalName],
              ["المفتش", settings.inspectorName],
            ].map(([k, v]) => (
              <div key={k} style={{ flex: 1, border: "0.6pt solid #000", height: "22mm", padding: "2mm" }}>
                {k}: {v || ""}
                <div style={{ fontWeight: 400, fontSize: "8pt", marginTop: "1mm" }}>التاريخ والإمضاء:</div>
              </div>
            ))}
          </div>
        </DiaryPrintShell>
      )}

      <Toast toast={toast} />
    </main>
  );
}
