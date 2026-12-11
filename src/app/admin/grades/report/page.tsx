"use client";

// التقرير الرسمي للإحصائيات (A4) — يُطبع أو يُحفظ PDF من المتصفح. للأستاذ فقط (البيانات تتطلب جلسة الأستاذ).
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { ReportRow } from "@/lib/classReport";
import ReportDocument, { classesLabel, optionsFromQuery, type ReportOptions } from "@/components/grades/report/ReportDocument";

const SCHOOL = "متوسطة المجاهد باهي علي — الوادي";
const TEACHER = "الأستاذ محمد عدايكة";
const TRIMESTER_NAMES = { 1: "الفصل الأول", 2: "الفصل الثاني", 3: "الفصل الثالث" } as const;

function todayAr(): string {
  try {
    return new Date().toLocaleDateString("ar-DZ", { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function ReportContent() {
  const q = useSearchParams();
  const [opts, setOpts] = useState<ReportOptions>(() => optionsFromQuery(new URLSearchParams(q.toString())));
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recipient, setRecipient] = useState("السيد مدير المتوسطة");
  const [note, setNote] = useState("");

  useEffect(() => setOpts(optionsFromQuery(new URLSearchParams(q.toString()))), [q]);

  useEffect(() => {
    let alive = true;
    setRows(null);
    fetch(`/api/grades?className=&trimester=${opts.trimester}&_t=${Date.now()}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "تعذر جلب النقاط");
        if (alive) setRows(Array.isArray(d.students) ? d.students : []);
      })
      .catch((e) => alive && setError(e.message || "تعذر جلب النقاط"));
    return () => {
      alive = false;
    };
  }, [opts.trimester]);

  return (
    <div className="min-h-screen bg-slate-200 py-6 print:bg-white print:py-0" dir="rtl">
      <style>{`
        @page { size: A4; margin: 12mm 10mm; }
        @media print {
          body * { visibility: hidden !important; }
          #official-report, #official-report * { visibility: visible !important; }
          #official-report { position: absolute; inset: 0 auto auto 0; width: 100%; box-shadow: none !important; margin: 0 !important; padding: 0 !important; }
          .no-print { display: none !important; }
          section { break-inside: auto; }
          table, .break-inside-avoid { break-inside: avoid; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* شريط الأدوات (لا يُطبع) */}
      <div className="no-print max-w-[210mm] mx-auto mb-3 bg-white rounded-2xl border border-slate-300 p-3 flex flex-wrap items-center gap-3 justify-between text-xs font-bold">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5">
            موجّه إلى:
            <select value={recipient} onChange={(e) => setRecipient(e.target.value)} className="px-2 py-1 rounded-lg border border-slate-300">
              <option>السيد مدير المتوسطة</option>
              <option>السيد مفتش المادة</option>
              <option>السادة أولياء التلاميذ</option>
              <option value="">بدون</option>
            </select>
          </label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ملاحظة الأستاذ (اختيارية) تظهر في آخر التقرير"
            className="w-72 px-2 py-1 rounded-lg border border-slate-300"
          />
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/grades?tab=stats" className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200">
            رجوع للإحصائيات
          </Link>
          <button type="button" onClick={() => window.print()} disabled={!rows} className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black disabled:opacity-50">
            🖨️ طباعة / حفظ PDF
          </button>
        </div>
        {recipient === "السادة أولياء التلاميذ" && opts.sections.includes("honor") && (
          <div className="w-full rounded-lg bg-amber-50 border border-amber-200 p-2 text-amber-900">
            تنبيه: التقرير يحتوي لوحة الشرف بأسماء التلاميذ. إن كان للأولياء ولا تريد الأسماء، ألغِ «لوحة الشرف» من أقسام التقرير ثم افتحه من جديد.
          </div>
        )}
      </div>

      {/* الورقة */}
      <div id="official-report" className="max-w-[210mm] mx-auto bg-white shadow-xl p-[12mm] text-slate-900">
        {/* الترويسة الرسمية */}
        <header className="text-center space-y-0.5 border-b-2 border-slate-900 pb-3 mb-4">
          <div className="text-[13px] font-black">الجمهورية الجزائرية الديمقراطية الشعبية</div>
          <div className="text-[12px] font-bold">وزارة التربية الوطنية</div>
          <div className="flex items-start justify-between text-[11px] font-bold pt-2">
            <div className="text-right leading-relaxed">
              <div>{SCHOOL}</div>
              <div>مادة الرياضيات — {TEACHER}</div>
            </div>
            <div className="text-left leading-relaxed">
              <div>{TRIMESTER_NAMES[opts.trimester]}</div>
              <div>بتاريخ: {todayAr()}</div>
            </div>
          </div>
          <h1 className="text-lg font-black pt-3">تقرير إحصائي لنتائج التلاميذ في مادة الرياضيات</h1>
          <div className="text-[12px] font-bold text-slate-700">{classesLabel(opts.classes)}</div>
          {recipient && <div className="text-[12px] font-bold pt-1">إلى: {recipient}</div>}
        </header>

        {error ? (
          <div className="p-6 text-center text-sm font-bold text-rose-700">
            {error}
            <div className="mt-2">
              <Link href="/admin" className="underline">
                سجّل الدخول كأستاذ ثم أعد فتح التقرير
              </Link>
            </div>
          </div>
        ) : !rows ? (
          <div className="p-10 text-center text-sm font-bold text-slate-400">جارٍ تحضير التقرير…</div>
        ) : (
          <ReportDocument rows={rows} options={opts} />
        )}

        {note.trim() && (
          <div className="mt-6 rounded-lg border border-slate-300 p-3 text-[12px] font-bold leading-relaxed whitespace-pre-line break-inside-avoid">
            <span className="font-black">ملاحظة الأستاذ: </span>
            {note}
          </div>
        )}

        {/* التوقيعات */}
        <footer className="mt-10 grid grid-cols-2 gap-8 text-center text-[12px] font-black break-inside-avoid">
          <div>
            <div>الأستاذ</div>
            <div className="h-16" />
          </div>
          <div>
            <div>المدير</div>
            <div className="h-16" />
          </div>
        </footer>
        <div className="mt-4 text-center text-[9px] font-bold text-slate-400">أُنجز آلياً من منصة الرياضيات — الأرقام محسوبة من سجل التنقيط وقت الطباعة</div>
      </div>
    </div>
  );
}

export default function OfficialReportPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm font-bold text-slate-400">جارٍ التحميل…</div>}>
      <ReportContent />
    </Suspense>
  );
}
