import { describe, expect, it } from "vitest";
import { computeAlerts } from "@/lib/alerts";

describe("computeAlerts", () => {
  it("flags weak evaluation, missing homework and tools", () => {
    const out = computeAlerts({
      evaluations: [{ studentName: "علي", className: "1م1", totalScore: 3, homeworkScore: 0, toolsScore: 1 }],
    });
    expect(out).toHaveLength(1);
    expect(out[0].reasons).toHaveLength(3);
    expect(out[0].className).toBe("1م1");
  });
  it("does not flag students who were never evaluated (all zeros)", () => {
    expect(computeAlerts({ evaluations: [{ studentName: "س", className: "1م1", totalScore: 0, homeworkScore: 0, toolsScore: 0 }] })).toEqual([]);
  });
  it("counts repeated penalties across spelling variants", () => {
    const out = computeAlerts({
      penalties: [
        { studentName: "أحمد", className: "2م3" },
        { studentName: "احمد", className: "2م3" },
      ],
    });
    expect(out[0].reasons[0]).toContain("2 خصومات");
  });
  it("flags low term average and a drop between quizzes (string scores)", () => {
    const out = computeAlerts({
      gradebookRecords: [
        { studentName: "ليلى", className: "1م2", termAverage: 6.5, quiz1Score: "12", quiz2Score: "7,5" },
        { studentName: "نور", className: "1م2", termAverage: 15, quiz1Score: "14", quiz2Score: "15" },
      ],
    });
    expect(out.map((a) => a.studentName)).toEqual(["ليلى"]);
    expect(out[0].reasons.some((r) => r.includes("تراجع"))).toBe(true);
  });
  it("merges one student's signals and ranks by severity", () => {
    const out = computeAlerts({
      evaluations: [
        { studentName: "منى", className: "1م1", totalScore: 4, homeworkScore: 3, toolsScore: 3 },
        { studentName: "كريم", className: "1م1", totalScore: 6, homeworkScore: 0, toolsScore: 1 },
      ],
      gradebookRecords: [{ studentName: "كريم", className: "1م1", termAverage: 5 }],
    });
    expect(out[0].studentName).toBe("كريم");
    expect(out[0].reasons.length).toBeGreaterThan(out[1].reasons.length);
  });
  it("ignores partial averages while the term is still pending", () => {
    const out = computeAlerts({
      gradebookRecords: [{ studentName: "هدى", className: "1م1", termAverage: 2, appreciation: "قيد المتابعة والتقويم (في انتظار الاختبار الفصلي) ⏳" }],
    });
    expect(out).toEqual([]);
  });
  it("handles empty input", () => {
    expect(computeAlerts({})).toEqual([]);
  });
});
