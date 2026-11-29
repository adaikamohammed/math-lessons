// تقرير شهري للأستاذ: ملخص قابل للطباعة من بيانات المنصة (بلا أي بيانات تخص تلميذاً بعينه سوى لوحة الشرف).
import { computeAlerts } from "./alerts";

export type MonthlyReport = {
  month: string; // YYYY-MM
  visits: number;
  views: number;
  activeDays: number;
  newLessons: { title: string; level: number }[];
  topLessons: { title: string; views: number }[];
  evaluationByClass: { className: string; students: number; average: number }[];
  penaltiesCount: number;
  honors: { studentName: string; className: string; badge: string }[];
  announcementsCount: number;
  quizAttempts: number;
  alertsCount: number;
  /** دروس نسبة الإجابة الصحيحة فيها الأدنى (تتطلب 10 محاولات على الأقل) */
  hardestQuizLessons: { title: string; attempts: number; correctRate: number }[];
  /** دروس أقل مشاهدة (قد تحتاج تذكيراً بها أو إعادة عرض) */
  leastViewedLessons: { title: string; views: number }[];
  totals: { lessons: number; students: number };
};

type Loose = Record<string, unknown>;
const arr = (v: unknown): Loose[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Loose[]) : []);
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const inMonth = (iso: string, month: string) => iso.startsWith(month);

export function buildMonthlyReport(data: object, month: string): MonthlyReport {
  const d = data as Loose;
  const analytics = (d.siteAnalytics || {}) as Loose;
  const daily = (analytics.daily || {}) as Record<string, Loose>;

  let visits = 0;
  let views = 0;
  let activeDays = 0;
  for (const [day, bucket] of Object.entries(daily)) {
    if (!inMonth(day, month)) continue;
    const v = num(bucket.visits);
    visits += v;
    views += num(bucket.views);
    if (v > 0) activeDays += 1;
  }

  const lessons = arr(d.lessons);
  const newLessons = lessons
    .filter((l) => inMonth(str(l.createdAt), month))
    .map((l) => ({ title: str(l.title), level: num(l.level) }));

  // مشاهدات الدروس تراكمية (لا تاريخ لها)، لذا نعرض الأكثر مشاهدة إجمالاً
  const topLessons = lessons
    .map((l) => ({ title: str(l.title), views: num(l.views) }))
    .filter((l) => l.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const byClass = new Map<string, { sum: number; n: number }>();
  for (const e of arr(d.evaluations)) {
    const total = num(e.totalScore);
    if (total <= 0) continue; // لم يُقيَّم بعد
    const cls = str(e.className) || "—";
    const cur = byClass.get(cls) || { sum: 0, n: 0 };
    cur.sum += total;
    cur.n += 1;
    byClass.set(cls, cur);
  }
  const evaluationByClass = [...byClass.entries()]
    .map(([className, { sum, n }]) => ({ className, students: n, average: Math.round((sum / n) * 100) / 100 }))
    .sort((a, b) => a.className.localeCompare(b.className, "ar"));

  const quizStats = (analytics.quizStats || {}) as Record<string, Record<string, { attempts?: number; correct?: number }>>;
  let quizAttempts = 0;
  for (const perLesson of Object.values(quizStats)) {
    for (const q of Object.values(perLesson)) quizAttempts += num(q?.attempts);
  }

  const hardestQuizLessons = lessons
    .map((l) => {
      const per = quizStats[str(l.id)] || {};
      let attempts = 0;
      let correct = 0;
      for (const q of Object.values(per)) {
        attempts += num(q?.attempts);
        correct += num((q as { correct?: number })?.correct);
      }
      return { title: str(l.title), attempts, correctRate: attempts ? Math.round((correct / attempts) * 100) : 0 };
    })
    .filter((l) => l.attempts >= 10)
    .sort((a, b) => a.correctRate - b.correctRate)
    .slice(0, 5);

  const leastViewedLessons = lessons
    .map((l) => ({ title: str(l.title), views: num(l.views) }))
    .sort((a, b) => a.views - b.views)
    .slice(0, 5);

  return {
    month,
    visits,
    views,
    activeDays,
    newLessons,
    topLessons,
    evaluationByClass,
    penaltiesCount: arr(d.penalties).filter((p) => inMonth(str(p.createdAt), month)).length,
    honors: arr(d.honors)
      .filter((h) => inMonth(str(h.createdAt), month))
      .map((h) => ({ studentName: str(h.studentName), className: str(h.className), badge: str(h.badge) })),
    announcementsCount: arr(d.announcements).filter((a) => inMonth(str(a.createdAt), month)).length,
    quizAttempts,
    alertsCount: computeAlerts(data).length,
    hardestQuizLessons,
    leastViewedLessons,
    totals: { lessons: lessons.length, students: arr(d.studentRoster).length },
  };
}
