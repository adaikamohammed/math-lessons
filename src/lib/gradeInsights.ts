// محرك متابعة النقاط: تصنيف الخانات، إحصاءات الأعمدة، قوائم الواتساب، واقتراح التقويم.
// دوال نقية بلا اعتماد على الواجهة، ليستعملها الجميع بالأرقام نفسها.

export type CellState = "number" | "absent" | "pending" | "empty";

export type ColumnKey =
  | "behaviorScore"
  | "quiz1Score"
  | "homework1Score"
  | "quiz2Score"
  | "homework2Score"
  | "notebook1Score"
  | "notebook2Score"
  | "test1Score"
  | "test2Score"
  | "examScore";

export type ColumnDef = { key: ColumnKey; label: string; max: number; group: "continuous" | "test" | "exam" };

export const COLUMNS: ColumnDef[] = [
  { key: "behaviorScore", label: "المشاركة والسلوك", max: 4, group: "continuous" },
  { key: "quiz1Score", label: "استجواب 1", max: 4, group: "continuous" },
  { key: "homework1Score", label: "وظيفة 1", max: 2, group: "continuous" },
  { key: "quiz2Score", label: "استجواب 2", max: 4, group: "continuous" },
  { key: "homework2Score", label: "وظيفة 2", max: 2, group: "continuous" },
  { key: "notebook1Score", label: "كراس 1", max: 2, group: "continuous" },
  { key: "notebook2Score", label: "كراس 2", max: 2, group: "continuous" },
  { key: "test1Score", label: "الفرض", max: 20, group: "test" },
  { key: "test2Score", label: "الفرض 2", max: 20, group: "test" },
  { key: "examScore", label: "الاختبار", max: 20, group: "exam" },
];

export const columnDef = (key: ColumnKey): ColumnDef => COLUMNS.find((c) => c.key === key)!;

export type GradeLike = {
  studentName: string;
  className?: string;
  groupName?: string;
  gender?: string;
  continuousScore?: unknown;
  continuousAdjusted?: unknown;
  continuousBase?: unknown;
} & Partial<Record<ColumnKey | "bonusScore", unknown>>;

const ABSENT = new Set(["غ", "غياب"]);
const PENDING = new Set(["—", "-", "ليس الآن"]);
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** يحوّل قيمة الخانة إلى رقم، أو null إن لم تكن رقماً. */
export function parseScore(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const t = v
    .trim()
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[,،]/g, ".");
  if (!t || t === ".") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function classifyCell(v: unknown): CellState {
  if (v === undefined || v === null) return "empty";
  if (typeof v === "string") {
    const t = v.trim();
    if (t === "") return "empty";
    if (ABSENT.has(t)) return "absent";
    if (PENDING.has(t)) return "pending";
  }
  return parseScore(v) === null ? "empty" : "number";
}

export const cellNumber = (row: GradeLike, key: ColumnKey): number | null =>
  classifyCell(row[key]) === "number" ? parseScore(row[key]) : null;

const nameCmp = (a: string, b: string) => a.localeCompare(b, "ar");

// ---------------------------------------------------------------------------
// قوائم المتابعة (غ)
// ---------------------------------------------------------------------------

export function listByState(rows: GradeLike[], key: ColumnKey, state: CellState = "absent"): string[] {
  return rows
    .filter((r) => classifyCell(r[key]) === state)
    .map((r) => r.studentName.trim())
    .filter(Boolean)
    .sort(nameCmp);
}

export type FollowUpGroup = { label: string; names: string[] };

/** أعمدة فيها غائبون، مرتبة كما في الجدول. */
export function followUpGroups(rows: GradeLike[], keys: ColumnKey[], state: CellState = "absent"): FollowUpGroup[] {
  return keys
    .map((k) => ({ label: columnDef(k).label, names: listByState(rows, k, state) }))
    .filter((g) => g.names.length > 0);
}

export type WhatsappOptions = {
  className: string;
  trimesterLabel: string; // مثل: الفصل الأول
  groups: FollowUpGroup[];
  total: number; // عدد تلاميذ القسم
  intro?: string;
  outro?: string;
};

/** نص جاهز للصق في القروب. الأسماء كاملة والنقاط غير مذكورة. */
export function buildWhatsappText(o: WhatsappOptions): string {
  const lines: string[] = [`📋 قسم ${o.className} — ${o.trimesterLabel}`];
  if (o.intro) lines.push(o.intro);
  if (o.groups.length === 0) {
    lines.push("✅ لا يوجد تلاميذ مسجَّلون بـ «غ» في الأعمدة المختارة.");
    return lines.join("\n");
  }
  for (const g of o.groups) {
    lines.push("", `▪️ ${g.label} — الغائبون (${g.names.length}):`);
    g.names.forEach((n, i) => lines.push(`${i + 1}) ${n}`));
  }
  lines.push("", `عدد تلاميذ القسم: ${o.total}`);
  lines.push(o.outro ?? "يرجى التسليم/التعويض في أقرب حصة.");
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// إحصاءات عمود
// ---------------------------------------------------------------------------

export type ColumnStats = {
  key: ColumnKey;
  label: string;
  max: number;
  total: number;
  recorded: number;
  absent: number;
  pending: number;
  empty: number;
  mean: number | null;
  median: number | null;
  min: number | null;
  max_: number | null;
  stdDev: number | null;
  q1: number | null;
  q3: number | null;
  passRate: number | null; // نسبة من علامتهم ≥ نصف السلم
  bands: { label: string; count: number }[];
  top: { name: string; score: number }[];
  bottom: { name: string; score: number }[];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** شرائح توزيع نسبية للسلم: <25% ، 25–<50% ، 50–<70% ، 70–<90% ، ≥90%  (على 20: 5 / 10 / 14 / 18). */
export function bandsFor(values: number[], max: number): { label: string; count: number }[] {
  const edges = [0.25, 0.5, 0.7, 0.9].map((p) => p * max);
  const fmt = (n: number) => String(round2(n));
  const defs = [
    { label: `أقل من ${fmt(edges[0])}`, test: (v: number) => v < edges[0] },
    { label: `${fmt(edges[0])} – أقل من ${fmt(edges[1])}`, test: (v: number) => v >= edges[0] && v < edges[1] },
    { label: `${fmt(edges[1])} – أقل من ${fmt(edges[2])}`, test: (v: number) => v >= edges[1] && v < edges[2] },
    { label: `${fmt(edges[2])} – أقل من ${fmt(edges[3])}`, test: (v: number) => v >= edges[2] && v < edges[3] },
    { label: `${fmt(edges[3])} فأكثر`, test: (v: number) => v >= edges[3] },
  ];
  return defs.map((d) => ({ label: d.label, count: values.filter(d.test).length }));
}

export function columnStats(rows: GradeLike[], key: ColumnKey): ColumnStats {
  const def = columnDef(key);
  const states = rows.map((r) => classifyCell(r[key]));
  const scored = rows
    .map((r) => ({ name: r.studentName.trim(), score: cellNumber(r, key) }))
    .filter((x): x is { name: string; score: number } => x.score !== null);
  const values = scored.map((s) => s.score).sort((a, b) => a - b);
  const n = values.length;
  const mean = n ? values.reduce((a, b) => a + b, 0) / n : null;
  const variance = n && mean !== null ? values.reduce((a, b) => a + (b - mean) ** 2, 0) / n : null;
  const byScore = [...scored].sort((a, b) => b.score - a.score || nameCmp(a.name, b.name));
  return {
    key,
    label: def.label,
    max: def.max,
    total: rows.length,
    recorded: n,
    absent: states.filter((s) => s === "absent").length,
    pending: states.filter((s) => s === "pending").length,
    empty: states.filter((s) => s === "empty").length,
    mean: mean === null ? null : round2(mean),
    median: n ? round2(quantile(values, 0.5)) : null,
    min: n ? values[0] : null,
    max_: n ? values[n - 1] : null,
    stdDev: variance === null ? null : round2(Math.sqrt(variance)),
    q1: n ? round2(quantile(values, 0.25)) : null,
    q3: n ? round2(quantile(values, 0.75)) : null,
    passRate: n ? Math.round((values.filter((v) => v >= def.max / 2).length / n) * 100) : null,
    bands: bandsFor(values, def.max),
    top: byScore.slice(0, 3),
    bottom: byScore.slice(-3).reverse(),
  };
}

// ---------------------------------------------------------------------------
// الاختبار مقابل الفرض
// ---------------------------------------------------------------------------

export type ExamVsTest = {
  paired: number;
  improved: number;
  declined: number;
  same: number;
  avgDelta: number | null;
  testPassRate: number | null;
  examPassRate: number | null;
  examAbsent: number;
  /** تراجع ≥ 3 نقاط أو نزل من ≥10 إلى <10 */
  needsFollowUp: { name: string; test: number; exam: number; delta: number }[];
  biggestRise: { name: string; delta: number }[];
  biggestDrop: { name: string; delta: number }[];
};

export function examVsTest(rows: GradeLike[]): ExamVsTest {
  const pairs = rows
    .map((r) => ({ name: r.studentName.trim(), test: cellNumber(r, "test1Score"), exam: cellNumber(r, "examScore") }))
    .filter((p): p is { name: string; test: number; exam: number } => p.test !== null && p.exam !== null)
    .map((p) => ({ ...p, delta: round2(p.exam - p.test) }));
  const rate = (vals: number[]) => (vals.length ? Math.round((vals.filter((v) => v >= 10).length / vals.length) * 100) : null);
  const tests = rows.map((r) => cellNumber(r, "test1Score")).filter((v): v is number => v !== null);
  const exams = rows.map((r) => cellNumber(r, "examScore")).filter((v): v is number => v !== null);
  const sorted = [...pairs].sort((a, b) => b.delta - a.delta || nameCmp(a.name, b.name));
  return {
    paired: pairs.length,
    improved: pairs.filter((p) => p.delta > 0).length,
    declined: pairs.filter((p) => p.delta < 0).length,
    same: pairs.filter((p) => p.delta === 0).length,
    avgDelta: pairs.length ? round2(pairs.reduce((a, p) => a + p.delta, 0) / pairs.length) : null,
    testPassRate: rate(tests),
    examPassRate: rate(exams),
    examAbsent: rows.filter((r) => classifyCell(r.examScore) === "absent").length,
    needsFollowUp: pairs.filter((p) => p.delta <= -3 || (p.test >= 10 && p.exam < 10)).sort((a, b) => a.delta - b.delta),
    biggestRise: sorted.filter((p) => p.delta > 0).slice(0, 3).map((p) => ({ name: p.name, delta: p.delta })),
    biggestDrop: [...sorted].reverse().filter((p) => p.delta < 0).slice(0, 3).map((p) => ({ name: p.name, delta: p.delta })),
  };
}

// ---------------------------------------------------------------------------
// اقتراح علامة التقويم
// ---------------------------------------------------------------------------

export type RaiseSystem = "performance" | "lenient";

export type SuggestionOptions = {
  /**
   * نظام الرفع: performance = الأداء ((الفرض + 2×الاختبار)/3)،
   * lenient = التساهل (الحد الأدنى + (20 − الحد الأدنى) × متوسط الفرض والاختبار / 20). الافتراضي performance.
   */
  system?: RaiseSystem;
  /** الحد الأدنى في نظام التساهل (الافتراضي 15) */
  floor?: number;
  /** عتبة رفع التقويم إلى 20 عندما يبلغها مؤشر الأداء */
  fullMarkThreshold: number;
  /** وزن الاختبار مقابل الفرض (الافتراضي 2 كما في المعدل الفصلي) */
  examWeight: number;
  /** التقريب للأعلى إلى مضاعفات هذه الخطوة */
  step: number;
};

export const DEFAULT_SUGGESTION: SuggestionOptions = { fullMarkThreshold: 17.5, examWeight: 2, step: 0.5 };

export const DEFAULT_LENIENT_FLOOR = 15;
export const LENIENT_FLOORS = [10, 12, 13, 14, 15] as const;

export const lenientOptions = (floor: number = DEFAULT_LENIENT_FLOOR): SuggestionOptions => ({
  ...DEFAULT_SUGGESTION,
  system: "lenient",
  floor,
});

/** تقويم نظام التساهل لمؤشر أداء p (على 20)، مُقرَّب للأعلى إلى step */
export function lenientValue(p: number, floor: number = DEFAULT_LENIENT_FLOOR, step = 0.5): number {
  const f = Math.min(20, Math.max(0, floor));
  const raw = f + ((20 - f) * Math.min(20, Math.max(0, p))) / 20;
  return Math.min(20, Math.ceil(raw / step - 1e-9) * step);
}

/** وصف النظام لعرضه أو حفظه مع التلميذ (مثلاً "lenient:15") */
export const raiseModeLabel = (mode?: string): string => {
  if (!mode) return "";
  if (mode === "performance") return "نظام الأداء";
  if (mode.startsWith("lenient")) return `نظام التساهل (حد أدنى ${mode.split(":")[1] || DEFAULT_LENIENT_FLOOR})`;
  if (mode === "manual") return "قيمة يدوية";
  return mode;
};

/**
 * التقويم الحقيقي: مجموع الخانات كما رصدها الأستاذ، قبل أي رفع.
 * إن لم توجد خانات نرجع إلى القيمة قبل الاعتماد (continuousBase) ثم إلى المحفوظة.
 */
export function realContinuous(row: GradeLike): number | null {
  const fromCells = continuousFromComponentsOnly(row);
  if (fromCells !== null) return fromCells;
  if (parseScore(row.continuousAdjusted) !== null) {
    const base = parseScore(row.continuousBase);
    return base === null ? null : Math.min(20, Math.max(0, base));
  }
  const stored = parseScore(row.continuousScore);
  return stored === null ? null : Math.min(20, Math.max(0, stored));
}

/** مجموع خانات التقويم (سقف 20) كما تحسبه صفحة النقاط. */
function continuousFromComponentsOnly(row: GradeLike): number | null {
  const caps: [ColumnKey, number][] = [
    ["behaviorScore", 4], ["quiz1Score", 4], ["homework1Score", 2], ["quiz2Score", 4],
    ["homework2Score", 2], ["notebook1Score", 2], ["notebook2Score", 2],
  ];
  let any = false;
  let sum = 0;
  for (const [k, cap] of caps) {
    const n = cellNumber(row, k);
    if (n !== null) { any = true; sum += Math.min(cap, Math.max(0, n)); }
  }
  const bonus = Math.min(5, Math.max(0, parseScore(row.bonusScore) ?? 0));
  if (!any && bonus === 0) return null;
  return round2(Math.min(20, Math.max(0, sum + bonus)));
}

export function continuousFromComponents(row: GradeLike): number | null {
  const caps: [ColumnKey, number][] = [
    ["behaviorScore", 4], ["quiz1Score", 4], ["homework1Score", 2], ["quiz2Score", 4],
    ["homework2Score", 2], ["notebook1Score", 2], ["notebook2Score", 2],
  ];
  let any = false;
  let sum = 0;
  for (const [k, cap] of caps) {
    const n = cellNumber(row, k);
    if (n !== null) { any = true; sum += Math.min(cap, Math.max(0, n)); }
  }
  const bonus = Math.min(5, Math.max(0, parseScore(row.bonusScore) ?? 0));
  if (!any && bonus === 0) {
    const stored = parseScore(row.continuousScore);
    return stored === null ? null : Math.min(20, Math.max(0, stored));
  }
  return round2(Math.min(20, Math.max(0, sum + bonus)));
}

export type SuggestionReason = "full" | "raise" | "single-score" | "below-ten" | "keep" | "none";

export type ContinuousSuggestion = {
  name: string;
  current: number | null; // التقويم المحسوب (أو المعتمد سابقاً)
  test: number | null;
  exam: number | null;
  performance: number | null; // P
  suggested: number | null; // null = لا اقتراح
  delta: number | null;
  belowTen: boolean; // المقترح نفسه أقل من 10 → قرارك: تبقيه أو ترفعه
  floorOption: number | null; // 10 عند belowTen (خيار سريع)
  confidence: "high" | "low";
  reason: SuggestionReason;
  reasonText: string;
  largeGap: boolean; // فرق ≥ 5 بين الحالي والمقترح: راجع الخانات الناقصة
};

const ceilToStep = (n: number, step: number) => Math.ceil(n / step - 1e-9) * step;

/**
 * يقترح علامة التقويم. لا يُخفّض التقويم أبداً، ولا يفرض حدّاً أدنى:
 * إن بقي المقترح أقل من 10 فهو يُعلَّم belowTen ويُعرَض خيار الرفع إلى 10 لتقرر.
 * يُقترح فقط لمن لديه فرض أو اختبار مسجّل بعلامة رقمية.
 */
export function suggestContinuous(row: GradeLike, opts: SuggestionOptions = DEFAULT_SUGGESTION): ContinuousSuggestion {
  const name = row.studentName.trim();
  const adjusted = parseScore(row.continuousAdjusted);
  const current = adjusted ?? continuousFromComponents(row);
  const test = cellNumber(row, "test1Score");
  const exam = cellNumber(row, "examScore");
  const base = { name, current, test, exam, performance: null, suggested: null, delta: null, belowTen: false, floorOption: null, confidence: "high" as const, largeGap: false };

  if (test === null && exam === null) {
    return { ...base, reason: "none", reasonText: "لا فرض ولا اختبار مسجّل: لا اقتراح" };
  }
  const lenient = opts.system === "lenient";
  let p: number;
  let confidence: "high" | "low" = "high";
  if (test !== null && exam !== null) p = lenient ? (test + exam) / 2 : (test + opts.examWeight * exam) / (1 + opts.examWeight);
  else { p = (test ?? exam) as number; confidence = "low"; }
  p = round2(p);

  const target = lenient
    ? lenientValue(p, opts.floor ?? DEFAULT_LENIENT_FLOOR, opts.step)
    : p >= opts.fullMarkThreshold ? 20 : Math.min(20, ceilToStep(p, opts.step));
  const cur = current ?? 0;
  const suggested = Math.max(cur, target);
  const delta = round2(suggested - cur);
  const belowTen = suggested < 10;

  let reason: SuggestionReason;
  let reasonText: string;
  if (delta === 0) { reason = "keep"; reasonText = "التقويم الحالي يناسب أداءه"; }
  else if (confidence === "low") { reason = "single-score"; reasonText = `اعتماد على علامة واحدة فقط (${test !== null ? "الفرض" : "الاختبار"}) — راجِعها`; }
  else if (lenient) { reason = target >= 20 ? "full" : "raise"; reasonText = `نظام التساهل: ${opts.floor ?? DEFAULT_LENIENT_FLOOR} + حسب متوسط الفرض والاختبار`; }
  else if (p >= opts.fullMarkThreshold) { reason = "full"; reasonText = "فرض واختبار مرتفعان: تقويم كامل"; }
  else if (belowTen) { reason = "below-ten"; reasonText = "أداؤه نفسه دون 10: قرارك أن يبقى أو يُرفع"; }
  else { reason = "raise"; reasonText = "أداؤه في الفرض والاختبار أعلى من تقويمه"; }

  return {
    ...base,
    performance: p,
    suggested: delta === 0 ? null : suggested,
    delta: delta === 0 ? null : delta,
    belowTen: delta === 0 ? false : belowTen,
    floorOption: delta !== 0 && belowTen ? 10 : null,
    confidence,
    reason,
    reasonText,
    largeGap: delta >= 5,
  };
}

/** أثر تعديل التقويم على المراقبة والمعدل (الصيغة: م=(فرض+تقويم)/2 ، معدل=(م+2×اختبار)/3). */
export function impactOfContinuous(
  row: GradeLike,
  newContinuous: number,
): { before: { monitoring: number | null; average: number | null }; after: { monitoring: number | null; average: number | null } } {
  const test = cellNumber(row, "test1Score");
  const exam = cellNumber(row, "examScore");
  const cur = parseScore(row.continuousAdjusted) ?? continuousFromComponents(row);
  const calc = (c: number | null) => {
    const mon = c !== null && test !== null ? (c + test) / 2 : c ?? test;
    const avg = mon !== null && exam !== null ? (mon + exam * 2) / 3 : null;
    return { monitoring: mon === null ? null : round2(mon), average: avg === null ? null : round2(avg) };
  };
  return { before: calc(cur), after: calc(newContinuous) };
}

export function suggestForClass(rows: GradeLike[], opts: SuggestionOptions = DEFAULT_SUGGESTION): ContinuousSuggestion[] {
  const priority = (s: ContinuousSuggestion) => (s.suggested === null ? 3 : s.belowTen ? 0 : s.largeGap ? 1 : 2);
  return rows
    .map((r) => suggestContinuous(r, opts))
    .sort((a, b) => priority(a) - priority(b) || (b.delta ?? 0) - (a.delta ?? 0) || nameCmp(a.name, b.name));
}

export type RaiseChoices = {
  real: number | null; // التقويم الحقيقي (الخانات)
  approved: number | null; // التقويم المعتمد الحالي إن وُجد
  /** الغياب عن الفرض أو الاختبار: لا اقتراح آلي، القرار للأستاذ */
  absent: boolean;
  performance: number | null; // ما يصبح عليه التقويم بنظام الأداء (لا يقل عن الحقيقي)
  lenient: number | null; // ما يصبح عليه بنظام التساهل
  performanceIndex: number | null; // مؤشر الأداء (الفرض + 2×الاختبار)/3
};

/** خيارات رفع التقويم لتلميذ واحد، محسوبة انطلاقاً من التقويم الحقيقي */
export function raiseChoices(
  row: GradeLike,
  floor: number = DEFAULT_LENIENT_FLOOR,
  perf: SuggestionOptions = DEFAULT_SUGGESTION
): RaiseChoices {
  const real = realContinuous(row);
  const approved = parseScore(row.continuousAdjusted);
  const absent = classifyCell(row.test1Score) === "absent" || classifyCell(row.examScore) === "absent";
  const base: GradeLike = { ...row, continuousAdjusted: undefined, continuousScore: real ?? undefined };
  const pick = (s: ContinuousSuggestion) => (s.performance === null ? null : s.suggested ?? s.current);
  if (absent) return { real, approved, absent, performance: null, lenient: null, performanceIndex: null };
  const ps = suggestContinuous(base, { ...perf, system: "performance" });
  const ls = suggestContinuous(base, lenientOptions(floor));
  return { real, approved, absent, performance: pick(ps), lenient: pick(ls), performanceIndex: ps.performance };
}
