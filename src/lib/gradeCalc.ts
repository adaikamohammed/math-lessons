// حساب المراقبة والمعدل الفصلي (مصدر واحد للخادم). التقويم الفعلي = المعتمد إن وُجد وإلا المحسوب.
import type { StudentGradeRecord } from "./types";

export function calculateTermAverage(
  continuous?: number,
  test1?: number,
  test2?: number,
  exam?: number,
): { termAvg?: number; isPendingExam: boolean } {
  const hasContinuous = typeof continuous === "number" && !isNaN(continuous);
  const hasTest1 = typeof test1 === "number" && !isNaN(test1);
  const hasTest2 = typeof test2 === "number" && !isNaN(test2);
  const hasExam = typeof exam === "number" && !isNaN(exam);

  // حساب معدل الفروض
  let testAvg: number | null = null;
  if (hasTest1 && hasTest2) {
    testAvg = (test1 + test2) / 2;
  } else if (hasTest1) {
    testAvg = test1;
  }

  // المراقبة المستمرة: (تقويم + فرض) / 2
  let continuousAndTest: number | null = null;
  if (hasContinuous && testAvg !== null) {
    continuousAndTest = (continuous + testAvg) / 2;
  } else if (hasContinuous) {
    continuousAndTest = continuous;
  } else if (testAvg !== null) {
    continuousAndTest = testAvg;
  }

  if (continuousAndTest === null) {
    return { isPendingExam: !hasExam };
  }
  if (hasExam) {
    return { termAvg: Number(((continuousAndTest + exam * 2) / 3).toFixed(2)), isPendingExam: false };
  }
  return { termAvg: Number(continuousAndTest.toFixed(2)), isPendingExam: true };
}

const num = (v: unknown): number | undefined => {
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v !== "string") return undefined;
  const n = parseFloat(v.replace(/[,،]/g, "."));
  return Number.isFinite(n) ? n : undefined;
};

/** التقويم المعتمد (رقم 0..20) إن وُجد. */
export function adjustedContinuous(rec: Pick<StudentGradeRecord, "continuousAdjusted">): number | undefined {
  const n = num(rec.continuousAdjusted);
  return n === undefined ? undefined : Math.min(20, Math.max(0, n));
}

/** يعيد حساب المراقبة والمعدل من التقويم الفعلي. لا يمسّ حالة «غ» (الغياب عن الفرض/الاختبار). */
export function recomputeRecord(rec: StudentGradeRecord): StudentGradeRecord {
  const absent = (v: unknown) => v === "غ" || v === "غياب";
  const cont = adjustedContinuous(rec) ?? num(rec.continuousScore);
  const t1 = num(rec.test1Score);
  const t2 = num(rec.test2Score);
  const exam = num(rec.examScore);
  const out = { ...rec };

  if (absent(rec.test1Score)) {
    out.continuousMonitoring = "غ";
  } else if (cont !== undefined && t1 !== undefined) {
    out.continuousMonitoring = Number(((cont + t1) / 2).toFixed(2));
  } else if (cont !== undefined) {
    out.continuousMonitoring = cont;
  } else if (t1 !== undefined) {
    out.continuousMonitoring = t1;
  }

  if (absent(rec.test1Score) || absent(rec.examScore)) {
    out.termAverage = "غ";
  } else {
    const { termAvg } = calculateTermAverage(cont, t1, t2, exam);
    if (termAvg !== undefined) out.termAverage = termAvg;
  }
  return out;
}

/** يعيد ترتيب تلاميذ كل قسم في الفصل حسب المعدل. */
export function rerank(records: StudentGradeRecord[], trimester: 1 | 2 | 3): void {
  const norm = (c?: string) => (c || "").replace(/\s+/g, "").trim();
  for (const cls of new Set(records.map((g) => norm(g.className)))) {
    const list = records
      .filter((g) => norm(g.className) === cls && g.trimester === trimester && typeof g.termAverage === "number")
      .sort((a, b) => (Number(b.termAverage) || 0) - (Number(a.termAverage) || 0));
    list.forEach((g, i) => {
      g.rank = i + 1;
      g.totalStudents = list.length;
    });
  }
}

const INTERNAL_CONTINUOUS_FIELDS = [
  "continuousAdjusted",
  "continuousBase",
  "continuousSuggested",
  "continuousAdjustReason",
  "continuousAdjustedAt",
  "continuousRaiseMode",
] as const;

const CONTINUOUS_CAPS: Record<string, number> = {
  behaviorScore: 4, quiz1Score: 4, homework1Score: 2, quiz2Score: 4,
  homework2Score: 2, notebook1Score: 2, notebook2Score: 2, bonusScore: 5,
};

/** مجموع الخانات (سقف 20)، أو null إن لم تُرصد أي خانة */
function continuousFromCells(rec: Record<string, unknown>): number | null {
  let any = false;
  let sum = 0;
  for (const [k, cap] of Object.entries(CONTINUOUS_CAPS)) {
    const n = num(rec[k]);
    if (n !== undefined) { any = true; sum += Math.min(cap, Math.max(0, n)); }
  }
  return any ? Math.round(Math.min(20, sum) * 100) / 100 : null;
}

/**
 * سجل النقاط كما يراه الولي. إن كان التقويم مرفوعاً يرى القيمتين:
 * الخانات ومجموعها الحقيقي (continuousReal) والمعتمد (continuousScore، المحتسب في المعدل).
 * تُحذف الحقول الداخلية فقط (المقترح، السبب، تاريخ الاعتماد...).
 */
export function parentSafeGrade<T extends object>(
  rec: T | null | undefined
): (T & { continuousRaised?: boolean; continuousReal?: number | null }) | null {
  if (!rec) return null;
  const out = { ...rec } as Record<string, unknown>;
  const adj = adjustedContinuous(rec as Pick<StudentGradeRecord, "continuousAdjusted">);
  for (const k of INTERNAL_CONTINUOUS_FIELDS) delete out[k];
  if (adj !== undefined) {
    const base = num((rec as Record<string, unknown>).continuousBase);
    out.continuousReal = continuousFromCells(out) ?? (base === undefined ? null : base);
    out.continuousScore = adj;
    out.continuousRaised = true;
  }
  return out as T & { continuousRaised?: boolean; continuousReal?: number | null };
}
