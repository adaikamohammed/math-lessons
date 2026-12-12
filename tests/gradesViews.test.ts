import { describe, expect, it } from "vitest";
import type { LessonsData } from "../src/lib/types";
import { cleanDeviceId, deviceHash, MAX_DEVICES_PER_STUDENT, recordView, summarizeViews, viewKey } from "../src/lib/gradesViews";
import { mergeStates } from "../src/lib/merge";

const empty = () => ({ lessons: [] }) as unknown as LessonsData;
const now = new Date("2026-12-12T10:00:00Z");

describe("gradesViews", () => {
  it("counts a device once per student and trimester", () => {
    const d = empty();
    const v = { trimester: 1, className: "1م1", studentId: "s1", device: "aaa", source: "web" as const, now };
    expect(recordView(d, v)).toBe(true);
    expect(recordView(d, v)).toBe(false);
    expect(recordView(d, { ...v, trimester: 2 })).toBe(true);
    expect(recordView(d, { ...v, device: "bbb", source: "app" })).toBe(true);
    expect(d.gradesViews![viewKey(1, "1م1")].daily["2026-12-12"]).toEqual({ web: { views: 1 }, app: { views: 1 } });
  });

  it("caps devices per student", () => {
    const d = empty();
    for (let i = 0; i < MAX_DEVICES_PER_STUDENT + 3; i++) {
      recordView(d, { trimester: 1, className: "1م1", studentId: "s1", device: `d${i}`, source: "web", now });
    }
    expect(Object.keys(d.gradesViews![viewKey(1, "1م1")].seen.s1)).toHaveLength(MAX_DEVICES_PER_STUDENT);
  });

  it("summarizes per class and total without names", () => {
    const d = empty();
    const add = (cls: string, st: string, dev: string, source: "web" | "app" = "web") =>
      recordView(d, { trimester: 1, className: cls, studentId: st, device: dev, source, now });
    add("1م1", "s1", "x");
    add("1م1", "s2", "x"); // نفس الجهاز لأخوين
    add("1م1", "s1", "y", "app");
    add("2م3", "s9", "z");
    const s = summarizeViews(d.gradesViews, 1, { "1م1": 40, "2م3": 30, "1م2": 38 }, 7, now);
    const c1 = s.classes.find((c) => c.className === "1م1")!;
    expect(c1).toMatchObject({ students: 2, devices: 2, totalStudents: 40, pct: 5, web: 2, app: 1 });
    expect(s.classes.find((c) => c.className === "1م2")!.students).toBe(0);
    expect(s.total).toMatchObject({ students: 3, devices: 3, totalStudents: 108 });
    expect(s.days.at(-1)).toEqual({ date: "2026-12-12", views: 4 });
    expect(s.days).toHaveLength(7);
  });

  it("keeps both sides' views when two saves race", () => {
    const base = empty();
    recordView(base, { trimester: 1, className: "1م1", studentId: "s1", device: "a", source: "web", now });
    const mine = structuredClone(base);
    const theirs = structuredClone(base);
    recordView(mine, { trimester: 1, className: "1م1", studentId: "s2", device: "b", source: "web", now });
    recordView(theirs, { trimester: 1, className: "1م1", studentId: "s3", device: "c", source: "web", now });
    const merged = mergeStates(base, mine, theirs);
    const s = summarizeViews(merged.gradesViews, 1, { "1م1": 10 }, 1, now);
    expect(s.total.students).toBe(3);
    expect(s.days[0].views).toBe(3);
  });

  it("hashes devices and validates ids", () => {
    expect(deviceHash("dev_1", "k")).toHaveLength(12);
    expect(deviceHash("dev_1", "k")).not.toBe(deviceHash("dev_1", "other"));
    expect(cleanDeviceId("dev_abc123")).toBe("dev_abc123");
    expect(cleanDeviceId("x")).toBeNull();
    expect(cleanDeviceId("<script>")).toBeNull();
  });
});
