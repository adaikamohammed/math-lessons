import { parseScore, realContinuous, type GradeLike } from "./gradeInsights";
import type { LessonsData, StudentGradeRecord } from "./types";

/**
 * إحصاءات عامة لمستوى الأفواج: أرقام مجمّعة فقط.
 * لا أسماء، لا سطر لأي تلميذ، ولا أعلى/أدنى علامة (تكشف صاحبها في قسم صغير).
 */

export type PublicStatsSettings = { open: boolean; trimester: 1 | 2 | 3; updatedAt?: string };

/** أقل عدد تلاميذ في شريحة كي تظهر وحدها، وإلا تُدمج مع جارتها */
export const MIN_BAND = 3;
/** فوج فيه أقل من هذا العدد من المعدلات لا تُنشر أرقامه */
export const MIN_CLASS = 5;

/** حدود شرائح المعدل على 20 */
export const BAND_EDGES = [0, 5, 8, 10, 12, 14, 16, 20];

export type Band = { from: number; to: number; count: number };

export type MetricMeans = {
  test: number | null;
  exam: number | null;
  real: number | null;
  approved: number | null;
  monitoring: number | null;
};

export type GroupStats = {
  label: string; // "1م1" أو "السنة الأولى" أو "كل الأفواج"
  count: number;
  suppressed: boolean; // عدد قليل جداً: لا تُعرض الأرقام
  mean: number | null;
  median: number | null;
  passRate: number | null; // % من معدلهم ≥ 10
  excellentRate: number | null; // % من معدلهم ≥ 14
  bands: Band[];
  means: MetricMeans;
};

export type PublicStatsPayload = {
  trimester: 1 | 2 | 3;
  classes: GroupStats[];
  levels: GroupStats[];
  overall: GroupStats;
};

export function getPublicStatsSettings(data: Pick<LessonsData, "publicStats">): PublicStatsSettings {
  const s = data.publicStats;
  const t = s?.trimester;
  return {
    open: s?.open === true, // مغلقة افتراضياً
    trimester: t === 2 || t === 3 ? t : 1,
    updatedAt: s?.updatedAt,
  };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

function mean(values: number[]): number | null {
  return values.length ? r2(values.reduce((a, b) => a + b, 0) / values.length) : null;
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return r2(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2);
}

/** يوزّع المعدلات على الشرائح الثابتة (الأخيرة تشمل 20) */
export function bandCounts(values: number[], edges: number[] = BAND_EDGES): Band[] {
  const bands: Band[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const from = edges[i];
    const to = edges[i + 1];
    const last = i === edges.length - 2;
    bands.push({ from, to, count: values.filter((v) => v >= from && (last ? v <= to : v < to)).length });
  }
  return bands;
}

/**
 * يدمج كل شريحة فيها 1 أو 2 تلميذ مع جارتها الأصغر عدداً، حتى لا تكشف شريحةٌ تلميذاً بعينه.
 * الشريحة الفارغة (0) لا تكشف شيئاً فتبقى.
 */
export function mergeSmallBands(input: Band[], min: number = MIN_BAND): Band[] {
  const bands = input.map((b) => ({ ...b }));
  for (;;) {
    if (bands.length <= 1) return bands;
    const i = bands.findIndex((b) => b.count > 0 && b.count < min);
    if (i < 0) return bands;
    const left = i > 0 ? bands[i - 1] : null;
    const right = i < bands.length - 1 ? bands[i + 1] : null;
    // الجار الأصغر عدداً (مع تجاهل الفارغ إن وُجد جار غير فارغ) يحافظ على أدق تقسيم ممكن
    let j: number;
    if (!left) j = i + 1;
    else if (!right) j = i - 1;
    else {
      const lc = left.count === 0 ? Infinity : left.count;
      const rc = right.count === 0 ? Infinity : right.count;
      if (lc === Infinity && rc === Infinity) j = i - 1;
      else j = lc <= rc ? i - 1 : i + 1;
    }
    const a = Math.min(i, j);
    const merged: Band = { from: bands[a].from, to: bands[a + 1].to, count: bands[a].count + bands[a + 1].count };
    bands.splice(a, 2, merged);
  }
}

type Row = GradeLike & {
  termAverage?: unknown;
  continuousMonitoring?: unknown;
  test1Score?: unknown;
  examScore?: unknown;
};

const num = (v: unknown) => {
  const n = parseScore(v);
  return n === null || n < 0 || n > 20 ? null : n;
};

/** متوسط مقياس لا يُنشر إلا إذا رُصد لعدد كافٍ من التلاميذ */
function safeMean(values: (number | null)[]): number | null {
  const v = values.filter((x): x is number => x !== null);
  return v.length >= MIN_CLASS ? mean(v) : null;
}

export function groupStats(label: string, rows: Row[]): GroupStats {
  const avgs = rows.map((r) => num(r.termAverage)).filter((x): x is number => x !== null);
  const count = avgs.length;
  const means: MetricMeans = {
    test: safeMean(rows.map((r) => num(r.test1Score))),
    exam: safeMean(rows.map((r) => num(r.examScore))),
    real: safeMean(rows.map((r) => realContinuous(r))),
    approved: safeMean(rows.map((r) => num(r.continuousAdjusted) ?? realContinuous(r))),
    monitoring: safeMean(rows.map((r) => num(r.continuousMonitoring))),
  };
  if (count < MIN_CLASS) {
    return { label, count, suppressed: true, mean: null, median: null, passRate: null, excellentRate: null, bands: [], means: { test: null, exam: null, real: null, approved: null, monitoring: null } };
  }
  const pct = (k: number) => Math.round((k / count) * 100);
  return {
    label,
    count,
    suppressed: false,
    mean: mean(avgs),
    median: median(avgs),
    passRate: pct(avgs.filter((v) => v >= 10).length),
    excellentRate: pct(avgs.filter((v) => v >= 14).length),
    bands: mergeSmallBands(bandCounts(avgs)),
    means,
  };
}

const normClass = (c?: string) => (c || "").replace(/\s+/g, "").trim();

/** "1م1" → 1 */
export function levelOf(className: string): number | null {
  const m = normClass(className).match(/^(\d)م/);
  return m ? Number(m[1]) : null;
}

const LEVEL_NAMES: Record<number, string> = { 1: "السنة الأولى", 2: "السنة الثانية", 3: "السنة الثالثة", 4: "السنة الرابعة" };

/**
 * يجمع نقاط فصل واحد لكل تلميذ في قائمة الأقسام (كما تفعل صفحة النقاط)، ثم يحسب الأرقام المجمّعة.
 * لا يخرج من هذه الدالة إلا أرقام مجمّعة.
 */
export function buildPublicStats(
  data: Pick<LessonsData, "studentRoster" | "gradebookRecords">,
  trimester: 1 | 2 | 3
): PublicStatsPayload {
  const roster = data.studentRoster || [];
  const records = (data.gradebookRecords || []).filter((r) => r.trimester === trimester);
  const byClass = new Map<string, Row[]>();
  for (const s of roster) {
    const cls = normClass(s.className);
    if (!cls) continue;
    const g: StudentGradeRecord | undefined =
      records.find((r) => r.studentId === s.id) ||
      records.find((r) => r.studentName === s.studentName && normClass(r.className) === cls);
    if (!g) continue;
    if (!byClass.has(cls)) byClass.set(cls, []);
    byClass.get(cls)!.push(g as unknown as Row);
  }
  const names = [...byClass.keys()].sort((a, b) => a.localeCompare(b, "ar"));
  const classes = names.map((c) => groupStats(c, byClass.get(c)!));
  const levelNums = [...new Set(names.map(levelOf).filter((x): x is number => x !== null))].sort();
  const levels = levelNums.map((l) =>
    groupStats(LEVEL_NAMES[l] || `المستوى ${l}`, names.filter((c) => levelOf(c) === l).flatMap((c) => byClass.get(c)!))
  );
  const overall = groupStats("كل الأفواج", names.flatMap((c) => byClass.get(c)!));
  return { trimester, classes, levels, overall };
}
