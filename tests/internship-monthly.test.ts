import { describe, expect, it } from "vitest";
import { curriculumSections } from "@/lib/curriculum";
import { monthView, monthWeeks, sanitizeMonthly } from "@/lib/progression";
import {
  EVAL_ITEMS,
  SESSIONS,
  emptyNotebook,
  evalSummary,
  internshipProgress,
  sanitizeNotebook,
  sessionDone,
  withAllSessions,
} from "@/lib/internship";
import type { ProgressionPlan, WeeklyDiaryEntry } from "@/lib/types";

const E = (p: Partial<WeeklyDiaryEntry>): WeeklyDiaryEntry => ({
  id: Math.random().toString(36),
  date: "2026-12-13",
  periodTime: "08:00 - 09:00",
  className: "1م1",
  lessonTitle: "درس",
  createdAt: "2026-01-01",
  ...p,
});

const PLAN: ProgressionPlan = {
  id: "level-1",
  level: 1,
  yearStart: "2026-09-20",
  breaks: [{ from: "2026-12-20", to: "2027-01-01" }],
  sections: [
    {
      id: "s",
      title: "الكسور",
      resources: [
        { id: "r1", title: "مفهوم الكسر", weekFrom: 12 },
        { id: "r2", title: "مقارنة الكسور", weekFrom: 13 },
      ],
    },
  ],
};

describe("monthly plan", () => {
  it("assigns each school week to the month of its Tuesday", () => {
    expect(monthWeeks("2026-12").map((w) => w.sunday)).toEqual(["2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"]);
    expect(monthWeeks("2027-01")[0].sunday).toBe("2027-01-03");
  });
  it("shows planned per week and what each class actually did", () => {
    const entries = [
      E({ date: "2026-12-07", lessonTitle: "مفهوم الكسر" }),
      E({ date: "2026-12-08", lessonTitle: "تابع: مفهوم الكسر" }),
      E({ date: "2026-12-09", lessonTitle: "فراغ" }),
      E({ date: "2026-12-14", lessonTitle: "تمارين حرة", className: "1م2" }),
    ];
    const v = monthView(PLAN, entries, "2026-12", ["1م1", "1م2"]);
    const w = v.find((x) => x.sunday === "2026-12-06")!;
    expect(w.week).toBe(12);
    expect(w.planned.map((r) => r.id)).toEqual(["r1"]);
    expect(w.done["1م1"]).toEqual(["مفهوم الكسر"]);
    expect(v.find((x) => x.sunday === "2026-12-13")!.done["1م2"]).toEqual(["تمارين حرة"]);
    expect(v.find((x) => x.sunday === "2026-12-20")!.holiday).toBe(true);
    expect(monthView(undefined, entries, "2026-12", ["1م1"])[1].planned).toEqual([]);
  });
  it("sanitizes the teacher's edits", () => {
    expect(sanitizeMonthly({ level: 1, month: "bad" })).toBeNull();
    const m = sanitizeMonthly({ level: 1, month: "2026-12", weeks: [{ sunday: "2026-12-06", planned: " x ", notes: "" }, { sunday: "no" }] });
    expect(m).toMatchObject({ id: "1-2026-12", weeks: [{ sunday: "2026-12-06", planned: "x" }] });
  });
});

describe("curriculum prefill", () => {
  it("fills year 1 and year 2 from the 2016 curriculum", () => {
    const y1 = curriculumSections(1);
    expect(y1[0].title).toContain("الأعداد الطبيعية");
    expect(y1.every((s) => s.resources.length > 0 && s.field)).toBe(true);
    expect(y1[0].resources[0].number).toBe(1);
    expect(curriculumSections(2).some((s) => s.title === "التناظر المركزي")).toBe(true);
    expect(curriculumSections(3)).toEqual([]);
  });
});

describe("internship notebook", () => {
  it("has the 15 official sessions and 20 evaluation items", () => {
    expect(SESSIONS.map((s) => s.n)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(EVAL_ITEMS.map((i) => i.n)).toEqual(Array.from({ length: 20 }, (_, i) => String(i + 1).padStart(2, "0")));
    expect(SESSIONS[10].fields.filter((f) => f.kind === "yesno")).toHaveLength(7);
  });
  it("starts empty: no names anywhere", () => {
    const nb = emptyNotebook();
    expect(nb.info).toEqual({});
    expect(nb.sessions).toHaveLength(15);
    expect(internshipProgress(nb)).toMatchObject({ done: 0, total: 15 });
  });
  it("counts done sessions and keeps all 15 in order", () => {
    const nb = withAllSessions({ ...emptyNotebook(), sessions: [{ id: "s3", n: 3, done: true }, { id: "s1", n: 1, date: "2026-10-01", notes: "ok" }] });
    expect(nb.sessions.map((s) => s.n)).toEqual(SESSIONS.map((s) => s.n));
    expect(sessionDone(nb.sessions[0])).toBe(true);
    expect(sessionDone({ id: "s2", n: 2, date: "2026-10-02" })).toBe(false);
    expect(internshipProgress(nb)).toMatchObject({ done: 2, next: { n: 2 } });
  });
  it("summarizes the evaluation", () => {
    expect(evalSummary({ "01": "full", "02": "partial", "20": "none" })).toEqual({ full: 1, partial: 1, none: 1, empty: 17 });
  });
  it("sanitizes: known keys only, valid levels, valid dates", () => {
    const nb = sanitizeNotebook({
      info: { traineeName: " أ ", hacker: "x" },
      sessions: [
        { n: 11, values: { q1: "نعم", evil: "x" }, date: "2026-11-01", from: "08:00", done: true },
        { n: 99 },
      ],
      evaluation: { mentor: { "01": "full", "02": "bogus", "99": "full" }, self: {}, date: "nope" },
      seminars: [{ month: "سبتمبر", header: { school: "م", email: "x" }, grid: { yearly: "✓", bad: 1 }, activities: [{ activity: "" }] }],
    });
    expect(nb?.info).toEqual({ traineeName: "أ" });
    expect(nb?.sessions).toHaveLength(1);
    expect(nb?.sessions[0]).toMatchObject({ id: "s11", values: { q1: "نعم" }, done: true });
    expect(nb?.evaluation).toEqual({ mentor: { "01": "full" }, self: {} });
    expect(nb?.seminars[0]).toMatchObject({ month: "أكتوبر", header: { school: "م" }, grid: { yearly: "✓" }, activities: [] });
    expect(sanitizeNotebook("x")).toBeNull();
  });
});
