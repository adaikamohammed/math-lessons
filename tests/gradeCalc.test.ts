import { describe, expect, it } from "vitest";
import { adjustedContinuous, calculateTermAverage, recomputeRecord, rerank } from "../src/lib/gradeCalc";
import type { StudentGradeRecord } from "../src/lib/types";

const rec = (o: Partial<StudentGradeRecord>): StudentGradeRecord => ({ id: "x", studentId: "s", studentName: "أ", className: "1م1", trimester: 1, ...o });

describe("gradeCalc", () => {
  it("المعدل = (المراقبة + 2×الاختبار)/3", () => {
    expect(calculateTermAverage(10, 14, undefined, 12)).toEqual({ termAvg: 12, isPendingExam: false });
  });
  it("المعتمد يتقدم على المحسوب في المراقبة والمعدل", () => {
    const r = recomputeRecord(rec({ continuousScore: 10, test1Score: 14, examScore: 12, continuousAdjusted: 16 }));
    expect(r.continuousMonitoring).toBe(15);
    expect(r.termAverage).toBe(13);
  });
  it("بدون معتمد يُستعمل المحسوب", () => {
    const r = recomputeRecord(rec({ continuousScore: 10, test1Score: 14, examScore: 12 }));
    expect(r.continuousMonitoring).toBe(12);
    expect(r.termAverage).toBe(12);
  });
  it("الغياب عن الفرض أو الاختبار يبقى غ", () => {
    const r = recomputeRecord(rec({ continuousScore: 10, test1Score: "غ", examScore: 12, continuousAdjusted: 15 }));
    expect(r.continuousMonitoring).toBe("غ");
    expect(r.termAverage).toBe("غ");
  });
  it("adjustedContinuous يحدّ القيمة 0..20", () => {
    expect(adjustedContinuous({ continuousAdjusted: 25 })).toBe(20);
    expect(adjustedContinuous({})).toBeUndefined();
  });
  it("الترتيب حسب المعدل", () => {
    const a = rec({ id: "a", studentName: "أ", termAverage: 12 });
    const b = rec({ id: "b", studentName: "ب", termAverage: 15 });
    rerank([a, b], 1);
    expect([a.rank, b.rank]).toEqual([2, 1]);
  });
});
