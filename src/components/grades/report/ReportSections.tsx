"use client";

// أقسام عرض مشتركة بين لوحة الإحصائيات والتقرير الرسمي القابل للطباعة (PDF).
// عرض فقط: تُمرَّر لها البيانات المحسوبة. الرسوم SVG لتُطبع بوضوح.
import {
  BAND_COLORS,
  bandLabels,
  COMPONENT_METRICS,
  honorBoard,
  metricDef,
  metricsWithData,
  summarize,
  type ClassBlock,
  type MetricDef,
  type MetricKey,
  type ReportRow,
  type Summary,
} from "@/lib/classReport";

export const CLASS_COLORS = ["#4f46e5", "#0891b2", "#d97706", "#db2777", "#059669", "#7c3aed"];
export const POOLED_COLOR = "#334155";

export const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "—" : String(n).replace(".", ","));
const pctTxt = (n: number | null) => (n === null ? "—" : `${n}%`);

export type Measure = "mean" | "passRate" | "goodRate";
export const MEASURES: { id: Measure; label: string }[] = [
  { id: "mean", label: "المعدل" },
  { id: "passRate", label: "نسبة النجاح (≥ النصف)" },
  { id: "goodRate", label: "نسبة الجيد (≥ 15/20)" },
];
const measureVal = (s: Summary, m: Measure): number | null => (m === "mean" ? s.mean : m === "passRate" ? s.passRate : s.goodRate);

export function SectionTitle({ n, title, sub }: { n?: number; title: string; sub?: string }) {
  return (
    <div className="flex items-end justify-between gap-2 border-b-2 border-slate-800 pb-1.5 mb-3">
      <h2 className="text-base font-black text-slate-900">
        {n !== undefined && <span className="text-emerald-700">{n}. </span>}
        {title}
      </h2>
      {sub && <span className="text-[11px] font-bold text-slate-500">{sub}</span>}
    </div>
  );
}

function BandLegend({ max = 20 }: { max?: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-slate-600">
      {bandLabels(max).map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: BAND_COLORS[i] }} />
          {l}
        </span>
      ))}
    </div>
  );
}

/** شريط 100% مكدّس لتوزيع الشرائح */
function BandBar({ s, height = 18 }: { s: Summary; height?: number }) {
  if (!s.recorded) return <div className="rounded bg-slate-100 text-[10px] text-slate-400 font-bold text-center" style={{ height }}>لا بيانات</div>;
  return (
    <div className="flex w-full overflow-hidden rounded" style={{ height }} dir="rtl">
      {s.bands.map((c, i) =>
        c ? (
          <div
            key={i}
            title={`${bandLabels(s.max)[i]}: ${c}`}
            className="flex items-center justify-center text-[9px] font-black text-white"
            style={{ width: `${(c / s.recorded) * 100}%`, background: BAND_COLORS[i], printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
          >
            {(c / s.recorded) * 100 >= 7 ? `${Math.round((c / s.recorded) * 100)}%` : ""}
          </div>
        ) : null
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. المستوى العام لكل التلاميذ المختارين (بلا تفريق بين الأفواج)
// ---------------------------------------------------------------------------

export function GeneralLevel({ rows, metrics, classesLabel }: { rows: ReportRow[]; metrics: MetricDef[]; classesLabel: string }) {
  const sums = metrics.map((m) => summarize(rows, m.key));
  return (
    <div className="space-y-3">
      <div className="text-[11px] font-bold text-slate-600">
        كل تلاميذ {classesLabel} مجتمعين: <span className="font-black text-slate-900">{rows.length} تلميذ</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-center border border-slate-300 min-w-[620px]">
          <thead className="bg-slate-100 font-black text-slate-700">
            <tr>
              <th className="p-1.5 text-right border border-slate-300">التقييم</th>
              <th className="p-1.5 border border-slate-300">المرصودون</th>
              <th className="p-1.5 border border-slate-300">المعدل</th>
              <th className="p-1.5 border border-slate-300">الوسيط</th>
              <th className="p-1.5 border border-slate-300">أعلى</th>
              <th className="p-1.5 border border-slate-300">أدنى</th>
              <th className="p-1.5 border border-slate-300">الانحراف</th>
              <th className="p-1.5 border border-slate-300">النجاح ≥10</th>
              <th className="p-1.5 border border-slate-300">جيد ≥15</th>
              <th className="p-1.5 border border-slate-300">غائب</th>
            </tr>
          </thead>
          <tbody>
            {sums.map((s) => (
              <tr key={s.key} className="font-bold text-slate-800">
                <td className="p-1.5 text-right font-black border border-slate-300">{s.label}</td>
                <td className="p-1.5 border border-slate-300">{s.recorded}</td>
                <td className="p-1.5 font-black border border-slate-300">{fmt(s.mean)}</td>
                <td className="p-1.5 border border-slate-300">{fmt(s.median)}</td>
                <td className="p-1.5 border border-slate-300">{fmt(s.maxScore)}</td>
                <td className="p-1.5 border border-slate-300">{fmt(s.min)}</td>
                <td className="p-1.5 border border-slate-300">{fmt(s.stdDev)}</td>
                <td className={`p-1.5 font-black border border-slate-300 ${(s.passRate ?? 0) >= 50 ? "text-emerald-700" : "text-rose-700"}`}>{pctTxt(s.passRate)}</td>
                <td className="p-1.5 border border-slate-300">{pctTxt(s.goodRate)}</td>
                <td className="p-1.5 border border-slate-300 text-slate-500">{s.absent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-1.5 break-inside-avoid">
        <div className="text-[11px] font-black text-slate-700">توزيع التلاميذ على الشرائح</div>
        {sums.map((s) => (
          <div key={s.key} className="grid grid-cols-[110px_1fr] items-center gap-2">
            <span className="text-[11px] font-black text-slate-800 truncate">{s.label}</span>
            <BandBar s={s} />
          </div>
        ))}
        <BandLegend />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. مقارنة الأفواج
// ---------------------------------------------------------------------------

export function ClassCompare({
  blocks,
  pooledRows,
  metrics,
  measure,
}: {
  blocks: ClassBlock[];
  pooledRows: ReportRow[];
  metrics: MetricDef[];
  measure: Measure;
}) {
  const grid = blocks.map((b) => metrics.map((m) => summarize(b.rows, m.key)));
  const pooled = metrics.map((m) => summarize(pooledRows, m.key));
  const best = metrics.map((_, j) => Math.max(...grid.map((row) => measureVal(row[j], measure) ?? -1)));
  const unit = measure === "mean" ? "" : "%";
  const maxV = measure === "mean" ? 20 : 100;

  // أعمدة مجمّعة: لكل تقييم مجموعة أعمدة، عمود لكل فوج
  const W = 720;
  const H = 260;
  const left = 30;
  const right = 10;
  const bottom = 34;
  const top = 18;
  const gW = (W - left - right) / Math.max(1, metrics.length);
  const bars = blocks.length + (blocks.length > 1 ? 1 : 0);
  const bW = Math.min(30, (gW - 14) / bars);
  const y = (v: number) => H - bottom - (v / maxV) * (H - bottom - top);
  const series = [...blocks.map((b, i) => ({ name: b.className, color: CLASS_COLORS[i % CLASS_COLORS.length], vals: grid[i] }))];
  if (blocks.length > 1) series.push({ name: "الكل", color: POOLED_COLOR, vals: pooled });

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-center border border-slate-300 min-w-[560px]">
          <thead className="bg-slate-100 font-black text-slate-700">
            <tr>
              <th className="p-1.5 text-right border border-slate-300">الفوج</th>
              <th className="p-1.5 border border-slate-300">التلاميذ</th>
              {metrics.map((m) => (
                <th key={m.key} className="p-1.5 border border-slate-300">
                  {m.short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {blocks.map((b, i) => (
              <tr key={b.className} className="font-bold text-slate-800">
                <td className="p-1.5 text-right font-black border border-slate-300">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm ml-1.5 align-middle" style={{ background: CLASS_COLORS[i % CLASS_COLORS.length] }} />
                  {b.className}
                </td>
                <td className="p-1.5 border border-slate-300">{b.rows.length}</td>
                {grid[i].map((s, j) => {
                  const v = measureVal(s, measure);
                  const isBest = blocks.length > 1 && v !== null && v === best[j];
                  return (
                    <td key={s.key} className={`p-1.5 border border-slate-300 ${isBest ? "bg-emerald-50 font-black text-emerald-800" : ""}`}>
                      {v === null ? "—" : `${fmt(v)}${unit}`}
                      {isBest && " ★"}
                    </td>
                  );
                })}
              </tr>
            ))}
            {blocks.length > 1 && (
              <tr className="font-black text-slate-900 bg-slate-50">
                <td className="p-1.5 text-right border border-slate-300">كل الأفواج المختارة</td>
                <td className="p-1.5 border border-slate-300">{pooledRows.length}</td>
                {pooled.map((s) => {
                  const v = measureVal(s, measure);
                  return (
                    <td key={s.key} className="p-1.5 border border-slate-300">
                      {v === null ? "—" : `${fmt(v)}${unit}`}
                    </td>
                  );
                })}
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="break-inside-avoid">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-black mb-1">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1" style={{ color: s.color }}>
              <span className="w-3 h-3 rounded-sm" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto text-slate-900" role="img" aria-label="مقارنة الأفواج">
          {(measure === "mean" ? [5, 10, 15, 20] : [25, 50, 75, 100]).map((t) => (
            <g key={t}>
              <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke={t === maxV / 2 ? "#f43f5e" : "#e2e8f0"} strokeDasharray={t === maxV / 2 ? "5 4" : undefined} />
              <text x={left - 4} y={y(t) + 4} fontSize={10} textAnchor="end" fill="#64748b">
                {t}
              </text>
            </g>
          ))}
          {metrics.map((m, j) => {
            const gx = W - right - gW * j - gW / 2; // من اليمين
            const start = gx + (bars * bW) / 2;
            return (
              <g key={m.key}>
                {series.map((s, k) => {
                  const v = measureVal(s.vals[j], measure);
                  if (v === null) return null;
                  const x = start - (k + 1) * bW;
                  return (
                    <g key={s.name}>
                      <rect x={x + 1} y={y(v)} width={bW - 2} height={H - bottom - y(v)} rx={3} fill={s.color}>
                        <title>{`${s.name} — ${m.label}: ${fmt(v)}${unit}`}</title>
                      </rect>
                      {bW >= 18 && (
                        <text x={x + bW / 2} y={y(v) - 3} fontSize={9} fontWeight={800} textAnchor="middle" fill="currentColor">
                          {fmt(v)}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text x={gx} y={H - 12} fontSize={12} fontWeight={900} textAnchor="middle" fill="currentColor">
                  {m.short}
                </text>
              </g>
            );
          })}
          <line x1={left} x2={W - right} y1={H - bottom} y2={H - bottom} stroke="#94a3b8" />
        </svg>
      </div>

      {/* توزيع الشرائح لكل فوج في التقييم الأول المختار */}
      <div className="space-y-1.5 break-inside-avoid">
        {metrics.slice(0, 3).map((m) => (
          <div key={m.key} className="space-y-1">
            <div className="text-[11px] font-black text-slate-700">توزيع الشرائح — {m.label}</div>
            {blocks.map((b) => (
              <div key={b.className} className="grid grid-cols-[110px_1fr] items-center gap-2">
                <span className="text-[11px] font-bold text-slate-700">{b.className}</span>
                <BandBar s={summarize(b.rows, m.key)} height={14} />
              </div>
            ))}
          </div>
        ))}
        <BandLegend />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. عناصر التقويم المستمر (السلوك، الاستجوابات، الوظائف، الكراس…)
// ---------------------------------------------------------------------------

export function ComponentsSection({ blocks, pooledRows }: { blocks: ClassBlock[]; pooledRows: ReportRow[] }) {
  const comps = metricsWithData(pooledRows, COMPONENT_METRICS);
  if (!comps.length) return <div className="text-xs font-bold text-slate-400">لم تُرصد عناصر التقويم بعد.</div>;
  const pooled = comps.map((m) => summarize(pooledRows, m.key));
  const per = blocks.map((b) => comps.map((m) => summarize(b.rows, m.key)));

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-center border border-slate-300 min-w-[640px]">
          <thead className="bg-slate-100 font-black text-slate-700">
            <tr>
              <th className="p-1.5 text-right border border-slate-300">العنصر</th>
              <th className="p-1.5 border border-slate-300">السلم</th>
              <th className="p-1.5 border border-slate-300">المتوسط (الكل)</th>
              <th className="p-1.5 border border-slate-300">العلامة الكاملة</th>
              <th className="p-1.5 border border-slate-300">صفر</th>
              {blocks.length > 1 &&
                blocks.map((b, i) => (
                  <th key={b.className} className="p-1.5 border border-slate-300" style={{ color: CLASS_COLORS[i % CLASS_COLORS.length] }}>
                    {b.className}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {pooled.map((s, j) => (
              <tr key={s.key} className="font-bold text-slate-800">
                <td className="p-1.5 text-right font-black border border-slate-300">{s.label}</td>
                <td className="p-1.5 border border-slate-300">/{s.max}</td>
                <td className="p-1.5 border border-slate-300">
                  <span className="font-black">{fmt(s.mean)}</span> <span className="text-slate-500">({pctTxt(s.meanPct)})</span>
                </td>
                <td className="p-1.5 border border-slate-300">
                  {s.fullMark} <span className="text-slate-500">({s.recorded ? Math.round((s.fullMark / s.recorded) * 100) : 0}%)</span>
                </td>
                <td className="p-1.5 border border-slate-300">{s.zero}</td>
                {blocks.length > 1 &&
                  per.map((row, i) => (
                    <td key={blocks[i].className} className="p-1.5 border border-slate-300">
                      {fmt(row[j].mean)}
                    </td>
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* أشرطة أفقية: المتوسط كنسبة من السلم، مع علامة لكل فوج */}
      <div className="space-y-2 break-inside-avoid">
        <div className="text-[11px] font-black text-slate-700">المتوسط كنسبة من العلامة الكاملة {blocks.length > 1 ? "(الشريط = الكل، النقاط = الأفواج)" : ""}</div>
        {pooled.map((s, j) => (
          <div key={s.key} className="grid grid-cols-[110px_1fr_44px] items-center gap-2">
            <span className="text-[11px] font-black text-slate-800 truncate">{s.label}</span>
            <div className="relative h-4 rounded bg-slate-100" dir="ltr">
              <div
                className="absolute inset-y-0 right-0 rounded"
                style={{ width: `${s.meanPct ?? 0}%`, background: (s.meanPct ?? 0) >= 50 ? "#10b981" : "#f97316", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
              />
              {blocks.length > 1 &&
                per.map((row, i) =>
                  row[j].meanPct === null ? null : (
                    <span
                      key={blocks[i].className}
                      title={`${blocks[i].className}: ${row[j].meanPct}%`}
                      className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border border-white"
                      style={{ right: `calc(${row[j].meanPct}% - 5px)`, background: CLASS_COLORS[i % CLASS_COLORS.length], printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
                    />
                  )
                )}
            </div>
            <span className="text-[11px] font-black text-slate-800">{pctTxt(s.meanPct)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. لوحة الشرف
// ---------------------------------------------------------------------------

const MEDAL = ["🥇", "🥈", "🥉"];

function HonorList({ title, entries, showClass, color }: { title: string; entries: ReturnType<typeof honorBoard>; showClass: boolean; color: string }) {
  return (
    <div className="rounded-xl border-2 p-2.5 break-inside-avoid" style={{ borderColor: color }}>
      <div className="text-xs font-black mb-1.5" style={{ color }}>
        {title}
      </div>
      {entries.length === 0 ? (
        <div className="text-[11px] text-slate-400 font-bold">لا توجد علامات</div>
      ) : (
        <ol className="space-y-0.5 text-xs">
          {entries.map((e, i) => (
            <li key={`${e.name}-${e.className}-${i}`} className="flex items-center justify-between gap-2 font-bold text-slate-800">
              <span className="truncate">
                <span className="inline-block w-6 text-center">{MEDAL[e.rank - 1] || `${e.rank}.`}</span>
                {e.name}
                {showClass && <span className="text-[10px] text-slate-500 mr-1">({e.className})</span>}
              </span>
              <span className="font-black tabular-nums">{fmt(e.score)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function HonorSection({
  blocks,
  pooledRows,
  metric,
  n,
  showPooled,
}: {
  blocks: ClassBlock[];
  pooledRows: ReportRow[];
  metric: MetricKey;
  n: number;
  showPooled: boolean;
}) {
  const def = metricDef(metric);
  return (
    <div className="space-y-3">
      <div className="text-[11px] font-bold text-slate-600">
        الترتيب حسب: <span className="font-black text-slate-900">{def.label}</span> • أفضل {n} (المتساوون في العلامة يأخذون نفس المرتبة)
      </div>
      {showPooled && blocks.length > 1 && (
        <HonorList title={`🏆 الأفضل في ${blocks.map((b) => b.className).join(" و ")} مجتمعة`} entries={honorBoard(pooledRows, metric, n)} showClass color={POOLED_COLOR} />
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {blocks.map((b, i) => (
          <HonorList key={b.className} title={`فوج ${b.className}`} entries={honorBoard(b.rows, metric, n)} showClass={false} color={CLASS_COLORS[i % CLASS_COLORS.length]} />
        ))}
      </div>
    </div>
  );
}
