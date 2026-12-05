// تعبئة وثيقة حجز النقاط الإدارية (Excel) من نقاط الموقع: مطابقة التلاميذ بالاسم وتاريخ الميلاد.
import { parseScore, continuousFromComponents, type GradeLike } from "./gradeInsights";

export function normName(s: unknown): string {
  let t = String(s ?? "").normalize("NFKC").replace(/[ً-ْـ]/g, "");
  for (const [a, b] of [["أ", "ا"], ["إ", "ا"], ["آ", "ا"], ["ى", "ي"], ["ة", "ه"], ["ؤ", "و"], ["ئ", "ي"], ["ء", ""]]) t = t.split(a).join(b);
  return t.replace(/\s+/g, "");
}

/** تشابه بين نصين (0..1) بمعامل Dice على ثنائيات الحروف */
export function similarity(a: string, b: string): number {
  const x = normName(a), y = normName(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.length < 2 || y.length < 2) return 0;
  const grams = (s: string) => { const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  const A = grams(x), B = grams(y);
  let inter = 0;
  for (const [g, n] of A) inter += Math.min(n, B.get(g) || 0);
  return (2 * inter) / (x.length - 1 + y.length - 1);
}

/** يستخرج الفوج والفصل من سطر الوثيقة: «… الفصل الأول … الفوج التربوي : أولى متوسط 1 …» */
export function parseSheetTitle(text: string): { className: string | null; trimester: 1 | 2 | 3 | null } {
  const t = String(text || "");
  const tri = /الفصل\s+الأول/.test(t) ? 1 : /الفصل\s+الثاني/.test(t) ? 2 : /الفصل\s+الثالث/.test(t) ? 3 : null;
  const lvl = /أولى|اولى/.test(t) ? 1 : /ثانية|ثانيه/.test(t) ? 2 : /ثالثة|ثالثه/.test(t) ? 3 : /رابعة|رابعه/.test(t) ? 4 : null;
  const num = /متوسط\s*(\d+)/.exec(t)?.[1];
  return { className: lvl && num ? `${lvl}م${num}` : null, trimester: tri as 1 | 2 | 3 | null };
}

export type FillRecord = GradeLike & { studentId?: string; birthDate?: string };
export type ExcelStudent = { name: string; birthDate: string };

/** مطابقة جشعة بأعلى تشابه؛ تاريخ الميلاد المتطابق يرفع الثقة ويُسقط حدّ الاسم */
export function matchStudents(excel: ExcelStudent[], records: FillRecord[]): (number | null)[] {
  const cand: { i: number; j: number; score: number }[] = [];
  excel.forEach((e, i) =>
    records.forEach((r, j) => {
      const sim = similarity(e.name, r.studentName);
      const sameDate = !!e.birthDate && !!r.birthDate && e.birthDate.slice(0, 10) === r.birthDate.slice(0, 10);
      if (sim >= 0.8 || (sameDate && sim >= 0.5)) cand.push({ i, j, score: sim + (sameDate ? 0.5 : 0) });
    })
  );
  cand.sort((a, b) => b.score - a.score);
  const out: (number | null)[] = excel.map(() => null);
  const usedJ = new Set<number>();
  for (const c of cand) {
    if (out[c.i] !== null || usedJ.has(c.j)) continue;
    out[c.i] = c.j;
    usedJ.add(c.j);
  }
  return out;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** القيم الرسمية للوثيقة: التقويم المعتمد (أو المحسوب) والفرض والاختبار؛ غياب/معلّق/فراغ ⇒ null */
export function officialValues(row: FillRecord): { continuous: number | null; test: number | null; exam: number | null } {
  const adj = parseScore(row.continuousAdjusted);
  const cont = adj ?? continuousFromComponents(row) ?? parseScore(row.continuousScore);
  const test = parseScore(row.test1Score);
  const exam = parseScore(row.examScore);
  return { continuous: cont === null ? null : r2(cont), test: test === null ? null : r2(test), exam: exam === null ? null : r2(exam) };
}
