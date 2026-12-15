// تذكير بإدخال العلامات بعد الفرض/الاختبار المعلَن عنه:
// بعد مرور موعد إعلان «فرض/اختبار»، نتحقق أن عمود العلامة في الكشف مملوء لأفواجه في الفصل المعني.
import type { Announcement, StudentGradeRecord } from "./types";

export type PendingGrades = {
  announcementId: string;
  title: string;
  date: string;
  kind: "فرض" | "اختبار";
  trimester: 1 | 2 | 3;
  classes: { className: string; filled: number; total: number }[];
};

const norm = (c: string) => (c || "").replace(/\s+/g, "");

/** الفصل الدراسي من التاريخ (الجزائر): سبتمبر–ديسمبر ← 1، جانفي–مارس ← 2، أفريل فما بعد ← 3 */
export function trimesterOf(date: string): 1 | 2 | 3 {
  const m = Number(date.slice(5, 7));
  return m >= 9 ? 1 : m <= 3 ? 2 : 3;
}

const filledValue = (v: unknown) => (typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && v.trim() !== "");

export function pendingGradeEntries(
  announcements: Announcement[],
  records: StudentGradeRecord[],
  today: string,
  opts: { graceDays?: number; lookbackDays?: number; threshold?: number } = {}
): PendingGrades[] {
  const grace = opts.graceDays ?? 1;
  const look = opts.lookbackDays ?? 30;
  const threshold = opts.threshold ?? 0.8;
  const t = Date.parse(today + "T00:00:00Z");
  const out: PendingGrades[] = [];
  for (const a of announcements) {
    if (a.category !== "test" || !a.eventDate) continue;
    const age = Math.round((t - Date.parse(a.eventDate + "T00:00:00Z")) / 86400000);
    if (age < grace || age > look) continue;
    const kind: "فرض" | "اختبار" = /اختبار/.test(a.title) ? "اختبار" : "فرض";
    const trimester = trimesterOf(a.eventDate);
    const inTerm = records.filter((r) => Number(r.trimester) === trimester);
    const wanted = a.classes?.length ? a.classes.map(norm) : [...new Set(inTerm.map((r) => norm(r.className)))];
    const classes: PendingGrades["classes"] = [];
    for (const c of wanted) {
      const rows = inTerm.filter((r) => norm(r.className) === c);
      const filled = rows.filter((r) => (kind === "اختبار" ? filledValue(r.examScore) : filledValue(r.test1Score) || filledValue(r.test2Score))).length;
      if (!rows.length || filled / rows.length < threshold) classes.push({ className: c, filled, total: rows.length });
    }
    if (classes.length) out.push({ announcementId: a.id, title: a.title, date: a.eventDate, kind, trimester, classes });
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}
