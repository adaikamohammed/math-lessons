import { describe, expect, it } from "vitest";
import {
  bandCounts,
  buildPublicStats,
  getPublicStatsSettings,
  groupStats,
  levelOf,
  mergeSmallBands,
  MIN_BAND,
} from "../src/lib/publicStats";

const rec = (i: number, cls: string, avg: number | string, extra: Record<string, unknown> = {}) => ({
  id: `g${cls}${i}`,
  studentId: `s${cls}${i}`,
  studentName: `تلميذ ${cls} ${i}`,
  className: cls,
  trimester: 1 as const,
  termAverage: avg,
  ...extra,
});
const stu = (i: number, cls: string) => ({ id: `s${cls}${i}`, studentName: `تلميذ ${cls} ${i}`, className: cls });

describe("settings", () => {
  it("is closed by default, trimester 1", () => {
    expect(getPublicStatsSettings({})).toEqual({ open: false, trimester: 1, updatedAt: undefined });
    expect(getPublicStatsSettings({ publicStats: { open: true, trimester: 2 } }).trimester).toBe(2);
  });
});

describe("bands", () => {
  it("counts into fixed bands, 20 in the last one", () => {
    const b = bandCounts([0, 4.99, 5, 9.99, 10, 20]);
    expect(b.map((x) => x.count)).toEqual([2, 1, 1, 1, 0, 0, 1]);
  });

  it("never leaves a band with 1 or 2 students", () => {
    const merged = mergeSmallBands(bandCounts([1, 6, 6, 6, 9, 11, 11, 11, 13, 13, 13, 15, 18]));
    for (const b of merged) expect(b.count === 0 || b.count >= MIN_BAND).toBe(true);
    expect(merged.reduce((a, b) => a + b.count, 0)).toBe(13);
    // contiguous ranges, from 0 to 20
    expect(merged[0].from).toBe(0);
    expect(merged[merged.length - 1].to).toBe(20);
    for (let i = 1; i < merged.length; i++) expect(merged[i].from).toBe(merged[i - 1].to);
  });

  it("collapses to one band if everything is tiny", () => {
    const merged = mergeSmallBands(bandCounts([3, 19]));
    expect(merged.filter((b) => b.count > 0)).toHaveLength(1);
  });
});

describe("groupStats", () => {
  it("suppresses tiny groups", () => {
    const g = groupStats("x", [rec(1, "1م1", 12), rec(2, "1م1", 8)] as any);
    expect(g.suppressed).toBe(true);
    expect(g.mean).toBeNull();
    expect(g.bands).toEqual([]);
  });

  it("computes aggregates and ignores absences", () => {
    const rows = [10, 12, 14, 8, 16, "غ"].map((a, i) => rec(i, "1م1", a, { test1Score: 10 + i, examScore: "غ" }));
    const g = groupStats("1م1", rows as any);
    expect(g.count).toBe(5);
    expect(g.mean).toBe(12);
    expect(g.median).toBe(12);
    expect(g.passRate).toBe(80);
    expect(g.excellentRate).toBe(40);
    expect(g.means.test).toBe(12.5);
    expect(g.means.exam).toBeNull(); // no numeric exams
  });

  it("output carries no names", () => {
    const rows = [10, 12, 14, 8, 16].map((a, i) => rec(i, "1م1", a));
    expect(JSON.stringify(groupStats("1م1", rows as any))).not.toContain("تلميذ");
  });
});

describe("buildPublicStats", () => {
  it("groups by roster class, level and overall, for one trimester", () => {
    const roster = [...[1, 2, 3, 4, 5].map((i) => stu(i, "1م1")), ...[1, 2, 3, 4, 5].map((i) => stu(i, "2م3"))];
    const records = [
      ...[1, 2, 3, 4, 5].map((i) => rec(i, "1م1", 10 + i)),
      ...[1, 2, 3, 4, 5].map((i) => rec(i, "2م3", 5 + i)),
      { ...rec(1, "1م1", 1), id: "t2", trimester: 2 as const },
    ];
    const p = buildPublicStats({ studentRoster: roster as any, gradebookRecords: records as any }, 1);
    expect(p.classes.map((c) => c.label)).toEqual(["1م1", "2م3"]);
    expect(p.classes[0].mean).toBe(13);
    expect(p.levels.map((l) => l.label)).toEqual(["السنة الأولى", "السنة الثانية"]);
    expect(p.overall.count).toBe(10);
    expect(JSON.stringify(p)).not.toContain("تلميذ");
  });

  it("levelOf", () => {
    expect(levelOf("1م2")).toBe(1);
    expect(levelOf("2 م 3")).toBe(2);
    expect(levelOf("x")).toBeNull();
  });
});
