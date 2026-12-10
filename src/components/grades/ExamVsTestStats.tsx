"use client";

import { useMemo, useState } from "react";
import {
  BANDS,
  CATEGORY_META,
  CATEGORY_ORDER,
  categorize,
  categoryText,
  compareByClass,
  DEFAULT_RULES,
  maskCount,
  pct,
  studentPairs,
  THRESHOLDS,
  type CategoryKey,
  type CategoryRules,
  type ClassComparison,
  type CompareKey,
  type CompareRow,
  type Pair,
  type SeriesStats,
} from "@/lib/gradeComparison";
import { renderComparisonPng } from "@/lib/comparisonImage";

const TEST_COLOR = "#6366f1";
const EXAM_COLOR = "#059669";
const ALL = "__all__";

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "—" : String(n).replace(".", ","));

type Props = {
  rows: CompareRow[];
  classes: string[];
  trimester: number;
  loading?: boolean;
};

export default function ExamVsTestStats({ rows, classes, trimester, loading }: Props) {
  const [view, setView] = useState<"general" | "detailed">("general");
  const [testKey, setTestKey] = useState<CompareKey>("test1Score");
  const [scope, setScope] = useState<string>(ALL);
  const [mask, setMask] = useState(true);
  const [rules, setRules] = useState<CategoryRules>(DEFAULT_RULES);
  const [exporting, setExporting] = useState(false);

  const testLabel = testKey === "test2Score" ? "الفرض 2" : "الفرض";
  const hasTest2 = useMemo(() => rows.some((r) => r.test2Score !== undefined && r.test2Score !== null && r.test2Score !== ""), [rows]);

  const { perClass, overall } = useMemo(() => compareByClass(rows, testKey, classes), [rows, testKey, classes]);
  const shown: ClassComparison[] = scope === ALL ? perClass : perClass.filter((c) => c.className === scope);

  const scopedRows = useMemo(
    () => (scope === ALL ? rows : rows.filter((r) => (r.className || "").replace(/\s+/g, "") === scope.replace(/\s+/g, ""))),
    [rows, scope]
  );
  const cat = useMemo(() => categorize(studentPairs(scopedRows, testKey), rules), [scopedRows, testKey, rules]);

  const exportImage = async () => {
    setExporting(true);
    try {
      const blocks = scope === ALL && perClass.length > 1 ? [...perClass, overall] : shown;
      const blob = await renderComparisonPng({
        blocks,
        testLabel,
        trimester,
        mask,
        teacherName: "الأستاذ محمد عدايكة",
        schoolName: "متوسطة المجاهد باهي علي — الوادي",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `مقارنة_${testLabel}_والاختبار_${scope === ALL ? "كل_الأفواج" : scope}_ف${trimester}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e: any) {
      alert(e?.message || "تعذر توليد الصورة");
    } finally {
      setExporting(false);
    }
  };

  if (loading && rows.length === 0) {
    return <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-sm font-bold text-slate-400">جارٍ تحميل نقاط الأفواج…</div>;
  }

  return (
    <div className="space-y-4" dir="rtl">
      {/* شريط التحكم */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3 justify-between">
        <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => setView("general")}
            className={`px-3.5 py-1.5 rounded-xl transition ${view === "general" ? "bg-white text-emerald-800 font-black shadow-xs" : "text-slate-600"}`}
          >
            📊 إحصائيات عامة (بلا أسماء)
          </button>
          <button
            type="button"
            onClick={() => setView("detailed")}
            className={`px-3.5 py-1.5 rounded-xl transition ${view === "detailed" ? "bg-white text-rose-700 font-black shadow-xs" : "text-slate-600"}`}
          >
            🔐 تفصيل بالأسماء (للأستاذ فقط)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <select
            value={testKey}
            onChange={(e) => setTestKey(e.target.value as CompareKey)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white"
          >
            <option value="test1Score">الفرض 1 ↔ الاختبار</option>
            {hasTest2 && <option value="test2Score">الفرض 2 ↔ الاختبار</option>}
          </select>
          <select value={scope} onChange={(e) => setScope(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white">
            <option value={ALL}>كل الأفواج</option>
            {perClass.map((c) => (
              <option key={c.className} value={c.className}>
                {c.className}
              </option>
            ))}
          </select>
        </div>
      </div>

      {perClass.length === 0 ? (
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-sm font-bold text-slate-400">لا توجد نقاط مرصودة لهذا الفصل بعد.</div>
      ) : view === "general" ? (
        <>
          {/* زر الصورة وخيار الحماية */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-bold text-emerald-900 cursor-pointer">
              <input type="checkbox" checked={mask} onChange={(e) => setMask(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
              إخفاء الأعداد الصغيرة (1 أو 2) بعبارة «أقل من 3» حمايةً للخصوصية
            </label>
            <button
              type="button"
              onClick={exportImage}
              disabled={exporting}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black disabled:opacity-50"
            >
              {exporting ? "جارٍ التوليد…" : `📸 حفظ صورة للأولياء (${scope === ALL ? "كل الأفواج" : scope})`}
            </button>
          </div>

          <ThresholdTable blocks={scope === ALL && perClass.length > 1 ? [...perClass, overall] : shown} testLabel={testLabel} mask={mask} />

          {scope === ALL && perClass.length > 1 && <ClassBars blocks={perClass} testLabel={testLabel} />}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {shown.map((c) => (
              <ClassCard key={c.className} blk={c} testLabel={testLabel} mask={mask} />
            ))}
          </div>
        </>
      ) : (
        <Detailed cat={cat} rules={rules} setRules={setRules} testLabel={testLabel} title={scope === ALL ? "كل الأفواج" : scope} pairs={studentPairs(scopedRows, testKey)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// جدول العتبات
// ---------------------------------------------------------------------------

function ThresholdTable({ blocks, testLabel, mask }: { blocks: ClassComparison[]; testLabel: string; mask: boolean }) {
  const cell = (count: number, s: SeriesStats) => {
    const m = maskCount(count, mask);
    return m === String(count) ? (
      <>
        <span className="font-black">{count}</span> <span className="text-[10px] text-slate-400">({pct(count, s.recorded)}%)</span>
      </>
    ) : (
      <span className="text-[10px] text-slate-500">{m}</span>
    );
  };
  const arrow = (a: number | null, b: number | null) =>
    a === null || b === null || a === b ? null : b > a ? <span className="text-emerald-600">▲</span> : <span className="text-rose-600">▼</span>;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-x-auto">
      <div className="px-4 pt-4 pb-2 text-sm font-black text-slate-900">كم تلميذاً في كل عتبة؟ ({testLabel} مقابل الاختبار)</div>
      <table className="w-full text-xs text-center min-w-[680px]">
        <thead>
          <tr className="bg-slate-50 text-slate-600 font-black">
            <th className="py-2 px-2 text-right">الفوج</th>
            <th className="py-2 px-2">التقييم</th>
            {THRESHOLDS.map((t) => (
              <th key={t} className="py-2 px-2">≥ {t}</th>
            ))}
            <th className="py-2 px-2">&lt; 10</th>
            <th className="py-2 px-2">&lt; 5</th>
            <th className="py-2 px-2">المعدل</th>
            <th className="py-2 px-2">الوسيط</th>
            <th className="py-2 px-2">النجاح</th>
            <th className="py-2 px-2">غائب</th>
          </tr>
        </thead>
        <tbody>
          {blocks.map((b) => {
            const isAll = b.className === "كل الأفواج";
            return (["test", "exam"] as const).map((k, i) => {
              const s = b[k];
              return (
                <tr key={`${b.className}-${k}`} className={`${i === 1 ? "border-b-2 border-slate-200" : ""} ${isAll ? "bg-amber-50/60" : ""}`}>
                  {i === 0 && (
                    <td rowSpan={2} className="py-2 px-2 text-right font-black text-slate-900">
                      {b.className}
                      <div className="text-[10px] text-slate-400 font-bold">{b.total} تلميذ</div>
                    </td>
                  )}
                  <td className="py-2 px-2 font-black" style={{ color: k === "test" ? TEST_COLOR : EXAM_COLOR }}>
                    {k === "test" ? testLabel : "الاختبار"}
                  </td>
                  {THRESHOLDS.map((t) => (
                    <td key={t} className="py-2 px-2">
                      {cell(s.atLeast[t], s)}
                    </td>
                  ))}
                  <td className="py-2 px-2">{cell(s.below10, s)}</td>
                  <td className="py-2 px-2">{cell(s.below5, s)}</td>
                  <td className="py-2 px-2 font-black">
                    {fmt(s.mean)} {k === "exam" && arrow(b.test.mean, b.exam.mean)}
                  </td>
                  <td className="py-2 px-2">{fmt(s.median)}</td>
                  <td className="py-2 px-2 font-black">
                    {s.passRate === null ? "—" : `${s.passRate}%`} {k === "exam" && arrow(b.test.passRate, b.exam.passRate)}
                  </td>
                  <td className="py-2 px-2 text-slate-500">{s.absent}</td>
                </tr>
              );
            });
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// أعمدة مجمّعة لكل الأفواج
// ---------------------------------------------------------------------------

function ClassBars({ blocks, testLabel }: { blocks: ClassComparison[]; testLabel: string }) {
  const [metric, setMetric] = useState<"mean" | "passRate">("mean");
  const max = metric === "mean" ? 20 : 100;
  const val = (s: SeriesStats) => (metric === "mean" ? s.mean : s.passRate) ?? 0;
  const W = 640;
  const H = 240;
  const groupW = (W - 40) / blocks.length;
  const barW = Math.min(46, groupW / 3);
  const y = (v: number) => H - 30 - (v / max) * (H - 60);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-black text-slate-900">مقارنة الأفواج: {testLabel} مقابل الاختبار</div>
        <div className="inline-flex p-0.5 rounded-xl bg-slate-100 text-[11px] font-bold">
          {(["mean", "passRate"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMetric(m)} className={`px-3 py-1 rounded-lg ${metric === m ? "bg-white shadow-xs font-black" : "text-slate-500"}`}>
              {m === "mean" ? "المعدل" : "نسبة النجاح"}
            </button>
          ))}
        </div>
      </div>
      <Legend testLabel={testLabel} />
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto text-slate-900" role="img" aria-label="أعمدة مقارنة الأفواج">
        {(metric === "mean" ? [10] : [50]).map((t) => (
          <g key={t}>
            <line x1={20} x2={W - 20} y1={y(t)} y2={y(t)} stroke="#f43f5e" strokeDasharray="5 5" />
            <text x={W - 20} y={y(t) - 4} fontSize={11} fill="#f43f5e" textAnchor="end">
              {metric === "mean" ? "10" : "50%"}
            </text>
          </g>
        ))}
        <line x1={20} x2={W - 20} y1={H - 30} y2={H - 30} stroke="#cbd5e1" />
        {blocks.map((b, i) => {
          const cx = W - 20 - groupW * i - groupW / 2; // RTL
          return (
            <g key={b.className}>
              {[
                { s: b.test, c: TEST_COLOR, dx: barW / 2 + 3 },
                { s: b.exam, c: EXAM_COLOR, dx: -barW / 2 - 3 },
              ].map(({ s, c, dx }, j) => {
                const v = val(s);
                return (
                  <g key={j}>
                    <rect x={cx + dx - barW / 2} y={y(v)} width={barW} height={H - 30 - y(v)} rx={6} fill={c} opacity={0.9}>
                      <title>{`${b.className} — ${j ? "الاختبار" : testLabel}: ${fmt(v)}${metric === "passRate" ? "%" : ""}`}</title>
                    </rect>
                    <text x={cx + dx} y={y(v) - 5} fontSize={12} fontWeight={800} textAnchor="middle" fill="currentColor">
                      {fmt(v)}
                      {metric === "passRate" ? "%" : ""}
                    </text>
                  </g>
                );
              })}
              <text x={cx} y={H - 10} fontSize={13} fontWeight={900} textAnchor="middle" fill="currentColor">
                {b.className}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// بطاقة فوج: دائرتان + منحنى
// ---------------------------------------------------------------------------

function Legend({ testLabel }: { testLabel: string }) {
  return (
    <div className="flex items-center gap-4 text-[11px] font-black">
      <span className="flex items-center gap-1.5" style={{ color: TEST_COLOR }}>
        <span className="w-3 h-3 rounded-sm" style={{ background: TEST_COLOR }} /> {testLabel}
      </span>
      <span className="flex items-center gap-1.5" style={{ color: EXAM_COLOR }}>
        <span className="w-3 h-3 rounded-sm" style={{ background: EXAM_COLOR }} /> الاختبار
      </span>
    </div>
  );
}

function ClassCard({ blk, testLabel, mask }: { blk: ClassComparison; testLabel: string; mask: boolean }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-black text-slate-900">فوج {blk.className}</div>
        <div className="text-[11px] font-bold text-slate-400">{blk.total} تلميذ</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Donut s={blk.test} label={testLabel} color={TEST_COLOR} mask={mask} />
        <Donut s={blk.exam} label="الاختبار" color={EXAM_COLOR} mask={mask} />
      </div>
      <Curve test={blk.test.curve} exam={blk.exam.curve} testLabel={testLabel} />
    </div>
  );
}

function Donut({ s, label, color, mask }: { s: SeriesStats; label: string; color: string; mask: boolean }) {
  const r = 52;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 140 140" className="w-32 h-32 -rotate-90 text-slate-900" role="img" aria-label={`توزيع ${label}`}>
        <circle cx={70} cy={70} r={r} fill="none" stroke="#e2e8f0" strokeWidth={22} />
        {s.recorded > 0 &&
          s.bands.map((c, i) => {
            if (!c) return null;
            const len = (c / s.recorded) * C;
            const el = (
              <circle key={i} cx={70} cy={70} r={r} fill="none" stroke={BANDS[i].color} strokeWidth={22} strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset}>
                <title>{`${BANDS[i].label}: ${maskCount(c, mask)}`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        <g className="rotate-90" style={{ transformOrigin: "70px 70px" }}>
          <text x={70} y={66} textAnchor="middle" fontSize={14} fontWeight={900} fill={color}>
            {label}
          </text>
          <text x={70} y={86} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">
            {s.passRate === null ? "—" : `نجاح ${s.passRate}%`}
          </text>
        </g>
      </svg>
      <ul className="w-full space-y-0.5 text-[10px] font-bold">
        {BANDS.map((b, i) => (
          <li key={b.key} className="flex items-center justify-between gap-1">
            <span className="flex items-center gap-1 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: b.color }} />
              {b.label}
            </span>
            <span className="text-slate-900">{maskCount(s.bands[i], mask)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Curve({ test, exam, testLabel }: { test: number[]; exam: number[]; testLabel: string }) {
  const W = 420;
  const H = 170;
  const pad = 24;
  const maxY = Math.max(10, ...test, ...exam);
  const px = (i: number) => W - pad - (i + 0.5) * ((W - 2 * pad) / 10); // RTL: 0 يميناً
  const py = (v: number) => H - pad - (v / maxY) * (H - 2 * pad);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(" ");
  const tick = (k: number) => W - pad - k * ((W - 2 * pad) / 10);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Legend testLabel={testLabel} />
        <span className="text-[10px] font-bold text-slate-400">نسبة التلاميذ % حسب العلامة</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="منحنى توزيع العلامات">
        <line x1={pad} x2={W - pad} y1={H - pad} y2={H - pad} stroke="#cbd5e1" />
        <line x1={tick(5)} x2={tick(5)} y1={8} y2={H - pad} stroke="#f43f5e" strokeDasharray="4 4" />
        {Array.from({ length: 11 }, (_, k) => (
          <text key={k} x={tick(k)} y={H - 6} fontSize={10} textAnchor="middle" fill={k === 5 ? "#f43f5e" : "#94a3b8"} fontWeight={700}>
            {k * 2}
          </text>
        ))}
        {[
          { v: test, c: TEST_COLOR, n: testLabel },
          { v: exam, c: EXAM_COLOR, n: "الاختبار" },
        ].map(({ v, c, n }) => (
          <g key={n}>
            <path d={path(v)} fill="none" stroke={c} strokeWidth={3} strokeLinejoin="round" />
            {v.map((y, i) => (
              <circle key={i} cx={px(i)} cy={py(y)} r={3.5} fill={c}>
                <title>{`${n}: ${i * 2}–${i * 2 + 2} → ${fmt(y)}%`}</title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// التفصيل بالأسماء (للأستاذ فقط)
// ---------------------------------------------------------------------------

const TONES: Record<string, string> = {
  emerald: "border-emerald-200 bg-emerald-50/50",
  teal: "border-teal-200 bg-teal-50/50",
  sky: "border-sky-200 bg-sky-50/50",
  amber: "border-amber-200 bg-amber-50/50",
  orange: "border-orange-200 bg-orange-50/50",
  rose: "border-rose-200 bg-rose-50/50",
  slate: "border-slate-200 bg-slate-50",
};

function Detailed({
  cat,
  rules,
  setRules,
  testLabel,
  title,
  pairs,
}: {
  cat: ReturnType<typeof categorize>;
  rules: CategoryRules;
  setRules: (r: CategoryRules) => void;
  testLabel: string;
  title: string;
  pairs: Pair[];
}) {
  const [copied, setCopied] = useState<CategoryKey | null>(null);
  const copy = async (k: CategoryKey) => {
    try {
      await navigator.clipboard.writeText(categoryText(k, cat.groups[k], rules, `${title} (${testLabel} ← الاختبار)`));
      setCopied(k);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      alert("تعذر النسخ");
    }
  };
  const num = (key: keyof CategoryRules, label: string, step: number) => (
    <label className="flex items-center gap-1.5">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        min={0}
        max={20}
        value={rules[key]}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) setRules({ ...rules, [key]: v });
        }}
        className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-center"
      />
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-[11px] font-bold text-rose-900">
        🔐 هذا القسم فيه أسماء التلاميذ: للأستاذ فقط، ولا يدخل في صورة الأولياء.
      </div>

      {/* ملخص الحركة */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {[
          { l: "قورنوا (لهم العلامتان)", v: cat.paired },
          { l: "تحسّنوا", v: cat.improved, c: "text-emerald-700" },
          { l: "تراجعوا", v: cat.declined, c: "text-rose-700" },
          { l: "بقوا كما هم", v: cat.same },
          { l: "متوسط الفرق", v: cat.avgDelta === null ? "—" : `${cat.avgDelta > 0 ? "+" : ""}${fmt(cat.avgDelta)}`, c: (cat.avgDelta ?? 0) >= 0 ? "text-emerald-700" : "text-rose-700" },
        ].map((k) => (
          <div key={k.l} className="bg-white rounded-2xl border border-slate-200 p-3 text-center">
            <div className={`text-xl font-black ${k.c || "text-slate-900"}`}>{k.v}</div>
            <div className="text-[10px] font-bold text-slate-500">{k.l}</div>
          </div>
        ))}
      </div>

      {/* القواعد */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700">
        <span className="font-black text-slate-900">القواعد:</span>
        {num("top", "التفوق ≥", 0.5)}
        {num("delta", "فرق واضح ≥", 0.5)}
        {num("pass", "خط النجاح", 0.5)}
        <button type="button" onClick={() => setRules(DEFAULT_RULES)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px]">
          الافتراضي
        </button>
      </div>

      <Scatter pairs={pairs} testLabel={testLabel} pass={rules.pass} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {CATEGORY_ORDER.map((k) => {
          const m = CATEGORY_META[k];
          const list = cat.groups[k];
          return (
            <div key={k} className={`rounded-2xl border p-3 space-y-2 ${TONES[m.tone]}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-slate-900">
                    {m.icon} {m.label} <span className="text-slate-500">({list.length})</span>
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">{m.rule(rules)}</div>
                </div>
                <button type="button" onClick={() => copy(k)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-black shrink-0">
                  {copied === k ? "✔ نُسخ" : "📋 نسخ"}
                </button>
              </div>
              {list.length === 0 ? (
                <div className="text-[11px] text-slate-400 font-bold">لا أحد</div>
              ) : (
                <ol className="max-h-64 overflow-y-auto divide-y divide-white/70 text-xs">
                  {list.map((p, i) => (
                    <li key={`${p.className}-${p.name}-${i}`} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 truncate">
                        {i + 1}. {p.name} <span className="text-[10px] text-slate-400">{p.className}</span>
                      </span>
                      <span className="font-black text-slate-700 shrink-0 tabular-nums">
                        {p.test === null ? (p.testState === "absent" ? "غ" : "—") : fmt(p.test)} ← {p.exam === null ? (p.examState === "absent" ? "غ" : "—") : fmt(p.exam)}
                        {p.delta !== null && (
                          <span className={`mr-1.5 ${p.delta > 0 ? "text-emerald-700" : p.delta < 0 ? "text-rose-700" : "text-slate-400"}`}>
                            ({p.delta > 0 ? "+" : ""}
                            {fmt(p.delta)})
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** رسم نقطي: الفرض أفقياً، الاختبار عمودياً. فوق القُطر = تحسّن */
function Scatter({ pairs, testLabel, pass }: { pairs: Pair[]; testLabel: string; pass: number }) {
  const pts = pairs.filter((p) => p.test !== null && p.exam !== null) as (Pair & { test: number; exam: number; delta: number })[];
  const S = 380;
  const pad = 40;
  const sx = (v: number) => S - pad - (v / 20) * (S - 2 * pad); // RTL: 0 يميناً
  const sy = (v: number) => S - pad - (v / 20) * (S - 2 * pad);
  const color = (d: number) => (d > 0 ? "#059669" : d < 0 ? "#e11d48" : "#64748b");
  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2">
      <div className="text-sm font-black text-slate-900">كل تلميذ نقطة: {testLabel} (أفقياً) ↔ الاختبار (عمودياً)</div>
      <div className="text-[11px] font-bold text-slate-500">
        <span className="text-emerald-700">● تحسّن</span> فوق القُطر • <span className="text-rose-700">● تراجع</span> تحته • مرّر على النقطة لرؤية الاسم
      </div>
      <svg viewBox={`0 0 ${S} ${S}`} className="w-full max-w-md mx-auto h-auto" role="img" aria-label="رسم نقطي للفرض والاختبار">
        <rect x={pad} y={pad} width={S - 2 * pad} height={S - 2 * pad} fill="#f8fafc" stroke="#e2e8f0" />
        <line x1={sx(pass)} x2={sx(pass)} y1={pad} y2={S - pad} stroke="#f43f5e" strokeDasharray="4 4" />
        <line x1={pad} x2={S - pad} y1={sy(pass)} y2={sy(pass)} stroke="#f43f5e" strokeDasharray="4 4" />
        <line x1={sx(0)} y1={sy(0)} x2={sx(20)} y2={sy(20)} stroke="#94a3b8" strokeDasharray="6 4" />
        {[0, 5, 10, 15, 20].map((v) => (
          <g key={v}>
            <text x={sx(v)} y={S - pad + 16} fontSize={11} textAnchor="middle" fill="#64748b" fontWeight={700}>
              {v}
            </text>
            <text x={S - pad + 8} y={sy(v) + 4} fontSize={11} textAnchor="start" fill="#64748b" fontWeight={700}>
              {v}
            </text>
          </g>
        ))}
        <text x={S / 2} y={S - 4} fontSize={11} textAnchor="middle" fill={TEST_COLOR} fontWeight={900}>
          {testLabel}
        </text>
        <text x={S - 8} y={S / 2} fontSize={11} textAnchor="middle" fill={EXAM_COLOR} fontWeight={900} transform={`rotate(90 ${S - 8} ${S / 2})`}>
          الاختبار
        </text>
        {pts.map((p, i) => (
          <circle key={i} cx={sx(p.test)} cy={sy(p.exam)} r={5} fill={color(p.delta)} fillOpacity={0.7} stroke="#fff" strokeWidth={1}>
            <title>{`${p.name} (${p.className}): ${fmt(p.test)} ← ${fmt(p.exam)} (${p.delta > 0 ? "+" : ""}${fmt(p.delta)})`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
