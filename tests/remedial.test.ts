import { describe, expect, it } from "vitest";
import { attendanceSummary, nextRemedialSlot, sanitizeRemedial } from "../src/lib/remedial";

describe("remedial attendance", () => {
  it("sanitizes and sorts newest first", () => {
    const s = sanitizeRemedial([
      { id: "a", date: "2026-12-07", classes: ["1 م 1"], invited: ["s1", "s1", 5], present: ["s1"] },
      { id: "b", date: "2026-12-14", classes: [], invited: [], present: [] },
      { id: "bad", date: "14/12" },
    ])!;
    expect(s.map((x) => x.id)).toEqual(["b", "a"]);
    expect(s[1].classes).toEqual(["1م1"]);
    expect(s[1].invited).toEqual(["s1"]);
    expect(sanitizeRemedial("x")).toBeNull();
  });
  it("summarises invited vs attended, weakest first", () => {
    const roster = [
      { id: "s1", studentName: "أ", className: "1م1" },
      { id: "s2", studentName: "ب", className: "1م1" },
      { id: "s3", studentName: "ج", className: "1م1" },
    ];
    const sessions = [
      { id: "1", date: "2026-12-07", classes: ["1م1"], invited: ["s1", "s2"], present: ["s1", "s3"] },
      { id: "2", date: "2026-12-14", classes: ["1م1"], invited: ["s1", "s2"], present: ["s1"] },
    ];
    const r = attendanceSummary(sessions, roster);
    expect(r.map((x) => [x.id, x.invited, x.attendedInvited, x.attended])).toEqual([
      ["s2", 2, 0, 0],
      ["s1", 2, 2, 2],
      ["s3", 0, 0, 1],
    ]);
  });
  it("finds the next remedial slot from the timetable", () => {
    const tt = { slots: [{ day: 1, periodTime: "16:00 - 17:00", className: "", kind: "remedial" as const }], offDays: [] };
    expect(nextRemedialSlot(tt, "2026-12-15")).toEqual({ date: "2026-12-21", time: "16:00 - 17:00" }); // الإثنين
    expect(nextRemedialSlot(null, "2026-12-15")).toBeNull();
  });
});
