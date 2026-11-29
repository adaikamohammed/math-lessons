import { describe, expect, it } from "vitest";
import { buildMonthlyReport, MONTH_RE } from "@/lib/report";

const data = {
  lessons: [
    { id: "a", title: "A", level: 1, views: 10, createdAt: "2026-11-03T10:00:00Z" },
    { id: "b", title: "B", level: 2, views: 30, createdAt: "2026-10-20T10:00:00Z" },
    { id: "c", title: "C", level: 1, views: 0, createdAt: "2026-11-25T10:00:00Z" },
  ],
  studentRoster: [{ id: "1" }, { id: "2" }],
  evaluations: [
    { studentName: "x", className: "1م1", totalScore: 10 },
    { studentName: "y", className: "1م1", totalScore: 15 },
    { studentName: "z", className: "1م2", totalScore: 0 },
  ],
  penalties: [{ createdAt: "2026-11-02T00:00:00Z" }, { createdAt: "2026-10-30T00:00:00Z" }],
  honors: [{ studentName: "ح", className: "1م1", badge: "🌟", createdAt: "2026-11-10T00:00:00Z" }],
  announcements: [{ createdAt: "2026-11-01T00:00:00Z" }, { createdAt: "2026-09-01T00:00:00Z" }],
  siteAnalytics: {
    daily: {
      "2026-11-14": { visits: 47, views: 67 },
      "2026-11-15": { visits: 0, views: 0 },
      "2026-10-31": { visits: 9, views: 9 },
    },
    quizStats: { a: { q1: { attempts: 4, correct: 2 }, q2: { attempts: 3, correct: 3 } } },
  },
};

describe("buildMonthlyReport", () => {
  const r = buildMonthlyReport(data, "2026-11");
  it("sums visits and views inside the month only", () => {
    expect(r.visits).toBe(47);
    expect(r.views).toBe(67);
    expect(r.activeDays).toBe(1);
  });
  it("lists new lessons of the month and top lessons overall", () => {
    expect(r.newLessons.map((l) => l.title)).toEqual(["A", "C"]);
    expect(r.topLessons.map((l) => l.title)).toEqual(["B", "A"]);
  });
  it("averages evaluations per class and skips unevaluated students", () => {
    expect(r.evaluationByClass).toEqual([{ className: "1م1", students: 2, average: 12.5 }]);
  });
  it("counts month-dated records and quiz attempts", () => {
    expect(r.penaltiesCount).toBe(1);
    expect(r.honors).toHaveLength(1);
    expect(r.announcementsCount).toBe(1);
    expect(r.quizAttempts).toBe(7);
    expect(r.totals).toEqual({ lessons: 3, students: 2 });
  });
  it("validates the month format and handles empty data", () => {
    expect(MONTH_RE.test("2026-11")).toBe(true);
    expect(MONTH_RE.test("2026-13")).toBe(false);
    expect(MONTH_RE.test("2026-1")).toBe(false);
    expect(buildMonthlyReport({}, "2026-11").visits).toBe(0);
  });
});

describe("report insights", () => {
  it("يرتب الدروس الأصعب والأقل مشاهدة", () => {
    const d = {
      lessons: [
        { id: "a", title: "A", views: 5 },
        { id: "b", title: "B", views: 1 },
        { id: "c", title: "C", views: 9 },
      ],
      siteAnalytics: {
        quizStats: {
          a: { q1: { attempts: 10, correct: 3 } },
          b: { q1: { attempts: 10, correct: 9 } },
          c: { q1: { attempts: 4, correct: 0 } },
        },
      },
    };
    const r = buildMonthlyReport(d, "2026-11");
    expect(r.hardestQuizLessons.map((x) => x.title)).toEqual(["A", "B"]); // C أقل من 10 محاولات
    expect(r.hardestQuizLessons[0].correctRate).toBe(30);
    expect(r.leastViewedLessons[0].title).toBe("B");
  });
});
