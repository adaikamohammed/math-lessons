import { describe, expect, it } from "vitest";
import { pendingGradeEntries, trimesterOf } from "../src/lib/gradeReminders";
import type { Announcement, StudentGradeRecord } from "../src/lib/types";

const ann = (p: Partial<Announcement>): Announcement => ({ id: "a1", title: "موعد فرض الرياضيات", content: "", date: "", category: "test", ...p }) as Announcement;
const rec = (className: string, p: Partial<StudentGradeRecord> = {}): StudentGradeRecord =>
  ({ id: Math.random().toString(), studentId: "s", studentName: "x", className, trimester: 1, ...p }) as StudentGradeRecord;

describe("grade reminders", () => {
  it("maps dates to terms", () => {
    expect(trimesterOf("2026-11-20")).toBe(1);
    expect(trimesterOf("2027-02-10")).toBe(2);
    expect(trimesterOf("2027-05-02")).toBe(3);
  });
  it("reminds only after the test day for classes not yet filled", () => {
    const recs = [rec("1 م 1", { test1Score: 12 }), rec("1 م 1", { test1Score: "9" }), rec("1 م 3"), rec("1 م 3", { test1Score: 15 })];
    const a = ann({ eventDate: "2026-12-10", classes: ["1م1", "1م3"] });
    expect(pendingGradeEntries([a], recs, "2026-12-10")).toEqual([]); // يوم الفرض نفسه
    const p = pendingGradeEntries([a], recs, "2026-12-12");
    expect(p).toHaveLength(1);
    expect(p[0].classes).toEqual([{ className: "1م3", filled: 1, total: 2 }]);
    expect(pendingGradeEntries([a], recs, "2027-01-20")).toEqual([]); // أقدم من 30 يوماً
  });
  it("uses the exam column for اختبار and ignores remedial", () => {
    const recs = [rec("2م3", { test1Score: 10 })];
    const ex = ann({ title: "موعد اختبار الفصل الأول", eventDate: "2026-12-08", classes: ["2م3"] });
    expect(pendingGradeEntries([ex], recs, "2026-12-12")[0].kind).toBe("اختبار");
    expect(pendingGradeEntries([{ ...ex, category: "remedial" }], recs, "2026-12-12")).toEqual([]);
  });
});
