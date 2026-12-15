import { describe, expect, it } from "vitest";
import { readinessItems, readinessScore, sanitizeChecks } from "../src/lib/readiness";
import { officialPlan } from "../src/lib/officialProgression";

const e = (date: string, className: string, lessonTitle: string) =>
  ({ id: date + className + lessonTitle, date, periodTime: "08:00 - 09:00", className, lessonTitle, sessionType: "درس ومورد جديد", createdAt: "" }) as any;

describe("readiness", () => {
  it("empty site: everything missing or manual", () => {
    const items = readinessItems({ entries: [], progression: [], monthlyPlans: [], internship: null, checks: {}, today: "2026-12-15" });
    expect(items.find((i) => i.id === "annual")!.status).toBe("missing");
    expect(items.find((i) => i.id === "memos")!.status).toBe("manual");
    expect(readinessScore(items).ready).toBe(0);
  });

  it("computes from diary, progression and manual checks", () => {
    const entries = [e("2026-12-14", "1م1", "مورد 13 : محيط ومساحة مستطيل ومربع"), e("2026-12-14", "2م3", "مورد 10 : التناظر المركزي"), e("2026-12-14", "فراغ", "حصة شاغرة")];
    const items = readinessItems({
      entries,
      progression: [officialPlan(1)!],
      monthlyPlans: [],
      internship: null,
      checks: { memos: { done: true, at: "2026-12-10T10:00:00Z" } },
      today: "2026-12-15",
      isTrainee: false,
    });
    const by = (id: string) => items.find((i) => i.id === id)!;
    expect(by("annual").status).toBe("partial"); // level 2 has no plan yet
    expect(by("daily").status).toBe("ready");
    expect(by("textbook").status).toBe("ready");
    expect(by("textbook").detail).toContain("2 أفواج");
    expect(by("memos").status).toBe("ready");
    expect(items.some((i) => i.group === "التربص")).toBe(false);
  });

  it("sanitizes manual checks", () => {
    expect(sanitizeChecks({ memos: { done: true, at: "x" }, hack: { done: true } }, "now")).toEqual({ memos: { done: true, at: "x" } });
    expect(sanitizeChecks("bad")).toBeNull();
  });
});
