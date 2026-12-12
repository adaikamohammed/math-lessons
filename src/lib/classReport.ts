// إحصائيات متعددة الأفواج: مستوى عام لكل التلاميذ المختارين (بلا تفريق)، مقارنة بين الأفواج،
// عناصر التقويم المستمر، ولوحة شرف لكل فوج وللأفواج مجتمعة. منطق خالص قابل للاختبار.
import { classifyCell, parseScore, realContinuous, type GradeLike } from "./gradeInsights";

export type ReportRow = {
  studentName: string;
  className?: string;
  [key: string]: unknown;
};

export type MetricKey =
  | "test1Score"
  | "test2Score"
  | "examScore"
  | "continuous"
  | "continuousReal"
  | "continuousMonitoring"
  | "termAverage"
  | "behaviorScore"
  | "quiz1Score"
  | "homework1Score"
  | "quiz2Score"
  | "homework2Score"
  | "notebook1Score"
  | "notebook2Score"
  | "bonusScore";

export type MetricDef = { key: MetricKey; label: string; short: string; max: number; kind: "main" | "component" };

export const METRICS: MetricDef[] = [
  { key: "test1Score", label: "الفرض", short: "الفرض", max: 20, kind: "main" },
  { key: "test2Score", label: "الفرض 2", short: "الفرض 2", max: 20, kind: "main" },
  { key: "examScore", label: "الاختبار", short: "الاختبار", max: 20, kind: "main" },
  { key: "continuous", label: "التقويم المستمر (المعتمد)", short: "التقويم المعتمد", max: 20, kind: "main" },
  { key: "continuousReal", label: "التقويم الحقيقي (قبل الرفع)", short: "التقويم الحقيقي", max: 20, kind: "main" },
  { key: "continuousMonitoring", label: "المراقبة المستمرة", short: "المراقبة", max: 20, kind: "main" },
  { key: "termAverage", label: "المعدل الفصلي (الكل)", short: "المعدل", max: 20, kind: "main" },
  { key: "behaviorScore", label: "المشاركة والسلوك", short: "السلوك", max: 4, kind: "component" },
  { key: "quiz1Score", label: "استجواب 1", short: "استجواب 1", max: 4, kind: "component" },
  { key: "homework1Score", label: "وظيفة 1", short: "وظيفة 1", max: 2, kind: "component" },
  { key: "quiz2Score", label: "استجواب 2", short: "استجواب 2", max: 4, kind: "component" },
  { key: "homework2Score", label: "وظيفة 2", short: "وظيفة 2", max: 2, kind: "component" },
  { key: "notebook1Score", label: "الكراس 1", short: "كراس 1", max: 2, kind: "component" },
  { key: "notebook2Score", label: "الكراس 2", short: "كراس 2", max: 2, kind: "component" },
  { key: "bonusScore", label: "نقاط إضافية", short: "إضافية", max: 5, kind: "component" },
];

export const metricDef = (k: MetricKey): MetricDef => METRICS.find((m) => m.key === k)!;
export const MAIN_METRICS = METRICS.filter((m) => m.kind === "main");
export const COMPONENT_METRICS = METRICS.filter((m) => m.kind === "component");

const round2 = (n: number) => Math.round(n * 100) / 100;
const nameCmp = (a: string, b: string) => a.localeCompare(b, "ar");
export const normCls = (c?: string) => (c || "").replace(/\s+/g, "");

/** المستوى من اسم القسم: «1م2» → 1 ، «2م3» → 2 */
export const levelOf = (cls?: string): string => (normCls(cls).match(/^(\d)/)?.[1] ?? "");

/** هل تجمع الأقسام المختارة مستويات مختلفة؟ (مقارنة 1م مع 2م تحتاج تنبيهاً) */
export const mixesLevels = (classes: string[]) => new Set(classes.map(levelOf)).size > 1;

function rawValue(row: ReportRow, key: MetricKey): unknown {
  if (key === "continuous") {
    const adj = row.continuousAdjusted;
    if (typeof adj === "number" && Number.isFinite(adj)) return adj;
    return row.continuousScore;
  }
  if (key === "continuousReal") return realContinuous(row as unknown as GradeLike);
  return row[key];
}

/** علامة رقمية صالحة ضمن سلم المعيار، أو null */
export function metricValue(row: ReportRow, key: MetricKey): number | null {
  const v = rawValue(row, key);
  if (classifyCell(v) !== "number") return null;
  const n = parseScore(v);
  const max = metricDef(key).max;
  return n !== null && n >= 0 && n <= max ? n : null;
}

export const isAbsent = (row: ReportRow, key: MetricKey) => classifyCell(rawValue(row, key)) === "absent";

// ---------------------------------------------------------------------------
// الشرائح (نسبية للسلم؛ على 20: 5 / 10 / 12 / 15 / 18)
// ---------------------------------------------------------------------------

export const BAND_EDGES = [0.25, 0.5, 0.6, 0.75, 0.9];
export const BAND_COLORS = ["#e11d48", "#f97316", "#eab308", "#84cc16", "#10b981", "#0f766e"];

export function bandLabels(max: number): string[] {
  const e = BAND_EDGES.map((p) => round2(p * max));
  const f = (n: number) => String(n).replace(".", ",");
  return [
    `أقل من ${f(e[0])}`,
    `${f(e[0])} – أقل من ${f(e[1])}`,
    `${f(e[1])} – أقل من ${f(e[2])}`,
    `${f(e[2])} – أقل من ${f(e[3])}`,
    `${f(e[3])} – أقل من ${f(e[4])}`,
    `${f(e[4])} فأكثر`,
  ];
}

export function bandOf(v: number, max: number): number {
  const r = v / max;
  const i = BAND_EDGES.findIndex((e) => r < e - 1e-9);
  return i === -1 ? BAND_EDGES.length : i;
}

// ---------------------------------------------------------------------------
// ملخص معيار واحد لمجموعة تلاميذ
// ---------------------------------------------------------------------------

export type Summary = {
  key: MetricKey;
  label: string;
  max: number;
  total: number;
  recorded: number;
  absent: number;
  mean: number | null;
  meanPct: number | null; // المتوسط كنسبة من السلم
  median: number | null;
  min: number | null;
  maxScore: number | null;
  stdDev: number | null;
  passRate: number | null; // ≥ نصف السلم
  goodRate: number | null; // ≥ 75% من السلم (15/20)
  fullMark: number; // العلامة الكاملة
  zero: number;
  bands: number[];
};

export function summarize(rows: ReportRow[], key: MetricKey): Summary {
  const def = metricDef(key);
  const vals = rows.map((r) => metricValue(r, key)).filter((v): v is number => v !== null).sort((a, b) => a - b);
  const n = vals.length;
  const mean = n ? vals.reduce((a, b) => a + b, 0) / n : null;
  const variance = mean !== null ? vals.reduce((a, b) => a + (b - mean) ** 2, 0) / n : null;
  const median = n ? (n % 2 ? vals[(n - 1) / 2] : (vals[n / 2 - 1] + vals[n / 2]) / 2) : null;
  const bands = BAND_EDGES.map(() => 0).concat(0);
  for (const v of vals) bands[bandOf(v, def.max)]++;
  const rate = (t: (v: number) => boolean) => (n ? Math.round((vals.filter(t).length / n) * 100) : null);
  return {
    key,
    label: def.label,
    max: def.max,
    total: rows.length,
    recorded: n,
    absent: rows.filter((r) => isAbsent(r, key)).length,
    mean: mean === null ? null : round2(mean),
    meanPct: mean === null ? null : Math.round((mean / def.max) * 100),
    median: median === null ? null : round2(median),
    min: n ? vals[0] : null,
    maxScore: n ? vals[n - 1] : null,
    stdDev: variance === null ? null : round2(Math.sqrt(variance)),
    passRate: rate((v) => v >= def.max / 2 - 1e-9),
    goodRate: rate((v) => v >= def.max * 0.75 - 1e-9),
    fullMark: vals.filter((v) => v >= def.max - 1e-9).length,
    zero: vals.filter((v) => v === 0).length,
    bands,
  };
}

export const rowsOfClasses = (rows: ReportRow[], classes: string[]) => {
  const set = new Set(classes.map(normCls));
  return rows.filter((r) => set.has(normCls(r.className)));
};

/** معايير لها بيانات فعلاً (لا نعرض «الفرض 2» مثلاً إن لم يُرصد) */
export const metricsWithData = (rows: ReportRow[], defs: MetricDef[]) => defs.filter((d) => rows.some((r) => metricValue(r, d.key) !== null));

export type ClassBlock = { className: string; rows: ReportRow[] };

/** الأفواج المختارة (بترتيبها) مع تلاميذ كل فوج؛ تُحذف الأفواج الفارغة */
export function classBlocks(rows: ReportRow[], classes: string[]): ClassBlock[] {
  return classes
    .map((c) => ({ className: c, rows: rows.filter((r) => normCls(r.className) === normCls(c)) }))
    .filter((b) => b.rows.length > 0);
}

// ---------------------------------------------------------------------------
// لوحة الشرف
// ---------------------------------------------------------------------------

export type HonorEntry = { rank: number; name: string; className: string; score: number };

/**
 * أفضل n تلاميذ بترتيب تنافسي (1، 1، 3…). من يتساوى مع صاحب المرتبة n يُضاف أيضاً
 * حتى لا يُقصى تلميذ بنفس العلامة.
 */
export function honorBoard(rows: ReportRow[], key: MetricKey, n: number): HonorEntry[] {
  const scored = rows
    .map((r) => ({ name: (r.studentName || "").trim(), className: r.className || "", score: metricValue(r, key) }))
    .filter((x): x is { name: string; className: string; score: number } => x.score !== null && !!x.name)
    .sort((a, b) => b.score - a.score || nameCmp(a.name, b.name));
  const out: HonorEntry[] = [];
  let prevRank = 0;
  for (let i = 0; i < scored.length; i++) {
    const s = scored[i];
    const rank = i > 0 && s.score === scored[i - 1].score ? prevRank : i + 1;
    if (rank > n) break;
    out.push({ rank, ...s });
    prevRank = rank;
  }
  return out;
}
