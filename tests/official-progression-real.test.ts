import { describe, expect, it } from "vitest";
import { officialPlan } from "../src/lib/officialProgression";
import { compareClass, statusText, matchEntry, flatten } from "../src/lib/progression";
const E = (date: string, className: string, lessonTitle: string, section = "") => ({ id: date+className+lessonTitle, date, className, lessonTitle, section, periodTime: "08:00 - 09:00", sessionType: "درس ومورد جديد", createdAt: "" }) as any;
const entries = [
  E("2026-11-02","1م1","المورد 2 : استقامية نقط وتقاطع مستقيمين","المقطع 2"),
  E("2026-11-09","1م1","المورد 6 : المضلعات - تسمية أشكال مستوية و وصفها","المقطع 2"),
  E("2026-11-10","1م1","المورد 7 : المثلثات الخاصة","المقطع 2"),
  E("2026-11-11","1م1","مورد 8 : الرباعيات الخاصة","المقطع 2"),
  E("2026-11-17","1م1","إنشاء مثيل مستطيل - مربع - معين","المقطع 2"),
  E("2026-11-18","1م1","الدائرة : تسميات وتعاريف","المقطع 2"),
  E("2026-11-23","1م1","مورد 11 : تعيين ومقارنة مساحة سطح مستو","المقطع 2"),
  E("2026-11-25","1م1","مورد 12 : وحدات الطول و وحدات المساحة","المقطع 2"),
  E("2026-12-01","1م1","مورد 13 : محيط ومساحة مستطيل ومربع","المقطع 2"),
  E("2026-12-02","1م1","مورد 14 : محيط ومساحة المثلث القائم","المقطع 2"),
  E("2026-11-02","2م3","المورد 01 : إنشاء مستقيمات متوازية ومتعامدة","المقطع 2"),
  E("2026-11-15","2م3","المورد 4 : إنشاء مثلثات خاصة","المقطع 2"),
  E("2026-11-22","2م3","مورد 5 : إنشاء مستطيل + شرح مورد 6 : الدائرة","المقطع 2"),
  E("2026-11-29","2م3","مراجعة درس الماضي + مورد 8 : إنشاء نظير شكل أولي","المقطع 2"),
  E("2026-11-30","2م3","مورد 10 : التعرف على خواص التناظر المركزي وتوظيفها","المقطع 2"),
];
describe("official progression vs teacher's own titles", () => {
  it("matches by title even when the teacher's resource numbers differ", () => {
    const p = officialPlan(1)!;
    const all = flatten(p);
    const t = (title: string) => matchEntry(p, E("2026-11-25", "1م1", title, "المقطع 2"), all)?.title;
    expect(t("مورد 12 : وحدات الطول و وحدات المساحة")).toMatch(/وحدات الطول/);
    expect(t("مورد 13 : محيط ومساحة مستطيل ومربع")).toMatch(/مستطيل ومربع/);
    expect(t("مورد 14 : محيط ومساحة المثلث القائم")).toMatch(/المثلث القائم/);
  });

  it("a class that skipped scheduled resources is behind, counted in teaching weeks", () => {
    const c = compareClass(officialPlan(1)!, entries, "1م1", "2026-12-15");
    expect(c.status).toBe("behind");
    expect(c.deltaWeeks).toBe(-2);
    expect(statusText(c)).toContain("متأخر");
  });
});
