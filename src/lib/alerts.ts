// تنبيهات للأستاذ: تلاميذ قد يحتاجون متابعة، مستخلصة من التقييم الميداني والنقاط والخصومات.
// المؤشرات تقديرية لتوجيه الانتباه فقط، والعتبات قابلة للتعديل من هنا.
import { normalizeSearchText } from "./progress";

export const ALERT_THRESHOLDS = {
  lowTotalOutOf20: 8, // مجموع التقييم الميداني أقل من هذا
  lowPartOutOf5: 1, // الواجب أو الأدوات/السلوك أقل من أو يساوي هذا
  minPenalties: 2, // عدد الخصومات
  lowTermAverage: 8, // معدل الفصل أقل من هذا
  quizDrop: 3, // انخفاض بين الاختبار 1 والاختبار 2 بهذا القدر أو أكثر
} as const;

export type StudentAlert = {
  studentName: string;
  className: string;
  reasons: string[];
  severity: number; // عدد المؤشرات مرجّحاً بحدّتها
};

type Loose = Record<string, unknown>;
const num = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = parseFloat(v.replace(/[,،]/g, "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
};
const arr = (v: unknown): Loose[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Loose[]) : []);
const str = (v: unknown) => (typeof v === "string" ? v : "");

export function computeAlerts(data: object): StudentAlert[] {
  const d = data as Loose;
  const byKey = new Map<string, StudentAlert>();
  const T = ALERT_THRESHOLDS;

  const add = (name: string, className: string, reason: string, weight: number) => {
    const key = normalizeSearchText(name);
    if (!key) return;
    const cur = byKey.get(key) || { studentName: name, className, reasons: [], severity: 0 };
    if (!cur.className && className) cur.className = className;
    if (!cur.reasons.includes(reason)) {
      cur.reasons.push(reason);
      cur.severity += weight;
    }
    byKey.set(key, cur);
  };

  // 1) التقييم الميداني
  for (const e of arr(d.evaluations)) {
    const name = str(e.studentName);
    const cls = str(e.className);
    const total = num(e.totalScore);
    if (total !== null && total > 0 && total < T.lowTotalOutOf20) add(name, cls, `تقييم ميداني ضعيف (${total}/20)`, 2);
    const hw = num(e.homeworkScore);
    if (hw !== null && total !== null && total > 0 && hw <= T.lowPartOutOf5) add(name, cls, "الواجبات المنزلية غير منجزة", 1);
    const tools = num(e.toolsScore);
    if (tools !== null && total !== null && total > 0 && tools <= T.lowPartOutOf5) add(name, cls, "سلوك أو أدوات ناقصة", 1);
  }

  // 2) الخصومات المتكررة
  const penaltyCount = new Map<string, { name: string; cls: string; n: number }>();
  for (const p of arr(d.penalties)) {
    const name = str(p.studentName);
    const key = normalizeSearchText(name);
    if (!key) continue;
    const cur = penaltyCount.get(key) || { name, cls: str(p.className), n: 0 };
    cur.n += 1;
    penaltyCount.set(key, cur);
  }
  for (const { name, cls, n } of penaltyCount.values()) {
    if (n >= T.minPenalties) add(name, cls, `${n} خصومات في السلوك`, 2);
  }

  // 3) سجل النقاط: آخر فصل لكل تلميذ
  for (const g of arr(d.gradebookRecords)) {
    const name = str(g.studentName);
    const cls = str(g.className);
    // المعدل لا يُعتمد ما دام الفصل غير مكتمل (في انتظار الاختبار الفصلي): قيمته الجزئية منخفضة بطبيعتها
    const pending = str(g.appreciation).includes("انتظار");
    const avg = num(g.termAverage);
    if (!pending && avg !== null && avg > 0 && avg < T.lowTermAverage) add(name, cls, `معدل منخفض (${avg}/20)`, 2);
    const q1 = num(g.quiz1Score);
    const q2 = num(g.quiz2Score);
    if (q1 !== null && q2 !== null && q1 - q2 >= T.quizDrop) add(name, cls, `تراجع بين الاختبارين (${q1} ← ${q2})`, 2);
  }

  return [...byKey.values()]
    .filter((a) => a.reasons.length > 0)
    .sort((a, b) => b.severity - a.severity || a.studentName.localeCompare(b.studentName, "ar"));
}
