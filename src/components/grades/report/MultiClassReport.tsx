"use client";

import { useEffect, useMemo, useState } from "react";
import { MAIN_METRICS, levelOf, metricsWithData, normCls, type MetricKey, type ReportRow } from "@/lib/classReport";
import { CLASS_COLORS, MEASURES, type Measure } from "./ReportSections";
import ReportDocument, { defaultOptions, optionsToQuery, SECTIONS, type ReportOptions, type SectionId } from "./ReportDocument";

type Props = { rows: ReportRow[]; classes: string[]; trimester: 1 | 2 | 3; loading?: boolean };

function Chip({ on, color = "#0f172a", onClick, children }: { on: boolean; color?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-xl text-xs font-black border-2 transition ${on ? "text-white shadow-xs" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}
      style={on ? { background: color, borderColor: color } : undefined}
    >
      {children}
    </button>
  );
}

export default function MultiClassReport({ rows, classes, trimester, loading }: Props) {
  const withData = useMemo(() => classes.filter((c) => rows.some((r) => normCls(r.className) === normCls(c))), [classes, rows]);
  const [opts, setOpts] = useState<ReportOptions>(() => defaultOptions(withData, trimester));

  // مزامنة الفصل والأفواج المتاحة
  useEffect(() => setOpts((o) => ({ ...o, trimester })), [trimester]);
  useEffect(() => {
    setOpts((o) => {
      const kept = o.classes.filter((c) => withData.includes(c));
      return { ...o, classes: kept.length ? kept : withData };
    });
  }, [withData]);

  const set = <K extends keyof ReportOptions>(k: K, v: ReportOptions[K]) => setOpts((o) => ({ ...o, [k]: v }));
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const availableMetrics = useMemo(() => metricsWithData(rows, MAIN_METRICS), [rows]);
  const levels = useMemo(() => Array.from(new Set(withData.map(levelOf))).filter(Boolean).sort(), [withData]);

  const openPrint = () => {
    window.open(`/admin/grades/report?${optionsToQuery(opts)}`, "_blank", "noopener");
  };

  if (loading && rows.length === 0) {
    return <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-sm font-bold text-slate-400">جارٍ تحميل نقاط الأفواج…</div>;
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-3">
        {/* الأفواج */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black text-slate-700 w-24">الأفواج:</span>
          {withData.map((c) => (
            <Chip
              key={c}
              on={opts.classes.includes(c)}
              color={CLASS_COLORS[withData.indexOf(c) % CLASS_COLORS.length]}
              onClick={() => {
                const next = toggle(opts.classes, c);
                if (next.length) set("classes", withData.filter((x) => next.includes(x)));
              }}
            >
              {c}
            </Chip>
          ))}
          <span className="mx-1 h-5 w-px bg-slate-200" />
          <button type="button" onClick={() => set("classes", withData)} className="text-[11px] font-black text-emerald-700 hover:underline">
            الكل
          </button>
          {levels.length > 1 &&
            levels.map((l) => (
              <button key={l} type="button" onClick={() => set("classes", withData.filter((c) => levelOf(c) === l))} className="text-[11px] font-black text-emerald-700 hover:underline">
                {l === "1" ? "أولى متوسط فقط" : l === "2" ? "ثانية متوسط فقط" : `${l}م فقط`}
              </button>
            ))}
        </div>

        {/* التقييمات */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black text-slate-700 w-24">التقييمات:</span>
          {availableMetrics.map((m) => (
            <Chip
              key={m.key}
              on={opts.metrics.includes(m.key)}
              onClick={() => {
                const next = toggle(opts.metrics, m.key);
                if (next.length) set("metrics", MAIN_METRICS.map((x) => x.key).filter((k) => next.includes(k)));
              }}
            >
              {m.short}
            </Chip>
          ))}
        </div>

        {/* مقياس المقارنة */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black text-slate-700 w-24">المقارنة بـ:</span>
          {MEASURES.map((m) => (
            <Chip key={m.id} on={opts.measure === m.id} onClick={() => set("measure", m.id as Measure)}>
              {m.label}
            </Chip>
          ))}
        </div>

        {/* لوحة الشرف */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-700">
          <span className="font-black w-24">لوحة الشرف:</span>
          <select value={opts.honorMetric} onChange={(e) => set("honorMetric", e.target.value as MetricKey)} className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white">
            {availableMetrics.map((m) => (
              <option key={m.key} value={m.key}>
                حسب {m.label}
              </option>
            ))}
          </select>
          <select value={opts.honorN} onChange={(e) => set("honorN", Number(e.target.value))} className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white">
            {[3, 5, 10].map((n) => (
              <option key={n} value={n}>
                أفضل {n}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={opts.honorPooled} onChange={(e) => set("honorPooled", e.target.checked)} className="w-4 h-4 accent-emerald-600" />
            ترتيب موحّد للأفواج المختارة مجتمعة
          </label>
        </div>

        {/* الأقسام + التقرير */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
            <span className="font-black">أقسام التقرير:</span>
            {SECTIONS.map((s) => (
              <label key={s.id} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={opts.sections.includes(s.id)}
                  onChange={() => {
                    const next = toggle(opts.sections, s.id as SectionId);
                    if (next.length) set("sections", SECTIONS.map((x) => x.id).filter((k) => next.includes(k)));
                  }}
                  className="w-4 h-4 accent-emerald-600"
                />
                {s.label}
              </label>
            ))}
          </div>
          <button type="button" onClick={openPrint} className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-black">
            🖨️ فتح التقرير الرسمي (طباعة / PDF)
          </button>
        </div>
      </div>

      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <ReportDocument rows={rows} options={opts} />
      </div>
    </div>
  );
}
