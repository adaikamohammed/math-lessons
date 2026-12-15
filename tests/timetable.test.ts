import { describe, expect, it } from "vitest";
import { SUGGESTED_TIMETABLE, expectedSessions, fillWeek, missingSessions, offScheduleEntries, sanitizeTimetable, weeklyLoad } from "../src/lib/timetable";

const e = (date: string, periodTime: string, className: string) =>
  ({ id: date + periodTime + className, date, periodTime, className, lessonTitle: "x", createdAt: "" }) as any;
const tt = SUGGESTED_TIMETABLE;

describe("timetable", () => {
  it("suggested timetable: 5 sessions per class, 20 total + remedial", () => {
    const load = weeklyLoad(tt);
    expect(load.map((l) => [l.className, l.total, l.tafwij])).toEqual([
      ["1م1", 5, 1],
      ["1م2", 5, 1],
      ["1م3", 5, 1],
      ["2م3", 5, 1],
    ]);
    expect(tt.slots.filter((x) => x.kind === "remedial")).toHaveLength(1);
  });

  it("expected sessions for one week (Sun 2026-12-13 → Thu 12-17)", () => {
    const x = expectedSessions(tt, "2026-12-13", "2026-12-17");
    expect(x).toHaveLength(21);
    expect(x[0]).toMatchObject({ date: "2026-12-13", periodTime: "09:00 - 10:00", className: "2م3" });
  });

  it("skips breaks, off days and days before validFrom", () => {
    expect(expectedSessions(tt, "2026-12-20", "2026-12-24", [{ from: "2026-12-20", to: "2027-01-01" }])).toHaveLength(0);
    const withOff = { ...tt, offDays: [{ from: "2026-12-14", to: "2026-12-14", reason: "غياب" }] };
    expect(expectedSessions(withOff, "2026-12-13", "2026-12-17")).toHaveLength(21 - 7);
    expect(expectedSessions(tt, "2026-09-01", "2026-09-19")).toHaveLength(0);
  });

  it("missing sessions: by slot, or same class same day counts as written", () => {
    const entries = [
      e("2026-12-14", "08:00 - 09:00", "1م1"),
      e("2026-12-14", "13:00 - 14:00", "1م2"), // 1م2 moved: counts for Monday's 1م2
    ];
    const miss = missingSessions(tt, entries, "2026-12-14", "2026-12-14");
    expect(miss.map((x) => x.className)).toEqual(["1م3", "2م3", "1م1", "2م3"]);
    expect(miss.some((x) => x.kind === "remedial")).toBe(false);
  });

  it("off-schedule entries are listed", () => {
    const off = offScheduleEntries(tt, [e("2026-12-14", "08:00 - 09:00", "1م1"), e("2026-12-14", "13:00 - 14:00", "1م2")], "2026-12-01", "2026-12-31");
    expect(off.map((x) => x.className)).toEqual(["1م2"]);
  });

  it("fillWeek fills only empty slots, with suggested titles", () => {
    const fresh = fillWeek(tt, [e("2026-12-13", "09:00 - 10:00", "2م3")], "2026-12-15", (c) => (c === "1م1" ? "مورد 14" : undefined), [], "now");
    expect(fresh).toHaveLength(20);
    const mon14 = fresh.find((x) => x.date === "2026-12-14" && x.periodTime === "14:00 - 15:00")!;
    expect(mon14).toMatchObject({ className: "1م1", sessionType: "تفويج", lessonTitle: "أعمال موجهة (تفويج): مورد 14" });
    expect(fresh.find((x) => x.className === "استدراك")!.lessonTitle).toBe("حصة استدراك");
  });

  it("sanitizes input", () => {
    const t = sanitizeTimetable({
      slots: [
        { day: 1, periodTime: "8:00-9:00", className: "1 م 1", kind: "class" },
        { day: 1, periodTime: "08:00 - 09:00", className: "1م2" }, // duplicate cell
        { day: 7, periodTime: "08:00 - 09:00", className: "1م2" },
        { day: 2, periodTime: "16:00 - 17:00", className: "zz", kind: "remedial" },
      ],
      offDays: [{ from: "2026-12-20", to: "2026-12-10", reason: "x" }, { from: "bad" }],
      validFrom: "2026-09-20",
    }, "now")!;
    expect(t.slots).toHaveLength(2);
    expect(t.slots[0]).toMatchObject({ className: "1م1", periodTime: "08:00 - 09:00" });
    expect(t.slots[1]).toMatchObject({ className: "", kind: "remedial" });
    expect(t.offDays).toEqual([{ from: "2026-12-10", to: "2026-12-20", reason: "x" }]);
    expect(sanitizeTimetable("x")).toBeNull();
  });
});
