import { describe, expect, it } from "vitest";
import { fromJusoor, sanitizeEntry } from "@/lib/diary";
import { finalizeMemo, memoHasContent, memoTemplate, phaseOfLabel, stagesOf, toMemo } from "@/lib/memo";
import { parseDraft } from "@/lib/diaryAi";
import {
  autoSchedule,
  compareClass,
  firstTaughtDates,
  isTeachingEntry,
  matchEntry,
  normalizeArabic,
  parseProgressionText,
  prefillFromLessons,
  resourceNumberOf,
  sanitizeProgression,
  sectionNumberOf,
  statusText,
  titleSimilarity,
  weekNumber,
} from "@/lib/progression";
import type { ProgressionPlan, WeeklyDiaryEntry } from "@/lib/types";

const E = (p: Partial<WeeklyDiaryEntry>): WeeklyDiaryEntry => ({
  id: p.id || Math.random().toString(36),
  date: "2026-12-13",
  periodTime: "08:00 - 09:00",
  className: "1م1",
  lessonTitle: "درس",
  createdAt: "2026-01-01",
  ...p,
});

describe("memo migration", () => {
  it("maps jusoor stages (تمهيدي/وسيطي/نهائي) to memo phases", () => {
    const [e] = fromJusoor([
      {
        date: "2026-12-13",
        className: "1م1",
        lessonTitle: "الكسور",
        stages: [
          { label: "تمهيدي", content: "استذكار" },
          { label: "وسيطي", content: "نشاط" },
          { label: "نهائي", content: "تمرين" },
        ],
      },
    ]);
    const m = toMemo(e.daily);
    expect(m.stages.map((s) => s.phase)).toEqual(["intro", "build", "final"]);
    expect(m.stages[1].teacher).toBe("نشاط");
    expect(m.objectives).toBe("");
  });
  it("maps old template step labels and falls back to position", () => {
    expect(phaseOfLabel("وضعية الانطلاق (تمهيد واستذكار)")).toBe("intro");
    expect(phaseOfLabel("بناء التعلمات")).toBe("build");
    expect(phaseOfLabel("إعادة الاستثمار")).toBe("final");
    expect(phaseOfLabel("شيء ما", 0, 3)).toBe("intro");
    expect(phaseOfLabel("شيء ما", 2, 3)).toBe("final");
  });
  it("gives three empty stages to an empty plan and keeps new stages as they are", () => {
    expect(stagesOf(undefined).map((s) => s.phase)).toEqual(["intro", "build", "final"]);
    const plan = memoTemplate({ lessonTitle: "المورد 2: الجمع", className: "1م1" });
    expect(stagesOf(plan)).toBe(plan.stages);
    expect(plan.finalCompetence).toBeTruthy();
    expect(plan.steps.length).toBe(3); // الشكل القديم مشتق
    expect(memoHasContent(plan)).toBe(true);
    expect(memoHasContent(toMemo(undefined))).toBe(false);
  });
  it("derives legacy steps from stages before saving", () => {
    const p = finalizeMemo({ ...toMemo(undefined), stages: [{ id: "a", phase: "build", label: "بناء", duration: "30 د", teacher: "يشرح", student: "ينجز", evaluation: "" }] });
    expect(p.steps).toEqual([{ id: "a", label: "بناء", content: "يشرح\nالتلاميذ: ينجز" }]);
  });
  it("sanitizes memo fields from the browser", () => {
    const e = sanitizeEntry({
      date: "2026-12-13",
      className: "1م1",
      lessonTitle: "t",
      daily: { objectives: "o", materials: " سبورة ", stages: [{ phase: "evil", label: "وسيطي", teacher: "x" }], reflection: "r", hack: 1 },
    });
    expect(e?.daily?.materials).toBe("سبورة");
    expect(e?.daily?.stages?.[0].phase).toBe("build");
    expect(e?.daily?.reflection).toBe("r");
    expect("hack" in (e?.daily as object)).toBe(false);
    expect("situation" in (e?.daily as object)).toBe(false);
  });
  it("parses the new AI memo shape", () => {
    const p = parseDraft(
      JSON.stringify({
        finalCompetence: "ك",
        components: "م",
        objectives: "هدف",
        materials: "و",
        situation: "",
        stages: [{ phase: "intro", label: "تمهيدي", duration: "10 د", teacher: "أ", student: "ت", evaluation: "ق" }],
        assessment: "ت",
      })
    );
    expect(p?.stages?.[0]).toMatchObject({ phase: "intro", teacher: "أ" });
    expect(p?.steps[0].content).toContain("أ");
    expect(p?.source).toBe("ai");
  });
});

const PLAN: ProgressionPlan = {
  id: "level-1",
  level: 1,
  yearStart: "2026-09-20",
  sections: [
    {
      id: "s1",
      title: "المقطع 1: الأعداد الطبيعية والأعداد العشرية",
      resources: [
        { id: "r1", title: "كتابة وقراءة الأعداد", number: 1, weekFrom: 1 },
        { id: "r2", title: "مقارنة الأعداد العشرية وترتيبها", number: 2, weekFrom: 2 },
        { id: "r3", title: "الجمع والطرح", number: 3, weekFrom: 3, lessonId: "L3" },
      ],
    },
    {
      id: "s2",
      title: "المقطع 2: إنجاز مماثلات أشكال مستوية",
      resources: [
        { id: "r4", title: "المستقيمات المتعامدة والمتوازية", number: 1, weekFrom: 5 },
        { id: "r5", title: "الدائرة", number: 2, weekFrom: 6, weekTo: 7 },
      ],
    },
  ],
};

describe("progression matching", () => {
  it("normalizes Arabic and finds numbers", () => {
    expect(normalizeArabic("الإنْشاءات")).toBe("الانشاءات");
    expect(resourceNumberOf("كتابة المورد ٣")).toBe(3);
    expect(resourceNumberOf("مورد رقم 12: الدائرة")).toBe(12);
    expect(resourceNumberOf("الأعداد 2026")).toBeNull();
    expect(sectionNumberOf("المقطع 2 | إنجاز")).toBe(2);
    expect(titleSimilarity("مقارنة الأعداد العشرية", "مقارنة الأعداد العشرية وترتيبها")).toBe(1);
  });
  it("ignores non-teaching sessions", () => {
    expect(isTeachingEntry({ lessonTitle: "فراغ" })).toBe(false);
    expect(isTeachingEntry({ lessonTitle: "x", sessionType: "استقبال الأولياء" })).toBe(false);
    expect(isTeachingEntry({ lessonTitle: "الفرض الأول" })).toBe(false);
    expect(isTeachingEntry({ lessonTitle: "تصحيح الاختبار" })).toBe(false);
    expect(isTeachingEntry({ lessonTitle: "الدائرة", sessionType: "درس ومورد جديد" })).toBe(true);
  });
  it("matches by lessonId, by section + resource number, then by title", () => {
    expect(matchEntry(PLAN, E({ lessonTitle: "أي شيء", lessonId: "L3" }))?.id).toBe("r3");
    expect(matchEntry(PLAN, E({ lessonTitle: "كتابة المورد 2", section: "المقطع 2 | إنجاز مماثلات" }))?.id).toBe("r5");
    expect(matchEntry(PLAN, E({ lessonTitle: "المورد 2", section: "المقطع 1" }))?.id).toBe("r2");
    expect(matchEntry(PLAN, E({ lessonTitle: "الدائرة: تعريف وعناصر" }))?.id).toBe("r5");
    expect(matchEntry(PLAN, E({ lessonTitle: "الفرض المحروس 1", section: "المقطع 1" }))).toBeNull();
    expect(matchEntry(PLAN, E({ lessonTitle: "موضوع لا علاقة له" }))).toBeNull();
  });
  it("counts school weeks and skips holidays", () => {
    expect(weekNumber("2026-09-20", "2026-09-22")).toBe(1);
    expect(weekNumber("2026-09-20", "2026-10-04")).toBe(3);
    expect(weekNumber("2026-09-20", "2026-10-03")).toBe(3); // السبت يتبع الأسبوع القادم
    expect(weekNumber("2026-09-20", "2026-10-04", [{ from: "2026-09-27", to: "2026-10-01" }])).toBe(2);
    expect(weekNumber("2026-09-20", "2026-09-01")).toBe(0);
  });
  it("compares a class with the plan: on time, behind, ahead", () => {
    // الأسبوع 3 (4 أكتوبر 2026): المبرمج r3
    const today = "2026-10-05";
    const onTime = [E({ date: "2026-10-04", lessonTitle: "الجمع والطرح" })];
    expect(compareClass(PLAN, onTime, "1م1", today)).toMatchObject({ week: 3, status: "on_time", delta: 0 });
    const behind = [E({ date: "2026-09-28", lessonTitle: "المورد 1", section: "المقطع 1" }), E({ date: "2026-10-04", lessonTitle: "فراغ" })];
    const b = compareClass(PLAN, behind, "1م1", today);
    expect(b).toMatchObject({ status: "behind", delta: -2, matched: 1 });
    expect(statusText(b)).toBe("متأخر بـموردين");
    const ahead = [E({ date: "2026-10-05", lessonTitle: "المستقيمات المتعامدة والمتوازية" })];
    expect(compareClass(PLAN, ahead, "1م1", today)).toMatchObject({ status: "ahead", delta: 1 });
    // فوج آخر وحصة في المستقبل لا تُحسب
    expect(compareClass(PLAN, [E({ className: "1م2", date: "2026-10-04", lessonTitle: "الدائرة" })], "1م1", today).status).toBe("behind");
    expect(compareClass(PLAN, [E({ date: "2026-10-20", lessonTitle: "الدائرة" })], "1م1", today).reached).toBeNull();
    expect(compareClass(PLAN, onTime, "1م1", today).planned.map((r) => r.id)).toEqual(["r3"]);
  });
  it("is unknown when the plan has no weeks", () => {
    const noWeeks = { ...PLAN, sections: [{ ...PLAN.sections[0], resources: PLAN.sections[0].resources.map(({ weekFrom: _w, ...r }) => r) }] };
    const p = compareClass(noWeeks, [E({ date: "2026-10-04", lessonTitle: "الجمع والطرح" })], "1م1", "2026-10-05");
    expect(p.status).toBe("unknown");
    expect(statusText(p)).toBe("لا أسابيع مبرمجة");
  });
  it("records the first date each resource was taught", () => {
    const d = firstTaughtDates(PLAN, [E({ date: "2026-10-06", lessonTitle: "الدائرة" }), E({ date: "2026-10-05", lessonTitle: "تابع الدائرة" })], "1م1");
    expect(d.get("r5")).toBe("2026-10-05");
  });
});

describe("progression entry helpers", () => {
  it("parses a pasted list with sections, numbers and weeks", () => {
    const secs = parseProgressionText("المقطع 1: الأعداد\n1. كتابة الأعداد | 1\nمورد 2: المقارنة | 2-3\n\nالمقطع 2: الهندسة\nالدائرة\t6\t7");
    expect(secs.map((s) => s.title)).toEqual(["المقطع 1: الأعداد", "المقطع 2: الهندسة"]);
    expect(secs[0].resources).toMatchObject([
      { title: "كتابة الأعداد", number: 1, weekFrom: 1 },
      { title: "المقارنة", number: 2, weekFrom: 2, weekTo: 3 },
    ]);
    expect(secs[1].resources[0]).toMatchObject({ title: "الدائرة", weekFrom: 6, weekTo: 7 });
    expect(parseProgressionText("مورد بلا مقطع")[0].title).toBe("المقطع 1");
  });
  it("prefills from platform lessons of the level, ordered", () => {
    const secs = prefillFromLessons(
      [
        { id: "b", title: "الثاني", section: "المقطع 2: ب", level: 1, number: 1, type: "lessons" },
        { id: "a2", title: "مورد 2", section: "المقطع 1: أ", level: 1, number: 2 },
        { id: "a1", title: "مورد 1", section: "المقطع 1: أ", level: 1, number: 1, field: "أنشطة عددية" },
        { id: "x", title: "سلسلة", section: "المقطع 1: أ", level: 1, number: 1, type: "worksheets" },
        { id: "y", title: "ثانية متوسط", section: "المقطع 1", level: 2, number: 1 },
      ],
      1
    );
    expect(secs.map((s) => s.title)).toEqual(["المقطع 1: أ", "المقطع 2: ب"]);
    expect(secs[0].resources.map((r) => r.lessonId)).toEqual(["a1", "a2"]);
    expect(secs[0].field).toBe("أنشطة عددية");
  });
  it("auto-schedules weeks with an integration week after each section", () => {
    const out = autoSchedule(PLAN.sections, 1, 1, true);
    expect(out[0].resources.map((r) => r.weekFrom)).toEqual([1, 2, 3]);
    expect(out[1].resources.map((r) => r.weekFrom)).toEqual([5, 6]);
    expect(autoSchedule(PLAN.sections, 1, 2, false)[1].resources.map((r) => r.weekFrom)).toEqual([3, 3]);
  });
  it("sanitizes a progression from the browser", () => {
    expect(sanitizeProgression({ level: 9 })).toBeNull();
    const p = sanitizeProgression({
      level: 1,
      yearStart: "bad",
      sections: [{ title: " م ", resources: [{ title: "r", weekFrom: 5, weekTo: 2, number: 3, evil: true }, { title: "" }] }],
      breaks: [{ from: "2026-12-20", to: "2026-12-31" }, { from: "x", to: "y" }],
    }, "2026-12-14T10:00:00Z");
    expect(p?.id).toBe("level-1");
    expect(p?.yearStart).toBe("2026-09-20");
    expect(p?.sections[0].resources).toHaveLength(1);
    expect(p?.sections[0].resources[0]).toMatchObject({ title: "r", weekFrom: 5, number: 3 });
    expect(p?.sections[0].resources[0].weekTo).toBeUndefined();
    expect(p?.breaks).toHaveLength(1);
  });
});
