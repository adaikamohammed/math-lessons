import { describe, expect, it } from "vitest";
import {
  HOLIDAYS_PRESET_2026,
  TRAINING_PRESET_2026,
  buildDayMap,
  findConflicts,
  monthGrid,
  noTeachingBreaks,
  periodDates,
  sanitizeCalendar,
  schoolYearMonths,
  trainingStats,
} from "../src/lib/calendar";

const cal = { periods: TRAINING_PRESET_2026, events: [], absences: [] };

describe("training calendar 2026-2027 (El Oued)", () => {
  it("matches the official totals: 53 days, 265 hours", () => {
    const s = trainingStats(cal, "2026-12-15");
    expect(s.totalDays).toBe(53);
    expect(s.totalHours).toBe(265);
    expect(s.firstDay).toBe("2026-12-19");
    expect(s.next?.date).toBe("2026-12-19");
    expect(s.exam?.from).toBe("2027-07-17");
  });

  it("matches the per-month counts of the PDF", () => {
    const by = Object.fromEntries(trainingStats(cal, "2026-12-15").byMonth.map((m) => [m.month, m.days]));
    expect(by).toEqual({ "2026-12": 12, "2027-01": 5, "2027-02": 4, "2027-03": 12, "2027-04": 4, "2027-05": 4, "2027-07": 12 });
  });

  it("saturday-only periods and no-friday periods", () => {
    expect(periodDates(TRAINING_PRESET_2026[1])).toEqual([
      "2027-01-02", "2027-01-09", "2027-01-16", "2027-01-23", "2027-01-30",
      "2027-02-06", "2027-02-13", "2027-02-20", "2027-02-27", "2027-03-06",
    ]);
    expect(periodDates(TRAINING_PRESET_2026[0])).not.toContain("2026-12-25"); // جمعة
    expect(periodDates(TRAINING_PRESET_2026[0])).toHaveLength(12);
  });

  it("progress counts done, absent and remaining days", () => {
    const s = trainingStats({ ...cal, absences: [{ date: "2026-12-21" }] }, "2026-12-23");
    expect(s.doneDays).toBe(3); // 19, 20, 22 (21 absent)
    expect(s.absentDays).toBe(1);
    expect(s.remainingDays).toBe(53 - 4);
    expect(s.next?.date).toBe("2026-12-23");
  });
});

describe("day map and conflicts", () => {
  it("merges layers and finds conflicts", () => {
    const map = buildDayMap(
      {
        calendar: { periods: [...TRAINING_PRESET_2026, ...HOLIDAYS_PRESET_2026], events: [{ id: "e", date: "2027-01-05", title: "مجلس القسم", kind: "meeting" }], absences: [{ date: "2027-01-09" }] },
        sessionsPerWeekday: [5, 7, 4, 3, 2],
        tests: [{ date: "2027-01-12", title: "فرض 1م1", kind: "test" }],
        mentoring: [{ date: "2027-01-08", title: "حصة مرافقة 5" }],
        missing: { "2027-01-04": 2 },
      },
      "2026-12-01",
      "2027-07-31"
    );
    const kinds = (d: string) => (map.get(d) || []).map((x) => x.kind);
    expect(kinds("2027-01-16")).toEqual(["training"]); // سبت: لا حصص
    expect(kinds("2026-12-20")).toContain("holiday");
    expect(kinds("2026-12-20")).not.toContain("teaching"); // عطلة
    expect(kinds("2027-01-03")).toEqual(["teaching"]);
    expect(kinds("2027-01-05")).toEqual(["teaching", "event"]);
    expect(kinds("2027-01-04")).toContain("missing");
    const c = findConflicts(map).map((x) => `${x.date}: ${x.text}`);
    expect(c).toContain("2027-01-12: «فرض 1م1» في يوم عطلة"); // يناير 12
    expect(c).toContain("2027-01-08: «حصة مرافقة 5» يوم جمعة");
    expect(c).toContain("2027-01-09: غياب عن التكوين دون اعتذار مكتوب");
    expect(c.some((x) => x.includes("يوم تكوين وعندك"))).toBe(false); // التكوين في العطل والسبت
  });

  it("training on a school day is flagged", () => {
    const map = buildDayMap(
      { calendar: { periods: [{ id: "x", title: "يوم تكويني", kind: "training", from: "2027-02-08", to: "2027-02-08", days: "all" }], events: [], absences: [] }, sessionsPerWeekday: [5, 7, 4, 3, 2] },
      "2027-02-01",
      "2027-02-28"
    );
    expect(findConflicts(map)[0].text).toBe("يوم تكوين وعندك 7 حصص: رتّب التعويض مع الإدارة");
    expect(noTeachingBreaks({ periods: [{ id: "x", title: "t", kind: "training", from: "2027-02-06", to: "2027-02-08", days: "all" }], events: [], absences: [] })).toEqual([
      { from: "2027-02-07", to: "2027-02-07" },
      { from: "2027-02-08", to: "2027-02-08" },
    ]);
  });
});

describe("grid and sanitize", () => {
  it("month grid starts on Saturday like the official calendar", () => {
    const g = monthGrid("2026-12"); // 1 ديسمبر 2026 = الثلاثاء
    expect(g.slice(0, 4)).toEqual([null, null, null, "2026-12-01"]);
    expect(g.length % 7).toBe(0);
    expect(schoolYearMonths(2026)).toHaveLength(11);
  });

  it("sanitizes", () => {
    const c = sanitizeCalendar({
      periods: [{ title: "x", kind: "bad", from: "2027-01-10", to: "2027-01-01", days: "zz", hoursPerDay: 99 }, { title: "", from: "2027-01-01", to: "2027-01-01" }],
      events: [{ date: "2027-01-01", title: "اجتماع", kind: "meeting" }, { date: "bad", title: "x" }],
      absences: [{ date: "2027-01-02", excuseSubmitted: true }, { date: "2027-01-02" }],
    }, "now")!;
    expect(c.periods).toEqual([{ id: "p0_2027-01-10", title: "x", kind: "other", from: "2027-01-01", to: "2027-01-10", days: "all" }]);
    expect(c.events).toHaveLength(1);
    expect(c.absences).toEqual([{ date: "2027-01-02", excuseSubmitted: true }]);
    expect(sanitizeCalendar(null)).toBeNull();
  });
});
