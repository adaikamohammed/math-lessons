"use client";

import { useMemo, useState } from "react";
import type { DaysReport } from "@/lib/dayStats";

type Day = DaysReport["days"][number];
type Metric = "uniqueDevices" | "sessions" | "pageViews";

const METRICS: { key: Metric; label: string }[] = [
  { key: "uniqueDevices", label: "أجهزة فريدة" },
  { key: "sessions", label: "زيارات" },
  { key: "pageViews", label: "صفحات" },
];
const AR_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const MONTHS = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
// خمس درجات من الخضر (الأولى = لا شيء)
const LEVELS = ["bg-slate-100", "bg-emerald-200", "bg-emerald-400", "bg-emerald-600", "bg-emerald-800"];

function level(v: number, max: number): number {
  if (v <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((v / max) * 4)));
}

const dow = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

function Legend() {
  return (
    <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500" dir="ltr">
      <span>أقل</span>
      {LEVELS.map((c) => <i key={c} className={`w-3 h-3 rounded-sm ${c}`} />)}
      <span>أكثر</span>
    </div>
  );
}

/** خريطة حرارية على نمط GitHub: عمود لكل أسبوع وصف لكل يوم من أيام الأسبوع. */
export function CalendarHeatmap({ days, selected, onSelect }: { days: Day[]; selected?: string; onSelect: (d: string) => void }) {
  const [metric, setMetric] = useState<Metric>("uniqueDevices");
  const { weeks, max, monthLabels } = useMemo(() => {
    const cols: (Day | null)[][] = [];
    let col: (Day | null)[] = [];
    days.forEach((d, i) => {
      const w = dow(d.date);
      if (i === 0) col = Array(w).fill(null);
      col.push(d);
      if (w === 6) { cols.push(col); col = []; }
    });
    if (col.length) { while (col.length < 7) col.push(null); cols.push(col); }
    const labels = cols.map((c, i) => {
      const first = c.find(Boolean);
      if (!first) return "";
      const m = Number(first.date.slice(5, 7)) - 1;
      const prev = i > 0 ? cols[i - 1].find(Boolean) : null;
      return !prev || Number(prev.date.slice(5, 7)) - 1 !== m ? MONTHS[m] : "";
    });
    return { weeks: cols, max: Math.max(0, ...days.map((d) => d[metric])), monthLabels: labels };
  }, [days, metric]);

  return (
    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h5 className="text-xs font-black text-slate-700">خريطة النشاط (آخر {days.length} يوماً)</h5>
        <div className="flex rounded-lg border border-slate-200 overflow-hidden text-[11px] font-black">
          {METRICS.map((m) => (
            <button key={m.key} onClick={() => setMetric(m.key)} className={`px-2.5 py-1 ${metric === m.key ? "bg-emerald-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto pb-1" dir="ltr">
        <div className="inline-flex gap-1">
          <div className="flex flex-col gap-[3px] pt-4 pr-1 text-[9px] font-bold text-slate-500" dir="rtl">
            {AR_DAYS.map((n, i) => <span key={n} className="h-3 leading-3">{i % 2 === 0 ? n : ""}</span>)}
          </div>
          {weeks.map((c, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              <span className="h-3 text-[9px] font-bold text-slate-500 whitespace-nowrap" dir="rtl">{monthLabels[wi]}</span>
              {c.map((d, di) =>
                d ? (
                  <button
                    key={di}
                    onClick={() => onSelect(d.date)}
                    title={`${AR_DAYS[di]} ${d.date}: ${d[metric]}`}
                    aria-label={`${d.date}: ${d[metric]}`}
                    className={`w-3 h-3 rounded-sm ${LEVELS[level(d[metric], max)]} ${d.date === selected ? "ring-2 ring-slate-900 ring-offset-1" : ""}`}
                  />
                ) : (
                  <span key={di} className="w-3 h-3" />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-[10px] text-slate-500">اضغط مربعاً لعرض تفصيل ذلك اليوم.</span>
        <Legend />
      </div>
    </div>
  );
}

/** خريطة يوم الأسبوع × الساعة: متى يدخل التلاميذ عادةً (مجموع الأجهزة الجديدة في كل ساعة). */
export function WeekHourHeatmap({ days }: { days: Day[] }) {
  const { grid, max } = useMemo(() => {
    const g = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
    for (const d of days) {
      const w = dow(d.date);
      d.hours.forEach((v, h) => { g[w][h] += v; });
    }
    return { grid: g, max: Math.max(0, ...g.flat()) };
  }, [days]);

  return (
    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
      <h5 className="text-xs font-black text-slate-700">متى يدخلون عادةً؟ (يوم الأسبوع × الساعة)</h5>
      <div className="overflow-x-auto" dir="ltr">
        <div className="inline-block">
          <div className="flex gap-[3px] pl-14 mb-0.5">
            {Array.from({ length: 24 }, (_, h) => (
              <span key={h} className="w-4 text-center text-[9px] font-bold text-slate-500">{h % 3 === 0 ? String(h).padStart(2, "0") : ""}</span>
            ))}
          </div>
          {grid.map((row, w) => (
            <div key={w} className="flex items-center gap-[3px] mb-[3px]">
              <span className="w-14 text-[10px] font-bold text-slate-600 text-right pr-2" dir="rtl">{AR_DAYS[w]}</span>
              {row.map((v, h) => (
                <i
                  key={h}
                  title={`${AR_DAYS[w]} ${String(h).padStart(2, "0")}:00 — ${v}`}
                  className={`w-4 h-4 rounded-sm ${LEVELS[level(v, max)]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-end"><Legend /></div>
    </div>
  );
}
