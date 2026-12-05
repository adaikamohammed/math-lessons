import { describe, expect, it } from "vitest";
import { matchStudents, officialValues, parseSheetTitle, similarity } from "../src/lib/excelFill";

describe("تعبئة وثيقة Excel", () => {
  it("استخراج الفوج والفصل", () => {
    expect(parseSheetTitle("وثيقة حجز النقاط  الخاصة بـ:الفصل الأول السنة الدراسية : 2026-2027  الفوج التربوي : أولى  متوسط    1 مادة : الرياضيات")).toEqual({ className: "1م1", trimester: 1 });
    expect(parseSheetTitle("الفصل الثاني الفوج التربوي : ثانية متوسط 3 مادة").className).toBe("2م3");
  });
  it("التشابه يتسامح مع الهمزات والتاء المربوطة والمسافات", () => {
    expect(similarity("عدايكة أبو القاسم", "عدائكه أبو قاسم")).toBeGreaterThan(0.8);
    expect(similarity("بن مبارك جاد", "فرحات ميلاد")).toBeLessThan(0.5);
  });
  it("المطابقة: بالاسم، وبالتاريخ عند اختلاف الإملاء، وبلا تكرار", () => {
    const recs = [
      { studentName: "بوطيب عبد الرحمان", birthDate: "2014-10-26" },
      { studentName: "فرحات رنيم", birthDate: "2015-01-31" },
      { studentName: "غير موجود تماما", birthDate: "2000-01-01" },
    ];
    const m = matchStudents([
      { name: "بوطيب عبدالرحمان", birthDate: "2014-10-26" },
      { name: "فرحات ريم", birthDate: "2015-01-31" },
      { name: "لبزه معتز بالله", birthDate: "2013-01-16" },
    ], recs);
    expect(m).toEqual([0, 1, null]);
  });
  it("القيم الرسمية: المعتمد أولاً، وغ/معلّق فارغ", () => {
    expect(officialValues({ studentName: "أ", continuousScore: 10, continuousAdjusted: 14.5, test1Score: 15, examScore: "غ" })).toEqual({ continuous: 14.5, test: 15, exam: null });
    expect(officialValues({ studentName: "ب", test1Score: "—" })).toEqual({ continuous: null, test: null, exam: null });
  });
});
