"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import type { MonthlyReport } from "@/lib/report";

const MONTHS = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const monthLabel = (m: string) => {
  const [y, mm] = m.split("-");
  return `${MONTHS[Number(mm) - 1] || mm} ${y}`;
};

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
      <div className="text-xl font-black text-emerald-800">{value}</div>
      <div className="text-[11px] font-bold text-slate-500">{label}</div>
    </div>
  );
}

// تقرير شهري قابل للطباعة أو الحفظ كملف PDF من المتصفح
export default function MonthlyReportPage() {
  const [month, setMonth] = useState(currentMonth());
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setReport(null);
    setErr("");
    fetch(`/api/admin/report?month=${encodeURIComponent(month)}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(r.status === 401 ? "سجّل الدخول من لوحة الإدارة أولاً" : d.error || "تعذر التحميل");
        setReport(d.report);
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : "تعذر التحميل"));
  }, [month]);

  return (
    <div className="pb-12 pt-3 space-y-4 fade-up">
      <style>{`@media print { .no-print { display: none !important; } body { background: #fff !important; } }`}</style>

      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin" className="flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-emerald-700">
          <ArrowRight className="w-4 h-4" /> لوحة الإدارة
        </Link>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            aria-label="الشهر"
            className="text-xs font-bold border border-slate-200 rounded-xl px-2 py-1.5 bg-white"
          />
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!report}
            className="flex items-center gap-1.5 text-xs font-black text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-xl px-3 py-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> طباعة / حفظ PDF
          </button>
        </div>
      </div>

      {err && <p className="text-xs font-bold text-red-700 bg-red-50 rounded-xl px-3 py-2">{err}</p>}
      {!report && !err && <p className="text-xs text-slate-500">جارٍ إعداد التقرير...</p>}

      {report && (
        <article className="space-y-5 bg-white rounded-3xl border border-slate-100 p-5 shadow-2xs">
          <header className="text-center space-y-1 border-b border-slate-100 pb-3">
            <h1 className="text-base font-black text-slate-900">التقرير الشهري — {monthLabel(report.month)}</h1>
            <p className="text-[11px] font-bold text-emerald-700">متوسطة المجاهد باهي علي — مادة الرياضيات — الأستاذ محمد عدايكة</p>
          </header>

          <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Stat label="الزيارات" value={report.visits} />
            <Stat label="المشاهدات" value={report.views} />
            <Stat label="أيام النشاط" value={report.activeDays} />
            <Stat label="محاولات الاختبارات القصيرة" value={report.quizAttempts} />
            <Stat label="دروس جديدة" value={report.newLessons.length} />
            <Stat label="إعلانات" value={report.announcementsCount} />
            <Stat label="خصومات" value={report.penaltiesCount} />
            <Stat label="تلاميذ يحتاجون متابعة" value={report.alertsCount} />
          </section>

          <section className="space-y-1.5">
            <h2 className="text-xs font-black text-slate-800">معدل التقييم الميداني حسب القسم (من 20)</h2>
            {report.evaluationByClass.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد تقييمات مسجَّلة بعد.</p>
            ) : (
              <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-2 text-right font-black">القسم</th>
                    <th className="p-2 text-right font-black">تلاميذ مُقيَّمون</th>
                    <th className="p-2 text-right font-black">المعدل</th>
                  </tr>
                </thead>
                <tbody>
                  {report.evaluationByClass.map((c) => (
                    <tr key={c.className} className="border-t border-slate-100">
                      <td className="p-2 font-bold">{c.className}</td>
                      <td className="p-2">{c.students}</td>
                      <td className="p-2 font-black text-emerald-800">{c.average}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <h2 className="text-xs font-black text-slate-800">الدروس الأكثر مشاهدة (إجمالاً)</h2>
              {report.topLessons.length === 0 ? (
                <p className="text-xs text-slate-500">لا توجد مشاهدات بعد.</p>
              ) : (
                <ol className="space-y-1 text-xs list-decimal pr-5">
                  {report.topLessons.map((l) => (
                    <li key={l.title}>
                      <span className="font-bold">{l.title}</span> — {l.views} مشاهدة
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xs font-black text-slate-800">دروس أُضيفت هذا الشهر</h2>
              {report.newLessons.length === 0 ? (
                <p className="text-xs text-slate-500">لم تُضف دروس هذا الشهر.</p>
              ) : (
                <ul className="space-y-1 text-xs list-disc pr-5">
                  {report.newLessons.map((l) => (
                    <li key={l.title + l.level}>
                      {l.title} <span className="text-slate-400">({l.level} متوسط)</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <h2 className="text-xs font-black text-slate-800">دروس يخطئ فيها التلاميذ أكثر (الاختبار القصير)</h2>
              {report.hardestQuizLessons.length === 0 ? (
                <p className="text-xs text-slate-500">لا تكفي المحاولات بعد (10 محاولات على الأقل لكل درس).</p>
              ) : (
                <ol className="space-y-1 text-xs list-decimal pr-5">
                  {report.hardestQuizLessons.map((l) => (
                    <li key={l.title}>
                      <span className="font-bold">{l.title}</span> — {l.correctRate}% صحيحة من {l.attempts} إجابة
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xs font-black text-slate-800">الدروس الأقل مشاهدة</h2>
              <ol className="space-y-1 text-xs list-decimal pr-5">
                {report.leastViewedLessons.map((l) => (
                  <li key={l.title}>
                    <span className="font-bold">{l.title}</span> — {l.views} مشاهدة
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-xs font-black text-slate-800">لوحة الشرف هذا الشهر</h2>
            {report.honors.length === 0 ? (
              <p className="text-xs text-slate-500">لا تكريمات مسجَّلة هذا الشهر.</p>
            ) : (
              <ul className="space-y-1 text-xs list-disc pr-5">
                {report.honors.map((h, i) => (
                  <li key={i}>
                    <span className="font-bold">{h.studentName}</span> ({h.className}) {h.badge}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <footer className="text-[10px] text-slate-400 text-center pt-2 border-t border-slate-100">
            عدد الدروس الكلي: {report.totals.lessons} — عدد التلاميذ المسجَّلين: {report.totals.students}
          </footer>
        </article>
      )}
    </div>
  );
}
