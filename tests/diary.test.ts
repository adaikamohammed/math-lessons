import { describe, expect, it } from "vitest";
import {
  afternoonSlots,
  classColorKey,
  copyWeek,
  entriesForSlot,
  firstFreeSlot,
  fromJusoor,
  lessonSuggestions,
  longArabicDate,
  mergeImported,
  MORNING_SLOTS,
  normalizePeriod,
  sanitizeEntry,
  schoolWeek,
  sortClasses,
  suggestSlotForClass,
  templatePlan,
} from "@/lib/diary";
import { parseDraft } from "@/lib/diaryAi";
import type { WeeklyDiaryEntry } from "@/lib/types";

const E = (p: Partial<WeeklyDiaryEntry>): WeeklyDiaryEntry => ({
  id: p.id || Math.random().toString(36),
  date: "2026-12-13",
  periodTime: "08:00 - 09:00",
  className: "1م1",
  lessonTitle: "درس",
  createdAt: "2026-12-01T00:00:00Z",
  ...p,
});

describe("schoolWeek", () => {
  it("Sunday to Thursday around a Monday", () => {
    const w = schoolWeek("2026-12-14");
    expect(w.sunday).toBe("2026-12-13");
    expect(w.thursday).toBe("2026-12-17");
    expect(w.days.map((d) => d.dayName)).toEqual(["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"]);
    expect(w.days[0].monthName).toBe("ديسمبر");
  });
  it("Friday and Saturday jump to next week", () => {
    expect(schoolWeek("2026-12-18").sunday).toBe("2026-12-20");
    expect(schoolWeek("2026-12-19").sunday).toBe("2026-12-20");
  });
  it("crosses month and year boundaries", () => {
    expect(schoolWeek("2026-12-31").thursday).toBe("2026-12-31");
    expect(schoolWeek("2027-01-01").sunday).toBe("2027-01-03");
  });
  it("formats the long Arabic date as in the header", () => {
    expect(longArabicDate("2026-12-13")).toBe("الأحد 13 ديسمبر 2026");
  });
});

describe("slots", () => {
  it("normalizes period spellings", () => {
    expect(normalizePeriod("8:00-9:00")).toBe("08:00 - 09:00");
    expect(normalizePeriod("10h00 – 11h00")).toBe("10:00 - 11:00");
    expect(normalizePeriod("14:00")).toBe("14:00 - 15:00");
  });
  it("matches an entry only to its own slot", () => {
    const list = [E({ periodTime: "09:00 - 10:00" })];
    expect(entriesForSlot(list, MORNING_SLOTS[1])).toHaveLength(1);
    expect(entriesForSlot(list, MORNING_SLOTS[2])).toHaveLength(0);
  });
  it("afternoon slots follow the teacher's schedule", () => {
    expect(afternoonSlots([E({})])).toEqual([]);
    expect(afternoonSlots([E({ periodTime: "13:30 - 14:30" })])[0].start).toBe("13:30");
    expect(afternoonSlots([E({ periodTime: "13:00 - 14:00" })])[0].start).toBe("13:00");
  });
});

describe("classes", () => {
  it("sorts by level then group", () => {
    expect(sortClasses(["2م3", "1م3", "1م1", "1م2", "1م1"])).toEqual(["1م1", "1م2", "1م3", "2م3"]);
  });
  it("keeps jusoor's colour per class", () => {
    expect(classColorKey("1م1")).toBe(classColorKey("1م1"));
    expect(new Set(["1م1", "1م3", "2م3"].map(classColorKey)).size).toBe(3);
  });
});

describe("jusoor import", () => {
  const raw = {
    evaluations: [{ studentName: "SHOULD_NOT_BE_READ" }],
    diaryEntries: [
      {
        id: "entry_1",
        date: "2026-12-13",
        day: "الأحد",
        periodTime: "9:00-10:00",
        className: "2م3",
        lessonTitle: "حل الوضعية الانطلاقية للمقطع 2",
        section: "المقطع 2 | إنجاز مماثلات أشكال مستوية",
        stages: [{ label: "تمهيد", content: "استذكار" }, { label: "فارغة", content: "" }],
        isPublicForParents: true,
        createdAt: "2026-12-10T10:00:00Z",
      },
      { id: "bad", date: "nope", className: "1م1", lessonTitle: "x" },
      { id: "no-title", date: "2026-12-13", className: "1م1" },
    ],
  };
  it("keeps only valid lessons and only lesson fields", () => {
    const out = fromJusoor(raw, "NOW");
    expect(out).toHaveLength(1);
    const e = out[0];
    expect(e.id).toBe("jusoor_entry_1");
    expect(e.periodTime).toBe("09:00 - 10:00");
    expect(e.daily?.steps).toEqual([{ id: "1", label: "تمهيد", content: "استذكار" }]);
    expect(e.daily?.source).toBe("jusoor");
    expect(JSON.stringify(out)).not.toContain("SHOULD_NOT_BE_READ");
    expect("isPublicForParents" in e).toBe(false);
  });
  it("accepts a bare array", () => {
    expect(fromJusoor(raw.diaryEntries)).toHaveLength(1);
  });
  it("re-import updates, never duplicates, and keeps the teacher's daily text", () => {
    const first = fromJusoor(raw);
    const mine = { ...first[0], daily: { objectives: "نصي", steps: [], assessment: "", source: "manual" as const } };
    const again = mergeImported([mine], fromJusoor(raw));
    expect(again.entries).toHaveLength(1);
    expect(again.updated).toBe(1);
    expect(again.entries[0].daily?.objectives).toBe("نصي");
  });
  it("skips an entry whose cell and class are already filled", () => {
    const existing = [E({ id: "mine", date: "2026-12-13", periodTime: "09:00 - 10:00", className: "2م3" })];
    const r = mergeImported(existing, fromJusoor(raw));
    expect(r).toMatchObject({ added: 0, skipped: 1 });
  });
});

describe("fast entry", () => {
  const lastWeek = [
    E({ id: "a", date: "2026-12-06", periodTime: "08:00 - 09:00", className: "1م1", lessonTitle: "أ", homework: "تمرين", daily: { objectives: "x", steps: [], assessment: "" } }),
    E({ id: "b", date: "2026-12-07", periodTime: "10:00 - 11:00", className: "1م3", lessonTitle: "ب" }),
  ];
  it("copies last week into empty cells only, without homework or daily text", () => {
    const occupied = E({ id: "c", date: "2026-12-14", periodTime: "10:00 - 11:00", className: "1م3" });
    const copies = copyWeek([...lastWeek, occupied], "2026-12-06", "2026-12-13", "NOW");
    expect(copies).toHaveLength(1);
    expect(copies[0]).toMatchObject({ date: "2026-12-13", className: "1م1", lessonTitle: "أ" });
    expect(copies[0].homework).toBeUndefined();
    expect(copies[0].daily).toBeUndefined();
  });
  it("suggests the class's usual free slot this week", () => {
    const s = suggestSlotForClass(lastWeek, "1م3", "2026-12-13");
    expect(s).toEqual({ date: "2026-12-14", periodTime: "10:00 - 11:00" });
    const busy = [...lastWeek, E({ date: "2026-12-14", periodTime: "10:00 - 11:00", className: "1م1" })];
    expect(suggestSlotForClass(busy, "1م3", "2026-12-13")).toBeNull();
  });
  it("finds the first free morning slot of a day", () => {
    const day = [E({ date: "2026-12-16", periodTime: "09:00 - 10:00" })];
    expect(firstFreeSlot(day, "2026-12-16")).toBe("08:00 - 09:00");
    expect(firstFreeSlot(day, "2026-12-16", ["08:00 - 09:00"])).toBe("10:00 - 11:00");
  });
  it("suggests lessons of the class's level, history first", () => {
    const s = lessonSuggestions(
      [
        { id: "l1", title: "الأعداد الطبيعية", level: 1, type: "lessons" },
        { id: "l2", title: "درس سنة ثانية", level: 2 },
        { id: "l3", title: "سلسلة", level: 1, type: "worksheets" },
      ],
      lastWeek,
      "1م2"
    );
    expect(s.map((x) => x.title)).toEqual(["ب", "أ", "الأعداد الطبيعية"]);
  });
});

describe("daily drafting", () => {
  it("template draft adapts to the session type", () => {
    expect(templatePlan({ lessonTitle: "كتابة مورد 13", className: "1م1" }).steps[0].label).toContain("الانطلاق");
    expect(templatePlan({ lessonTitle: "كتابة تصحيح الامتحان", className: "2م3" }).objectives).toContain("تصحيح");
    expect(templatePlan({ lessonTitle: "الفرض الأول", sessionType: "فرض محروس", className: "1م1" }).stages?.[1].teacher).toContain("الفرض الأول");
  });
  it("parses the model's JSON and rejects junk", () => {
    const p = parseDraft(JSON.stringify({ objectives: "هدف", steps: [{ label: "م1", content: "ن" }], assessment: "ت" }));
    expect(p?.steps[0]).toEqual({ id: "1", label: "م1", content: "ن" });
    expect(p?.source).toBe("ai");
    expect(parseDraft("not json")).toBeNull();
    expect(parseDraft(JSON.stringify({ objectives: "x", steps: [], assessment: "y" }))).toBeNull();
  });
  it("sanitizes what the browser sends", () => {
    expect(sanitizeEntry({ date: "2026-12-13", className: "1م1" })).toBeNull();
    const e = sanitizeEntry({ id: "x", date: "2026-12-13", className: "1م1", lessonTitle: " t ", periodTime: "8:00-9:00", evil: 1, daily: { objectives: "o", steps: [{ label: "a", content: "b" }], source: "hack" } });
    expect(e).toMatchObject({ id: "x", lessonTitle: "t", periodTime: "08:00 - 09:00" });
    expect(e?.daily?.source).toBe("manual");
    expect("evil" in (e as object)).toBe(false);
  });
});
