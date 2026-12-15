import { describe, expect, it } from "vitest";
import { classifyEntry, textbookRows, textbookSections, sanitizeKinds } from "../src/lib/textbook";

const e = (lessonTitle: string, sessionType = "درس ومورد جديد", className = "1م1", date = "2026-11-10", extra = {}) =>
  ({ id: lessonTitle + date, date, periodTime: "08:00 - 09:00", className, lessonTitle, sessionType, createdAt: "", ...extra }) as any;

describe("classifyEntry", () => {
  const k = (t: string, type?: string, cls?: string) => classifyEntry(e(t, type, cls));
  it("lessons", () => {
    expect(k("المورد 7 : المثلثات الخاصة")).toEqual(["lesson"]);
    expect(k("الدائرة : تسميات وتعاريف")).toEqual(["lesson"]);
  });
  it("lesson + quiz", () => {
    expect(k("مورد 14 : محيط ومساحة المثلث القائم + استجواب 2")).toEqual(["lesson", "quiz"]);
  });
  it("practice", () => {
    expect(k("حل السلسلة 2 الأنشطة الهندسية", "أعمال موجهة / وضعيات")).toEqual(["practice"]);
    expect(k("إدماج كلي : حل اختبار سنة ماضية في أعمال موجهة")).toEqual(["practice"]);
    expect(k("مراجعة للفرض يوم 9 نوفمبر", "تفويج")).toEqual(["practice"]);
    expect(k("حل فروض", "حل تمارين وتطبيقات", "1م3")).toEqual(["practice"]);
  });
  it("tests and corrections", () => {
    expect(k("إجراء الفرض المحروس", "فرض محروس")).toEqual(["test"]);
    expect(k("كتابة تصحيح الامتحان")).toEqual(["test"]);
    expect(k("توزيع أوراق الامتحان ومراجعتها")).toEqual(["practice", "test"]);
  });
  it("homework", () => {
    expect(k("تقديم الوظيفة الأولى")).toEqual(["homework"]);
  });
  it("non-class sessions are left out", () => {
    expect(k("حصة شاغرة", "حصة شاغرة / فراغ", "فراغ")).toEqual([]);
    expect(k("استقبال الأولياء", "استقبال الأولياء", "أولياء التلاميذ")).toEqual([]);
    expect(k("فرض الاجتماعيات", "حصة شاغرة / فراغ", "1م1")).toEqual([]);
  });
  it("manual override wins", () => {
    expect(classifyEntry(e("أي شيء", undefined, undefined, undefined, { textbookKinds: ["homework"] }))).toEqual(["homework"]);
    expect(sanitizeKinds(["quiz", "x", "lesson"])).toEqual(["lesson", "quiz"]);
    expect(sanitizeKinds("x")).toBeUndefined();
  });
});

describe("rows and sections", () => {
  it("filters by class and dates, sorts, and splits into sections", () => {
    const list = [
      e("مورد 13 : محيط ومساحة مستطيل ومربع", undefined, "1م1", "2026-12-01"),
      e("المورد 7 : المثلثات الخاصة + استجواب 1", undefined, "1م1", "2026-11-10"),
      e("المورد 7 : المثلثات الخاصة", undefined, "1م2", "2026-11-10"),
      e("حصة شاغرة", "حصة شاغرة / فراغ", "1م1", "2026-11-11"),
    ];
    const rows = textbookRows(list, "1م1", "2026-11-01", "2026-12-31");
    expect(rows.map((r) => r.date)).toEqual(["2026-11-10", "2026-12-01"]);
    const secs = textbookSections(rows);
    expect(secs.find((s) => s.kind === "lesson")!.rows).toHaveLength(2);
    expect(secs.find((s) => s.kind === "quiz")!.rows).toHaveLength(1);
  });
});
