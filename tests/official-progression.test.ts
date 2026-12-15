import { describe, expect, it } from "vitest";
import { OFFICIAL, isMilestone, officialPlan } from "@/lib/officialProgression";
import {
  compareClass,
  flatten,
  matchEntry,
  monthView,
  sanitizeProgression,
  sectionNumberOf,
  slotLabel,
  slotSunday,
  slotWeek,
  statusText,
  teachingResources,
} from "@/lib/progression";
import type { WeeklyDiaryEntry } from "@/lib/types";

const E = (p: Partial<WeeklyDiaryEntry>): WeeklyDiaryEntry => ({
  id: Math.random().toString(36),
  date: "2026-11-02",
  periodTime: "08:00 - 09:00",
  className: "1م1",
  lessonTitle: "درس",
  createdAt: "2026-01-01",
  ...p,
});

const P1 = officialPlan(1, "2026-12-14T00:00:00Z")!;
const P2 = officialPlan(2, "2026-12-14T00:00:00Z")!;

describe("official progression seed", () => {
  it("has 7 sections per level, numbered resources and milestones apart", () => {
    expect(P1.sections).toHaveLength(7);
    expect(P2.sections).toHaveLength(7);
    expect(officialPlan(3)).toBeNull();
    const s2 = P1.sections[1];
    expect(s2.title).toContain("إنجاز مماثلات");
    expect(s2.resources[0]).toMatchObject({ title: "الوضعية الانطلاقية (الأم)", kind: "milestone", slot: "2026-10:4" });
    expect(s2.resources[1]).toMatchObject({ number: 1, slot: "2026-10:4" });
    expect(P1.guided?.["2026-11:2"]).toBe("معالجة الكفاءة الثالثة لتقييم المكتسبات");
    expect(P2.markers?.[0]).toMatchObject({ slot: "2026-09:4", text: "تقويم تشخيصي" });
    expect(Object.keys(OFFICIAL)).toEqual(["1", "2"]);
  });
  it("tells milestones from resources", () => {
    for (const t of ["حل الوضعية الانطلاقية", "وضعية الانطلاق", "وضعية تقويمية", "تقديم الوظيفة الأولى", "إجراء الفرض المحروس", "اختبارات الفصل الأول", "عرض حال تصحيح الاختبار الأول", "إدماج جزئي"])
      expect(isMilestone(t)).toBe(true);
    for (const t of ["اختبار صحة مساواة", "المثلثات الخاصة (تعاريف وإنشاء)", "ضرب كسرين"]) expect(isMilestone(t)).toBe(false);
  });
  it("reads ordinal section names", () => {
    expect(sectionNumberOf("المقطع الثاني: إنجاز مماثلات")).toBe(2);
    expect(sectionNumberOf("المقطع التعلمي الخامس")).toBe(5);
    expect(sectionNumberOf("المقطع 3")).toBe(3);
  });
});

describe("month + week mapping", () => {
  it("maps month weeks 01–04 to Sundays, skipping holidays", () => {
    expect(slotSunday(P1, "2026-10:1")).toBe("2026-10-04");
    expect(slotSunday(P1, "2026-11:1")).toBe("2026-11-01");
    expect(slotSunday(P1, "2026-12:1")).toBe("2026-11-29");
    expect(slotSunday(P1, "2027-01:1")).toBe("2027-01-03");
    expect(slotSunday(P1, "2027-04:1")).toBe("2027-04-04");
    expect(slotLabel("2026-11:1")).toBe("نوفمبر • الأسبوع 01");
  });
  it("lets the teacher move a month's first Sunday", () => {
    const p = { ...P1, monthStarts: { "2026-10": "2026-10-11" } };
    expect(slotSunday(p, "2026-10:1")).toBe("2026-10-11");
    expect(slotSunday(p, "2026-10:2")).toBe("2026-10-18");
    expect(slotWeek(p, "2026-10:1")).toBe(slotWeek(P1, "2026-10:2"));
  });
  it("numbers school weeks and holidays do not count", () => {
    expect(slotWeek(P1, "2026-09:4")).toBe(1); // الأسبوع 04 من سبتمبر = أسبوع الدخول (20 سبتمبر)
    const w = slotWeek(P1, "2027-01:1")!;
    expect(w - slotWeek(P1, "2026-12:3")!).toBe(1); // عطلة الشتاء لا تُحسب
  });
});

describe("comparison against the weekly diary", () => {
  it("is on time in the first week of November with المضلعات and المثلثات الخاصة", () => {
    const entries = [
      E({ date: "2026-11-01", lessonTitle: "المضلعات" }),
      E({ date: "2026-11-02", lessonTitle: "المثلثات الخاصة", section: "المقطع الثاني" }),
    ];
    expect(matchEntry(P1, entries[1])?.title).toBe("المثلثات الخاصة (تعاريف وإنشاء)");
    const p = compareClass(P1, entries, "1م1", "2026-11-03");
    expect(p).toMatchObject({ status: "on_time", delta: 0, matched: 2 });
    expect(p.planned.some((r) => r.title.startsWith("المضلعات"))).toBe(true);
  });
  it("says behind by resources and weeks", () => {
    const p = compareClass(P1, [E({ date: "2026-10-27", lessonTitle: "تعيين وإنشاء منتصف قطعة" })], "1م1", "2026-11-17");
    expect(p.status).toBe("behind");
    expect(p.delta).toBe(-8); // موارد 01 و02 من نوفمبر
    expect(p.deltaWeeks).toBe(-2);
    expect(statusText(p)).toBe("متأخر بـ8 موارد (≈ أسبوعين)");
  });
  it("says ahead", () => {
    const p = compareClass(P1, [E({ date: "2026-11-03", lessonTitle: "محيط ومساحة المثلث القائم" })], "1م1", "2026-11-03");
    expect(p.status).toBe("ahead");
    expect(p.delta).toBeGreaterThan(0);
  });
  it("never matches a diary session to a milestone", () => {
    expect(matchEntry(P1, E({ lessonTitle: "حل الوضعية الانطلاقية" }))).toBeNull();
    expect(teachingResources(flatten(P1)).every((r) => r.kind !== "milestone")).toBe(true);
  });
});

describe("monthly view from the official plan", () => {
  it("shows the slot, guided work and markers of each week", () => {
    const v = monthView(P1, [E({ date: "2026-11-02", lessonTitle: "المضلعات" })], "2026-11", ["1م1"]);
    expect(v[0]).toMatchObject({ sunday: "2026-11-01", slot: "2026-11:1", guided: "إدماج جزئي" });
    expect(v[0].planned.map((r) => r.title)).toContain("الرباعيات الخاصة (تعاريف)");
    expect(v[0].done["1م1"]).toEqual(["المضلعات - تسمية أشكال مستوية ووصفها"]);
    const dec = monthView(P2, [], "2026-12", []);
    expect(dec.find((w) => w.slot === "2026-12:2")?.markers).toEqual(["اختبارات الفصل الأول"]);
    expect(dec.find((w) => w.sunday === "2026-12-20")?.holiday).toBe(true);
  });
});

describe("sanitize keeps the official structure", () => {
  it("round-trips slots, kinds, guided, markers, month starts", () => {
    const back = sanitizeProgression(JSON.parse(JSON.stringify({ ...P1, monthStarts: { "2026-10": "2026-10-11", bad: "x" } })))!;
    expect(back.sections[1].resources[0]).toMatchObject({ kind: "milestone", slot: "2026-10:4" });
    expect(back.guided).toEqual(P1.guided);
    expect(back.markers).toEqual(P1.markers);
    expect(back.monthStarts).toEqual({ "2026-10": "2026-10-11" });
    expect(back.directorate).toBe("الوادي");
    expect(sanitizeProgression({ level: 1, markers: [{ slot: "x", text: "y" }] })?.markers).toBeUndefined();
  });
});
