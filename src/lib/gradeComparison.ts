// مقارنة الفرض بالاختبار لكل فوج: إحصائيات عامة بلا أسماء (للأولياء) وتصنيف دقيق بالأسماء (للأستاذ فقط).
import { classifyCell, parseScore, type CellState } from "./gradeInsights";

export type CompareKey = "test1Score" | "test2Score" | "examScore";
export type CompareRow = {
  studentName: string;
  className?: string;
} & Partial<Record<CompareKey, unknown>>;

const round2 = (n: number) => Math.round(n * 100) / 100;
const nameCmp = (a: string, b: string) => a.localeCompare(b, "ar");

// ---------------------------------------------------------------------------
// الشرائح الثابتة على 20
// ---------------------------------------------------------------------------

export type Band = { key: string; label: string; min: number; max: number; color: string };

/** الحدّ الأدنى مشمول والأعلى غير مشمول (إلا الأخيرة: 18 إلى 20) */
export const BANDS: Band[] = [
  { key: "lt5", label: "أقل من 5", min: 0, max: 5, color: "#e11d48" },
  { key: "5to10", label: "5 – أقل من 10", min: 5, max: 10, color: "#f97316" },
  { key: "10to12", label: "10 – أقل من 12", min: 10, max: 12, color: "#eab308" },
  { key: "12to15", label: "12 – أقل من 15", min: 12, max: 15, color: "#84cc16" },
  { key: "15to18", label: "15 – أقل من 18", min: 15, max: 18, color: "#10b981" },
  { key: "gte18", label: "18 فأكثر", min: 18, max: 20.001, color: "#0f766e" },
];

/** عتبات العدّ «كم تلميذاً ≥ س» */
export const THRESHOLDS = [18, 15, 12, 10] as const;

export const bandIndex = (v: number): number => {
  const i = BANDS.findIndex((b) => v >= b.min && v < b.max);
  return i === -1 ? (v < 0 ? 0 : BANDS.length - 1) : i;
};

/** علامة صالحة على 20، أو null (غائب/فارغ/خارج السلم) */
export function score20(v: unknown): number | null {
  if (classifyCell(v) !== "number") return null;
  const n = parseScore(v);
  return n !== null && n >= 0 && n <= 20 ? n : null;
}

// ---------------------------------------------------------------------------
// إحصائيات سلسلة واحدة (الفرض أو الاختبار) لمجموعة تلاميذ
// ---------------------------------------------------------------------------

export type SeriesStats = {
  total: number; // كل تلاميذ المجموعة
  recorded: number; // من لهم علامة رقمية
  absent: number;
  mean: number | null;
  median: number | null;
  passRate: number | null; // % من ≥ 10 بين المرصودين
  bands: number[]; // عدد كل شريحة بترتيب BANDS
  atLeast: Record<(typeof THRESHOLDS)[number], number>;
  below10: number;
  below5: number;
  /** منحنى التوزيع: نسبة المرصودين في كل مجال طوله 2 (0–2، 2–4، …، 18–20) */
  curve: number[];
};

export function seriesStats(rows: CompareRow[], key: CompareKey): SeriesStats {
  const values = rows.map((r) => score20(r[key])).filter((v): v is number => v !== null).sort((a, b) => a - b);
  const n = values.length;
  const bands = BANDS.map(() => 0);
  const bins = Array.from({ length: 10 }, () => 0);
  for (const v of values) {
    bands[bandIndex(v)]++;
    bins[Math.min(9, Math.floor(v / 2))]++;
  }
  const count = (t: (v: number) => boolean) => values.filter(t).length;
  const mid = n ? (n % 2 ? values[(n - 1) / 2] : (values[n / 2 - 1] + values[n / 2]) / 2) : null;
  return {
    total: rows.length,
    recorded: n,
    absent: rows.filter((r) => classifyCell(r[key]) === "absent").length,
    mean: n ? round2(values.reduce((a, b) => a + b, 0) / n) : null,
    median: mid === null ? null : round2(mid),
    passRate: n ? Math.round((count((v) => v >= 10) / n) * 100) : null,
    bands,
    atLeast: { 18: count((v) => v >= 18), 15: count((v) => v >= 15), 12: count((v) => v >= 12), 10: count((v) => v >= 10) },
    below10: count((v) => v < 10),
    below5: count((v) => v < 5),
    curve: bins.map((c) => (n ? round2((c / n) * 100) : 0)),
  };
}

export type ClassComparison = { className: string; total: number; test: SeriesStats; exam: SeriesStats };

const normCls = (c?: string) => (c || "").replace(/\s+/g, "");

/** مقارنة لكل فوج، مع سطر أخير «كل الأفواج» */
export function compareByClass(
  rows: CompareRow[],
  testKey: CompareKey,
  classes: string[]
): { perClass: ClassComparison[]; overall: ClassComparison } {
  const perClass = classes
    .map((cls) => {
      const sub = rows.filter((r) => normCls(r.className) === normCls(cls));
      return { className: cls, total: sub.length, test: seriesStats(sub, testKey), exam: seriesStats(sub, "examScore") };
    })
    .filter((c) => c.total > 0);
  const all = rows.filter((r) => perClass.some((c) => normCls(c.className) === normCls(r.className)));
  return {
    perClass,
    overall: { className: "كل الأفواج", total: all.length, test: seriesStats(all, testKey), exam: seriesStats(all, "examScore") },
  };
}

export const pct = (count: number, of: number) => (of ? Math.round((count / of) * 100) : 0);

/**
 * حماية الخصوصية في الصورة العامة: عدد صغير (1 أو 2) قد يدل على تلميذ بعينه،
 * فيُعرض «أقل من 3» بدل العدد عند التفعيل.
 */
export function maskCount(count: number, enabled: boolean): string {
  return enabled && count > 0 && count < 3 ? "أقل من 3" : String(count);
}

// ---------------------------------------------------------------------------
// التصنيف الدقيق بالأسماء (للأستاذ فقط)
// ---------------------------------------------------------------------------

export type CategoryRules = { top: number; delta: number; pass: number };
export const DEFAULT_RULES: CategoryRules = { top: 15, delta: 3, pass: 10 };

export type Pair = {
  name: string;
  className: string;
  test: number | null;
  exam: number | null;
  testState: CellState;
  examState: CellState;
  delta: number | null; // الاختبار − الفرض
};

export function studentPairs(rows: CompareRow[], testKey: CompareKey): Pair[] {
  return rows.map((r) => {
    const test = score20(r[testKey]);
    const exam = score20(r.examScore);
    return {
      name: (r.studentName || "").trim(),
      className: r.className || "",
      test,
      exam,
      testState: classifyCell(r[testKey]),
      examState: classifyCell(r.examScore),
      delta: test !== null && exam !== null ? round2(exam - test) : null,
    };
  });
}

export type CategoryKey = "stableTop" | "improved" | "crossedUp" | "declined" | "droppedBelow" | "persistentWeak" | "absent";

export const CATEGORY_META: Record<CategoryKey, { icon: string; label: string; rule: (r: CategoryRules) => string; tone: string }> = {
  stableTop: { icon: "⭐", label: "متفوقون ثابتون", rule: (r) => `≥ ${r.top} في الفرض والاختبار`, tone: "emerald" },
  improved: { icon: "📈", label: "تحسّن واضح", rule: (r) => `الاختبار − الفرض ≥ +${r.delta}`, tone: "teal" },
  crossedUp: { icon: "✅", label: "عبر خط النجاح صعوداً", rule: (r) => `الفرض < ${r.pass} والاختبار ≥ ${r.pass}`, tone: "sky" },
  declined: { icon: "📉", label: "تراجع واضح", rule: (r) => `الاختبار − الفرض ≤ −${r.delta}`, tone: "amber" },
  droppedBelow: { icon: "⚠️", label: "سقط تحت المعدل", rule: (r) => `الفرض ≥ ${r.pass} والاختبار < ${r.pass}`, tone: "orange" },
  persistentWeak: { icon: "🆘", label: "ضعف مستمر", rule: (r) => `< ${r.pass} في الفرض والاختبار`, tone: "rose" },
  absent: { icon: "❔", label: "غائب في أحدهما", rule: () => "لا يدخل في المقارنة", tone: "slate" },
};

export const CATEGORY_ORDER: CategoryKey[] = ["stableTop", "improved", "crossedUp", "declined", "droppedBelow", "persistentWeak", "absent"];

export type Categorized = {
  groups: Record<CategoryKey, Pair[]>;
  paired: number;
  improved: number; // فرق > 0
  declined: number; // فرق < 0
  same: number;
  avgDelta: number | null;
};

/** فئة واحدة قد تتداخل مع أخرى (مثلاً: تحسّن واضح وعبر خط النجاح) — كل قائمة مستقلة */
export function categorize(pairs: Pair[], rules: CategoryRules = DEFAULT_RULES): Categorized {
  const both = pairs.filter((p): p is Pair & { test: number; exam: number; delta: number } => p.delta !== null);
  const byDeltaDesc = (a: Pair, b: Pair) => (b.delta ?? 0) - (a.delta ?? 0) || nameCmp(a.name, b.name);
  const byDeltaAsc = (a: Pair, b: Pair) => (a.delta ?? 0) - (b.delta ?? 0) || nameCmp(a.name, b.name);
  const byExamDesc = (a: Pair, b: Pair) => (b.exam ?? 0) - (a.exam ?? 0) || nameCmp(a.name, b.name);
  const byExamAsc = (a: Pair, b: Pair) => (a.exam ?? 0) - (b.exam ?? 0) || nameCmp(a.name, b.name);
  const eps = 1e-9;
  const groups: Record<CategoryKey, Pair[]> = {
    stableTop: both.filter((p) => p.test >= rules.top && p.exam >= rules.top).sort(byExamDesc),
    improved: both.filter((p) => p.delta >= rules.delta - eps).sort(byDeltaDesc),
    crossedUp: both.filter((p) => p.test < rules.pass && p.exam >= rules.pass).sort(byDeltaDesc),
    declined: both.filter((p) => p.delta <= -rules.delta + eps).sort(byDeltaAsc),
    droppedBelow: both.filter((p) => p.test >= rules.pass && p.exam < rules.pass).sort(byDeltaAsc),
    persistentWeak: both.filter((p) => p.test < rules.pass && p.exam < rules.pass).sort(byExamAsc),
    absent: pairs
      .filter((p) => p.delta === null && (p.testState === "absent" || p.examState === "absent"))
      .sort((a, b) => nameCmp(a.name, b.name)),
  };
  return {
    groups,
    paired: both.length,
    improved: both.filter((p) => p.delta > 0).length,
    declined: both.filter((p) => p.delta < 0).length,
    same: both.filter((p) => p.delta === 0).length,
    avgDelta: both.length ? round2(both.reduce((a, p) => a + p.delta, 0) / both.length) : null,
  };
}

const fmt = (n: number | null) => (n === null ? "غ" : String(n).replace(".", ","));
const signed = (d: number | null) => (d === null ? "" : d > 0 ? `+${fmt(d)}` : fmt(d));

/** نص جاهز للنسخ (واتساب/ملاحظات) لفئة واحدة */
export function categoryText(key: CategoryKey, list: Pair[], rules: CategoryRules, title: string): string {
  const m = CATEGORY_META[key];
  const lines = list.map((p, i) => {
    const scores = `الفرض ${fmt(p.test)} ← الاختبار ${fmt(p.exam)}`;
    return `${i + 1}. ${p.name} (${p.className}) — ${scores}${p.delta !== null ? ` (${signed(p.delta)})` : ""}`;
  });
  return [`${m.icon} ${m.label} — ${title}`, `(${m.rule(rules)})`, "", ...(lines.length ? lines : ["لا أحد"])].join("\n");
}

// ---------------------------------------------------------------------------
// مقارنة ولي الأمر: تلميذ واحد فقط، مع متوسطات الفوج بلا أسماء
// ---------------------------------------------------------------------------

export type ParentVerdict = "bigUp" | "up" | "stable" | "down" | "bigDown" | "incomplete";

export const PARENT_VERDICT_META: Record<ParentVerdict, { icon: string; label: string; advice: string }> = {
  bigUp: { icon: "🚀", label: "تحسّن واضح", advice: "تقدّم ممتاز بين الفرض والاختبار، يستحق التشجيع والمواصلة بنفس الجدية." },
  up: { icon: "📈", label: "تحسّن", advice: "نتيجة الاختبار أفضل من الفرض، مع المواصلة سيتحسن أكثر." },
  stable: { icon: "➖", label: "مستوى ثابت", advice: "المستوى متقارب بين الفرض والاختبار." },
  down: { icon: "📉", label: "تراجع طفيف", advice: "تراجع بسيط في الاختبار، تكفي مراجعة منتظمة للدروس وحل التمارين." },
  bigDown: { icon: "⚠️", label: "تراجع واضح", advice: "تراجع ملحوظ في الاختبار، ننصح بمتابعة أقرب والتواصل مع الأستاذ." },
  incomplete: { icon: "⏳", label: "المقارنة غير ممكنة", advice: "إحدى العلامتين غير مرصودة أو التلميذ غائب." },
};

/** أقل عدد تلاميذ لإظهار متوسطات الفوج (حتى لا تُستنتج علامة تلميذ بعينه) */
export const PARENT_MIN_CLASS = 3;

export type ParentComparison = {
  test: number | null;
  exam: number | null;
  testState: CellState;
  examState: CellState;
  delta: number | null;
  verdict: ParentVerdict;
  /** متوسطات الفوج لمن لهم العلامتان (null إن كانوا أقل من PARENT_MIN_CLASS) */
  classTestAvg: number | null;
  classExamAvg: number | null;
  classDeltaAvg: number | null;
  classCount: number;
};

export function parentVerdict(delta: number | null, step = DEFAULT_RULES.delta): ParentVerdict {
  if (delta === null) return "incomplete";
  if (delta >= step) return "bigUp";
  if (delta >= 1) return "up";
  if (delta > -1) return "stable";
  if (delta > -step) return "down";
  return "bigDown";
}

/** مقارنة الفرض بالاختبار لتلميذ واحد، ومتوسطات فوجه في نفس الفصل */
export function parentComparison(
  student: Partial<Record<CompareKey, unknown>> | null | undefined,
  classRows: Partial<Record<CompareKey, unknown>>[]
): ParentComparison {
  const test = score20(student?.test1Score);
  const exam = score20(student?.examScore);
  const delta = test !== null && exam !== null ? round2(exam - test) : null;

  const pairs = classRows
    .map((r) => ({ t: score20(r.test1Score), e: score20(r.examScore) }))
    .filter((p): p is { t: number; e: number } => p.t !== null && p.e !== null);
  const enough = pairs.length >= PARENT_MIN_CLASS;
  const avg = (xs: number[]) => round2(xs.reduce((a, b) => a + b, 0) / xs.length);

  return {
    test,
    exam,
    testState: classifyCell(student?.test1Score),
    examState: classifyCell(student?.examScore),
    delta,
    verdict: parentVerdict(delta),
    classTestAvg: enough ? avg(pairs.map((p) => p.t)) : null,
    classExamAvg: enough ? avg(pairs.map((p) => p.e)) : null,
    classDeltaAvg: enough ? avg(pairs.map((p) => p.e - p.t)) : null,
    classCount: pairs.length,
  };
}
