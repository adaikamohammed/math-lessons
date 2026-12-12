import { describe, expect, it } from "vitest";
import { lenientValue, raiseChoices, realContinuous, suggestContinuous, lenientOptions } from "../src/lib/gradeInsights";

// (التقويم، الفرض، الاختبار) لأستاذ متساهل، منقولة تقريبياً من ورقة حجز نقاط (بلا أسماء)
const SHEET: [number, number, number][] = [
  [20, 19, 15], [15, 4, 3], [20, 18, 17], [20, 19, 20], [18, 4, 6], [20, 20, 20], [16, 13, 8], [18, 9, 7],
  [16, 14, 15], [18, 10, 10], [17, 8, 7], [15, 7, 4], [20, 20, 17], [19, 20, 20], [20, 18, 18], [19, 13, 12],
  [18, 20, 20], [20, 20, 20], [16, 6, 10], [16, 5, 8], [17, 7, 10], [18, 16, 18], [17, 2, 8], [20, 20, 20],
  [17, 12, 13], [18, 13, 8], [15, 7, 3], [17, 12, 10], [20, 20, 20], [17, 3, 0], [15, 4, 4], [16, 14, 8],
  [18, 16, 16], [20, 18, 12],
];

describe("lenient system", () => {
  it("follows floor + (20 − floor) × p / 20, rounded up to 0.5", () => {
    expect(lenientValue(0)).toBe(15);
    expect(lenientValue(8)).toBe(17);
    expect(lenientValue(10)).toBe(17.5);
    expect(lenientValue(13)).toBe(18.5); // 18.25 → 18.5
    expect(lenientValue(20)).toBe(20);
    expect(lenientValue(10, 10)).toBe(15);
    expect(lenientValue(0, 12)).toBe(12);
  });

  it("reproduces the lenient teacher's sheet within one point on average", () => {
    const err = SHEET.map(([c, t, e]) => Math.abs(c - lenientValue((t + e) / 2)));
    const mae = err.reduce((a, b) => a + b, 0) / err.length;
    expect(mae).toBeLessThan(1);
  });

  it("is used by suggestContinuous with the lenient options", () => {
    const s = suggestContinuous({ studentName: "x", behaviorScore: 2, quiz1Score: 1, quiz2Score: 1, test1Score: 15, examScore: 6.5 }, lenientOptions(15));
    expect(s.current).toBe(4);
    expect(s.suggested).toBe(18); // 15 + 10.75/4 = 17.69 → 18
  });
});

describe("real vs approved continuous", () => {
  it("keeps the real value from the cells even after approval", () => {
    const row = { studentName: "x", behaviorScore: 2, quiz1Score: 1, quiz2Score: 1, continuousScore: 17, continuousAdjusted: 17 };
    expect(realContinuous(row)).toBe(4);
  });

  it("falls back to the pre-approval base when there are no cells", () => {
    expect(realContinuous({ studentName: "x", continuousScore: 16, continuousAdjusted: 16, continuousBase: 9 })).toBe(9);
    expect(realContinuous({ studentName: "x", continuousScore: 12 })).toBe(12);
  });

  it("offers both systems from the real value, never lowering it", () => {
    const row = { studentName: "x", behaviorScore: 2, quiz1Score: 1, quiz2Score: 1, test1Score: 15, examScore: 6.5, continuousAdjusted: 10 };
    const c = raiseChoices(row, 15);
    expect(c.real).toBe(4);
    expect(c.approved).toBe(10);
    expect(c.performanceIndex).toBe(9.33);
    expect(c.performance).toBe(9.5);
    expect(c.lenient).toBe(18);
    const strong = raiseChoices({ studentName: "y", behaviorScore: 4, quiz1Score: 4, quiz2Score: 4, homework1Score: 2, homework2Score: 2, notebook1Score: 2, notebook2Score: 2, test1Score: 5, examScore: 5 }, 10);
    expect(strong.real).toBe(20);
    expect(strong.performance).toBe(20);
    expect(strong.lenient).toBe(20);
  });

  it("makes no automatic offer when the student was absent", () => {
    const c = raiseChoices({ studentName: "x", behaviorScore: 2, test1Score: "غ", examScore: 12 });
    expect(c.absent).toBe(true);
    expect(c.performance).toBeNull();
    expect(c.lenient).toBeNull();
  });
});

import { parentSafeGrade } from "../src/lib/gradeCalc";

describe("parentSafeGrade", () => {
  it("shows parents both the real and the approved continuous when raised", () => {
    const g = parentSafeGrade({
      studentName: "x", behaviorScore: 2, quiz1Score: 1, quiz2Score: 1, bonusScore: 0, continuousScore: 17.5,
      continuousAdjusted: 17.5, continuousBase: 4, continuousRaiseMode: "lenient:15", continuousSuggested: 17.5,
      test1Score: 15, examScore: 6.5, termAverage: 9.8,
    })!;
    expect(g.continuousRaised).toBe(true);
    expect(g.continuousScore).toBe(17.5);
    expect(g.continuousReal).toBe(4);
    expect(g.behaviorScore).toBe(2);
    for (const k of ["continuousBase", "continuousRaiseMode", "continuousAdjusted", "continuousSuggested"]) {
      expect(k in g).toBe(false);
    }
  });

  it("uses the pre-raise value as real when there are no cells", () => {
    const g = parentSafeGrade({ studentName: "x", continuousScore: 16, continuousAdjusted: 16, continuousBase: 9 })!;
    expect(g.continuousReal).toBe(9);
  });

  it("leaves a normal record's cells untouched", () => {
    const g = parentSafeGrade({ studentName: "x", behaviorScore: 3, continuousScore: 3 })!;
    expect(g.behaviorScore).toBe(3);
    expect(g.continuousRaised).toBeUndefined();
    expect(parentSafeGrade(null)).toBeNull();
  });
});
