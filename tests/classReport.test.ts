import { describe, expect, it } from "vitest";
import {
  bandOf,
  classBlocks,
  honorBoard,
  levelOf,
  metricValue,
  metricsWithData,
  mixesLevels,
  MAIN_METRICS,
  rowsOfClasses,
  summarize,
} from "../src/lib/classReport";

const r = (name: string, cls: string, extra: Record<string, unknown>) => ({ studentName: name, className: cls, ...extra });

describe("metricValue", () => {
  it("uses the adjusted continuous score when present", () => {
    expect(metricValue(r("a", "1م1", { continuousScore: 12, continuousAdjusted: 14 }), "continuous")).toBe(14);
    expect(metricValue(r("a", "1م1", { continuousScore: "12,5" }), "continuous")).toBe(12.5);
  });
  it("rejects absent and out-of-scale values per column max", () => {
    expect(metricValue(r("a", "1م1", { behaviorScore: 5 }), "behaviorScore")).toBeNull();
    expect(metricValue(r("a", "1م1", { behaviorScore: 4 }), "behaviorScore")).toBe(4);
    expect(metricValue(r("a", "1م1", { examScore: "غ" }), "examScore")).toBeNull();
  });
});

describe("bandOf", () => {
  it("scales bands to the column max", () => {
    expect(bandOf(4.9, 20)).toBe(0);
    expect(bandOf(10, 20)).toBe(2);
    expect(bandOf(15, 20)).toBe(4);
    expect(bandOf(20, 20)).toBe(5);
    expect(bandOf(2, 4)).toBe(2); // 50%
    expect(bandOf(4, 4)).toBe(5);
    expect(bandOf(0, 2)).toBe(0);
  });
});

describe("summarize", () => {
  const rows = [
    r("a", "1م1", { behaviorScore: 4 }),
    r("b", "1م1", { behaviorScore: 3 }),
    r("c", "1م2", { behaviorScore: 2 }),
    r("d", "1م2", { behaviorScore: 0 }),
    r("e", "1م2", { behaviorScore: "غ" }),
  ];
  it("computes rates against the column scale", () => {
    const s = summarize(rows, "behaviorScore");
    expect(s.recorded).toBe(4);
    expect(s.absent).toBe(1);
    expect(s.mean).toBe(2.25);
    expect(s.meanPct).toBe(56);
    expect(s.passRate).toBe(75); // ≥ 2
    expect(s.goodRate).toBe(50); // ≥ 3
    expect(s.fullMark).toBe(1);
    expect(s.zero).toBe(1);
    expect(s.bands.reduce((a, b) => a + b, 0)).toBe(4);
    expect(s.median).toBe(2.5);
  });
  it("handles no data", () => {
    const s = summarize([], "examScore");
    expect(s.mean).toBeNull();
    expect(s.passRate).toBeNull();
  });
});

describe("classes", () => {
  const rows = [r("a", "1م1", { examScore: 10 }), r("b", "1م 2", { examScore: 12 }), r("c", "2م3", {})];
  it("filters, groups and detects mixed levels", () => {
    expect(rowsOfClasses(rows, ["1م1", "1م2"])).toHaveLength(2);
    expect(classBlocks(rows, ["1م1", "1م3", "1م2"]).map((b) => b.className)).toEqual(["1م1", "1م2"]);
    expect(levelOf("2م3")).toBe("2");
    expect(mixesLevels(["1م1", "1م2"])).toBe(false);
    expect(mixesLevels(["1م1", "2م3"])).toBe(true);
  });
  it("lists only metrics that have data", () => {
    expect(metricsWithData(rows, MAIN_METRICS).map((m) => m.key)).toEqual(["examScore"]);
  });
});

describe("honorBoard", () => {
  const rows = [
    r("أ", "1م1", { termAverage: 18 }),
    r("ب", "1م2", { termAverage: 17 }),
    r("ت", "1م1", { termAverage: 17 }),
    r("ث", "1م2", { termAverage: 16 }),
    r("ج", "1م1", { termAverage: 15 }),
    r("ح", "1م1", { termAverage: "غ" }),
  ];
  it("ranks competitively and keeps ties at the cut", () => {
    expect(honorBoard(rows, "termAverage", 2).map((e) => [e.rank, e.name])).toEqual([
      [1, "أ"],
      [2, "ب"],
      [2, "ت"],
    ]);
    expect(honorBoard(rows, "termAverage", 3).map((e) => e.rank)).toEqual([1, 2, 2]);
    expect(honorBoard(rows, "termAverage", 4).map((e) => e.rank)).toEqual([1, 2, 2, 4]);
  });
  it("ignores absent students", () => {
    expect(honorBoard(rows, "termAverage", 10)).toHaveLength(5);
  });
});
