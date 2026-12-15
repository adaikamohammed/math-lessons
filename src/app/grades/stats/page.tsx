"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Loader2, Lock, ShieldCheck } from "lucide-react";
import type { GroupStats, PublicStatsPayload } from "@/lib/publicStats";

type Resp = {
  open: boolean;
  isAdmin: boolean;
  publishedTrimester?: 1 | 2 | 3;
  stats?: PublicStatsPayload;
};

const TRIM = { 1: "الفصل الأول", 2: "الفصل الثاني", 3: "الفصل الثالث" } as const;

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "—" : String(n));

function avgTone(n: number | null) {
  if (n === null) return "text-slate-400";
  if (n >= 14) return "text-emerald-600";
  if (n >= 10) return "text-amber-600";
  return "text-rose-600";
}

function bandColor(from: number) {
  if (from >= 14) return "bg-emerald-500";
  if (from >= 10) return "bg-amber-400";
  return "bg-rose-400";
}

function Bands({ g }: { g: GroupStats }) {
  const max = Math.max(1, ...g.bands.map((b) => b.count));
  return (
    <div className="space-y-1">
      {g.bands.map((b) => (
        <div key={`${b.from}-${b.to}`} className="flex items-center gap-2 text-[11px] font-bold">
          <span className="w-14 shrink-0 text-slate-500 tabular-nums" dir="ltr">
            {b.from}–{b.to}
          </span>
          <div className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-full ${bandColor(b.from)}`} style={{ width: `${(b.count / max) * 100}%` }} />
          </div>
          <span className="w-6 shrink-0 text-left tabular-nums text-slate-700">{b.count}</span>
        </div>
      ))}
    </div>
  );
}

function Stat({ label, value, tone = "text-slate-800" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-1.5 text-center">
      <div className="text-[10px] font-bold text-slate-500">{label}</div>
      <div className={`text-sm font-black tabular-nums ${tone}`}>{value}</div>
    </div>
  );
}

function ClassCard({ g }: { g: GroupStats }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-black text-slate-900">{g.label}</h3>
        <span className="text-[11px] font-bold text-slate-500">{g.count} تلميذاً</span>
      </div>
      {g.suppressed ? (
        <p className="text-xs font-bold text-slate-500">عدد النتائج المرصودة قليل، فلا تُعرض أرقام هذا الفوج حفاظاً على الخصوصية.</p>
      ) : (
        <>
          <div className="text-center">
            <div className="text-[11px] font-bold text-slate-500">معدل الفوج</div>
            <div className={`text-4xl font-black tabular-nums ${avgTone(g.mean)}`}>{fmt(g.mean)}</div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <Stat label="الوسيط" value={fmt(g.median)} />
            <Stat label="نسبة النجاح" value={`${fmt(g.passRate)}%`} tone="text-emerald-700" />
            <Stat label="14 فما فوق" value={`${fmt(g.excellentRate)}%`} tone="text-indigo-700" />
          </div>
          <div>
            <div className="mb-1 text-[11px] font-black text-slate-600">توزيع المعدلات (عدد التلاميذ)</div>
            <Bands g={g} />
          </div>
        </>
      )}
    </div>
  );
}

const METRICS: { key: keyof GroupStats["means"]; label: string }[] = [
  { key: "test", label: "الفرض" },
  { key: "exam", label: "الاختبار" },
  { key: "real", label: "التقويم الحقيقي" },
  { key: "approved", label: "التقويم المعتمد" },
  { key: "monitoring", label: "المراقبة" },
];

function CompareTable({ rows }: { rows: GroupStats[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full text-xs">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="p-2 text-right font-black">الفوج</th>
            <th className="p-2 font-black">المعدل</th>
            {METRICS.map((m) => (
              <th key={m.key} className="p-2 font-black">{m.label}</th>
            ))}
            <th className="p-2 font-black">النجاح</th>
            <th className="p-2 font-black">14+</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((g, i) => (
            <tr key={g.label} className={`border-t border-slate-100 ${i >= rows.length - 1 ? "font-black bg-slate-50/60" : ""}`}>
              <td className="p-2 font-black text-slate-800 whitespace-nowrap">{g.label}</td>
              <td className={`p-2 text-center font-black tabular-nums ${avgTone(g.mean)}`}>{fmt(g.mean)}</td>
              {METRICS.map((m) => (
                <td key={m.key} className="p-2 text-center tabular-nums text-slate-700">{fmt(g.means[m.key])}</td>
              ))}
              <td className="p-2 text-center tabular-nums text-emerald-700">{g.passRate === null ? "—" : `${g.passRate}%`}</td>
              <td className="p-2 text-center tabular-nums text-indigo-700">{g.excellentRate === null ? "—" : `${g.excellentRate}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MeanBars({ rows }: { rows: GroupStats[] }) {
  const shown = rows.filter((g) => g.mean !== null);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
      {shown.map((g) => (
        <div key={g.label} className="flex items-center gap-2 text-xs font-bold">
          <span className="w-12 shrink-0 font-black text-slate-800">{g.label}</span>
          <div className="relative flex-1 h-5 rounded-lg bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-lg ${bandColor(g.mean ?? 0)}`} style={{ width: `${((g.mean ?? 0) / 20) * 100}%` }} />
            {/* خط المعدل 10 */}
            <div className="absolute inset-y-0 border-r-2 border-dashed border-slate-400" style={{ right: "50%" }} />
          </div>
          <span className={`w-10 shrink-0 text-left font-black tabular-nums ${avgTone(g.mean)}`}>{fmt(g.mean)}</span>
        </div>
      ))}
      <p className="text-[10px] font-bold text-slate-400">الخط المتقطع = معدل 10</p>
    </div>
  );
}

export default function PublicClassStatsPage() {
  const [data, setData] = useState<Resp | null>(null);
  const [error, setError] = useState(false);
  const [preview, setPreview] = useState<1 | 2 | 3 | null>(null);

  const load = useCallback((t: 1 | 2 | 3 | null) => {
    setError(false);
    fetch(`/api/grades/stats${t ? `?trimester=${t}` : ""}`, { cache: "no-store" })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError(true));
  }, []);

  useEffect(() => load(preview), [load, preview]);

  if (error) {
    return <Shell><p className="text-center text-sm font-bold text-rose-600">تعذر تحميل الإحصائيات. أعد المحاولة لاحقاً.</p></Shell>;
  }
  if (!data) {
    return <Shell><div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-emerald-600" /></div></Shell>;
  }
  if (!data.stats) {
    return (
      <Shell>
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2">
          <Lock className="mx-auto w-8 h-8 text-slate-400" />
          <p className="text-sm font-black text-slate-800">صفحة مستوى الأفواج غير متاحة حالياً.</p>
          <p className="text-xs font-bold text-slate-500">ينشرها الأستاذ بعد إعلان النتائج.</p>
        </div>
      </Shell>
    );
  }

  const s = data.stats;
  const tableRows = [...s.classes, ...s.levels, s.overall];

  return (
    <Shell>
      {data.isAdmin && (
        <div className={`rounded-2xl border p-3 text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${data.open ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
          <span>
            {data.open
              ? `منشورة للعامة: ${TRIM[data.publishedTrimester || 1]}.`
              : "معاينة الأستاذ: الصفحة مغلقة للعامة. افتحها من لوحة التحكم."}
          </span>
          <span className="flex gap-1">
            {([1, 2, 3] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPreview(t)}
                className={`px-2 py-1 rounded-lg font-black ${s.trimester === t ? "bg-slate-900 text-white" : "bg-white text-slate-700 border border-slate-200"}`}
              >
                {TRIM[t]}
              </button>
            ))}
          </span>
        </div>
      )}

      <header className="space-y-1 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-black text-emerald-700">
          <BarChart3 className="w-4 h-4" /> الرياضيات · {TRIM[s.trimester]}
        </div>
        <h1 className="text-2xl font-black text-slate-900">مستوى الأفواج</h1>
        <p className="text-xs font-bold text-slate-500">متوسطة المجاهد باهي علي — حي المنظر الجميل</p>
      </header>

      <div className="flex items-start gap-2 rounded-2xl border border-sky-200 bg-sky-50 p-3 text-[11px] font-bold text-sky-800">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          أرقام مجمّعة فقط: لا أسماء، ولا نقطة أي تلميذ، ولا أعلى أو أدنى علامة. الشرائح التي فيها تلميذ أو اثنان تُدمج مع جارتها.
          لمعرفة نقاط ابنك استعمل <Link href="/grades" className="underline font-black">كشف النقاط</Link>.
        </span>
      </div>

      {!s.overall.suppressed && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Stat label="معدل كل الأفواج" value={fmt(s.overall.mean)} tone={avgTone(s.overall.mean)} />
          <Stat label="نسبة النجاح" value={`${fmt(s.overall.passRate)}%`} tone="text-emerald-700" />
          <Stat label="14 فما فوق" value={`${fmt(s.overall.excellentRate)}%`} tone="text-indigo-700" />
          <Stat label="عدد التلاميذ" value={String(s.overall.count)} />
        </div>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-black text-slate-800">معدل كل فوج</h2>
        <MeanBars rows={s.classes} />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-black text-slate-800">بطاقة كل فوج</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {s.classes.map((g) => (
            <ClassCard key={g.label} g={g} />
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-black text-slate-800">مقارنة المتوسطات</h2>
        <CompareTable rows={tableRows} />
        <p className="text-[10px] font-bold text-slate-400">
          المعدل والمراقبة محسوبان بالتقويم المعتمد. يظهر «—» حين لم يُرصد المقياس لعدد كافٍ من التلاميذ.
        </p>
      </section>

      {s.classes.length === 0 && (
        <p className="text-center text-sm font-bold text-slate-500">لا توجد نتائج مرصودة لهذا الفصل بعد.</p>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 px-3 py-5">
      <div className="mx-auto max-w-3xl space-y-4">
        <Link href="/grades" className="inline-flex items-center gap-1 text-xs font-black text-slate-500 hover:text-slate-800">
          <ArrowRight className="w-4 h-4" /> كشف النقاط
        </Link>
        {children}
      </div>
    </main>
  );
}
