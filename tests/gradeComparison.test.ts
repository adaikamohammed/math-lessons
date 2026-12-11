import { describe, expect, it } from "vitest";
import {
  bandIndex,
  categorize,
  categoryText,
  compareByClass,
  DEFAULT_RULES,
  maskCount,
  score20,
  seriesStats,
  studentPairs,
} from "../src/lib/gradeComparison";

const row = (name: string, cls: string, test: unknown, exam: unknown) => ({
  studentName: name,
  className: cls,
  test1Score: test,
  examScore: exam,
});

describe("score20", () => {
  it("accepts numbers, Arabic digits and commas; rejects absent and out of range", () => {
    expect(score20(12.5)).toBe(12.5);
    expect(score20("١٤,٥")).toBe(14.5);
    expect(score20("غ")).toBeNull();
    expect(score20("")).toBeNull();
    expect(score20(25)).toBeNull();
    expect(score20(-1)).toBeNull();
  });
});

describe("bandIndex", () => {
  it("puts boundaries in the upper band and 20 in the last band", () => {
    expect(bandIndex(4.99)).toBe(0);
    expect(bandIndex(5)).toBe(1);
    expect(bandIndex(10)).toBe(2);
    expect(bandIndex(12)).toBe(3);
    expect(bandIndex(15)).toBe(4);
    expect(bandIndex(18)).toBe(5);
    expect(bandIndex(20)).toBe(5);
  });
});

describe("seriesStats", () => {
  const rows = [
    row("a", "1م1", 4, 0),
    row("b", "1م1", 9.5, 11),
    row("c", "1م1", 10, 15),
    row("d", "1م1", 15, 18),
    row("e", "1م1", 18, 20),
    row("f", "1م1", "غ", ""),
  ];
  it("counts thresholds, bands, absences and pass rate among recorded only", () => {
    const s = seriesStats(rows, "test1Score");
    expect(s.total).toBe(6);
    expect(s.recorded).toBe(5);
    expect(s.absent).toBe(1);
    expect(s.atLeast).toEqual({ 18: 1, 15: 2, 12: 2, 10: 3 });
    expect(s.below10).toBe(2);
    expect(s.below5).toBe(1);
    expect(s.bands).toEqual([1, 1, 1, 0, 1, 1]);
    expect(s.passRate).toBe(60);
    expect(s.mean).toBe(11.3);
    expect(s.median).toBe(10);
    expect(s.curve.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 1);
  });
  it("handles an empty group", () => {
    const s = seriesStats([], "examScore");
    expect(s.mean).toBeNull();
    expect(s.passRate).toBeNull();
    expect(s.curve.every((v) => v === 0)).toBe(true);
  });
});

describe("compareByClass", () => {
  it("drops empty classes and builds an overall line", () => {
    const rows = [row("a", "1م1", 10, 12), row("b", "1م 2", 8, 9), row("c", "2م3", 15, 16)];
    const { perClass, overall } = compareByClass(rows, "test1Score", ["1م1", "1م2", "1م3"]);
    expect(perClass.map((c) => c.className)).toEqual(["1م1", "1م2"]);
    expect(overall.total).toBe(2);
    expect(overall.exam.mean).toBe(10.5);
  });
});

describe("maskCount", () => {
  it("hides 1 and 2 only when enabled", () => {
    expect(maskCount(0, true)).toBe("0");
    expect(maskCount(2, true)).toBe("أقل من 3");
    expect(maskCount(3, true)).toBe("3");
    expect(maskCount(1, false)).toBe("1");
  });
});

describe("categorize", () => {
  const rows = [
    row("متفوق", "1م1", 16, 17), // stableTop
    row("متحسن", "1م1", 8, 13), // improved + crossedUp
    row("متراجع", "1م1", 14, 9), // declined + droppedBelow
    row("ضعيف", "1م1", 6, 7), // persistentWeak
    row("ثابت", "1م1", 12, 12),
    row("غائب", "1م1", 11, "غ"), // absent
    row("فارغ", "1م1", "", ""), // ignored
  ];
  const c = categorize(studentPairs(rows, "test1Score"), DEFAULT_RULES);
  const names = (k: keyof typeof c.groups) => c.groups[k].map((p) => p.name);

  it("puts each student in the right (possibly overlapping) groups", () => {
    expect(names("stableTop")).toEqual(["متفوق"]);
    expect(names("improved")).toEqual(["متحسن"]);
    expect(names("crossedUp")).toEqual(["متحسن"]);
    expect(names("declined")).toEqual(["متراجع"]);
    expect(names("droppedBelow")).toEqual(["متراجع"]);
    expect(names("persistentWeak")).toEqual(["ضعيف"]);
    expect(names("absent")).toEqual(["غائب"]);
  });

  it("summarises the movement", () => {
    expect(c.paired).toBe(5);
    expect(c.improved).toBe(3);
    expect(c.declined).toBe(1);
    expect(c.same).toBe(1);
    expect(c.avgDelta).toBe(0.4);
  });

  it("treats an exact delta of 3 as clear improvement", () => {
    const g = categorize(studentPairs([row("x", "1م1", 10, 13)], "test1Score"));
    expect(g.groups.improved).toHaveLength(1);
  });

  it("formats a copyable text with signed deltas", () => {
    const t = categoryText("declined", c.groups.declined, DEFAULT_RULES, "1م1");
    expect(t).toContain("متراجع (1م1) — الفرض 14 ← الاختبار 9 (-5)");
    expect(categoryText("stableTop", [], DEFAULT_RULES, "1م1")).toContain("لا أحد");
  });
});

import { parentComparison, parentVerdict } from "../src/lib/gradeComparison";

describe("parentComparison", () => {
  it("classifies the delta", () => {
    expect(parentVerdict(4)).toBe("bigUp");
    expect(parentVerdict(1.5)).toBe("up");
    expect(parentVerdict(0.5)).toBe("stable");
    expect(parentVerdict(-0.99)).toBe("stable");
    expect(parentVerdict(-2)).toBe("down");
    expect(parentVerdict(-3)).toBe("bigDown");
    expect(parentVerdict(null)).toBe("incomplete");
  });

  it("gives the student's delta and class averages", () => {
    const rows = [
      { test1Score: 10, examScore: 14 },
      { test1Score: 12, examScore: 11 },
      { test1Score: 8, examScore: 9 },
      { test1Score: "غ", examScore: 15 },
    ];
    const c = parentComparison(rows[0], rows);
    expect(c.delta).toBe(4);
    expect(c.verdict).toBe("bigUp");
    expect(c.classCount).toBe(3);
    expect(c.classTestAvg).toBe(10);
    expect(c.classExamAvg).toBe(11.33);
    expect(c.classDeltaAvg).toBe(1.33);
  });

  it("hides class averages for tiny groups and handles absence", () => {
    const rows = [{ test1Score: "غ", examScore: 12 }, { test1Score: 9, examScore: 10 }];
    const c = parentComparison(rows[0], rows);
    expect(c.delta).toBeNull();
    expect(c.testState).toBe("absent");
    expect(c.verdict).toBe("incomplete");
    expect(c.classTestAvg).toBeNull();
    expect(parentComparison(null, rows).verdict).toBe("incomplete");
  });
});
