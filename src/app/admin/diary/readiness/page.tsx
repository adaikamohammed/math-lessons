"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleDashed, ExternalLink, Printer, Square, SquareCheck, TriangleAlert } from "lucide-react";
import { sortClasses, ymd } from "@/lib/diary";
import { isClassSession, textbookRows } from "@/lib/textbook";
import { readinessItems, readinessScore, type ReadinessItem, type ReadinessStatus } from "@/lib/readiness";
import { DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import DiaryPrintShell from "@/components/diary/DiaryPrintShell";
import TextbookPrint from "@/components/diary/TextbookPrint";

const TONE: Record<ReadinessStatus, { box: string; label: string }> = {
  ready: { box: "border-emerald-200 bg-emerald-50", label: "جاهزة" },
  partial: { box: "border-amber-200 bg-amber-50", label: "ناقصة" },
  missing: { box: "border-rose-200 bg-rose-50", label: "غير موجودة" },
  manual: { box: "border-slate-200 bg-white", label: "تحقق يدوي" },
};

function Icon({ s }: { s: ReadinessStatus }) {
  if (s === "ready") return <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />;
  if (s === "partial") return <TriangleAlert className="h-5 w-5 shrink-0 text-amber-600" />;
  if (s === "missing") return <TriangleAlert className="h-5 w-5 shrink-0 text-rose-600" />;
  return <CircleDashed className="h-5 w-5 shrink-0 text-slate-400" />;
}

export default function ReadinessPage() {
  const { entries, progression, monthlyPlans, internship, readiness, timetable, calendar, settings, status, saving, toast, saveReadiness, saveSettings } = useDiary();
  const today = ymd(new Date());
  const [trainee, setTrainee] = useState(true);
  const [printing, setPrinting] = useState<null | "list" | "textbooks">(null);

  const items = useMemo(
    () => readinessItems({ entries, progression, monthlyPlans, internship, checks: readiness, today, isTrainee: trainee, timetable, calendar }),
    [entries, progression, monthlyPlans, internship, readiness, today, trainee, timetable, calendar]
  );
  const score = readinessScore(items);
  const classes = useMemo(() => sortClasses(entries.filter(isClassSession).map((e) => e.className)), [entries]);

  if (status !== "ready") {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status} />
      </main>
    );
  }

  const toggle = (it: ReadinessItem) => {
    const cur = readiness[it.id];
    saveReadiness({ ...readiness, [it.id]: { done: !cur?.done, at: new Date().toISOString() } });
  };

  const groups = ["الوثائق التربوية", "التربص"] as const;

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-sky-50/50 to-white pb-20 text-gray-900">
      <Toast toast={toast} />
      <div className="mx-auto max-w-4xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">✅ جاهزية الملف</h1>
              <p className="text-[11px] font-medium text-gray-500">كل ما تفحصه شبكة المفتش، وحالة كل وثيقة الآن.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setPrinting("textbooks")} disabled={!classes.length} className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50 disabled:opacity-50">
              <Printer className="h-4 w-4" />
              دفتر النصوص لكل الأفواج
            </button>
            <button type="button" onClick={() => setPrinting("list")} className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800">
              <Printer className="h-4 w-4" />
              طباعة قائمة الملف
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
          <div>
            <div className="text-3xl font-black tabular-nums text-slate-900">
              {score.ready} <span className="text-base text-gray-400">/ {score.total}</span>
            </div>
            <div className="text-[11px] font-bold text-gray-500">وثيقة جاهزة</div>
          </div>
          <div className="h-3 flex-1 min-w-40 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(score.ready / Math.max(1, score.total)) * 100}%` }} />
          </div>
          <label className="flex items-center gap-1.5 text-xs font-black text-gray-700">
            <input type="checkbox" checked={trainee} onChange={(e) => setTrainee(e.target.checked)} className="h-4 w-4 accent-sky-600" />
            أستاذ متربص (إظهار وثائق التربص)
          </label>
        </div>

        {groups.map((g) => {
          const list = items.filter((i) => i.group === g);
          if (!list.length) return null;
          return (
            <section key={g} className="space-y-2">
              <h2 className="text-sm font-black text-gray-700">{g}</h2>
              {list.map((it) => (
                <div key={it.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${TONE[it.status].box}`}>
                  {it.manual ? (
                    <button type="button" disabled={saving} onClick={() => toggle(it)} aria-label="تأشير">
                      {it.status === "ready" ? <SquareCheck className="h-5 w-5 text-emerald-600" /> : <Square className="h-5 w-5 text-slate-400" />}
                    </button>
                  ) : (
                    <Icon s={it.status} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-black text-gray-900">{it.title}</div>
                    <div className="text-[11px] font-bold text-gray-600">{it.detail}</div>
                  </div>
                  <span className="hidden rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-black text-gray-600 sm:inline">{TONE[it.status].label}</span>
                  {it.href && (
                    <Link href={it.href} className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-[11px] font-black text-sky-700 hover:bg-sky-50">
                      فتح <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              ))}
            </section>
          );
        })}

        <p className="text-[11px] font-medium text-gray-500">
          البنود الآلية تُحسب من بياناتك في الموقع. البنود الورقية (المذكرات، دفتر التقويم، التكوين، التنسيق) تؤشّرها أنت حين تكون محيّنة.
          لطباعة كل وثيقة افتحها واضغط «طباعة».
        </p>
      </div>

      {printing === "list" && (
        <DiaryPrintShell title="قائمة وثائق الملف" settings={settings} onSaveSettings={saveSettings} onClose={() => setPrinting(null)}>
          <div style={{ fontSize: "10pt" }}>
            <div style={{ textAlign: "center", fontWeight: 700, fontSize: "14pt", margin: "3mm 0" }}>قائمة وثائق ملف الأستاذ</div>
            <div style={{ textAlign: "center", marginBottom: "4mm" }}>بتاريخ: {today.split("-").reverse().join("/")}</div>
            <table>
              <thead>
                <tr>
                  <th style={{ width: "6%" }}>#</th>
                  <th>الوثيقة</th>
                  <th style={{ width: "16%" }}>الحالة</th>
                  <th style={{ width: "34%" }}>ملاحظة</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={it.id} className="dp-avoid">
                    <td style={{ textAlign: "center" }}>{i + 1}</td>
                    <td>{it.title}</td>
                    <td style={{ textAlign: "center" }}>{TONE[it.status].label}</td>
                    <td>{it.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginTop: "8mm" }}>
              <span>إمضاء الأستاذ(ة):</span>
              <span>إمضاء المدير(ة):</span>
              <span>إمضاء المفتش:</span>
            </div>
          </div>
        </DiaryPrintShell>
      )}

      {printing === "textbooks" && (
        <DiaryPrintShell
          title="دفتر النصوص — كل الأفواج"
          settings={settings}
          onSaveSettings={saveSettings}
          onClose={() => setPrinting(null)}
          pages={classes.map((c) => (
            <TextbookPrint key={c} className={c} rows={textbookRows(entries, c, undefined, today)} to={today} />
          ))}
        />
      )}
    </main>
  );
}
