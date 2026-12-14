import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { writeFileSync } from "node:fs";
import { sheetToPrintable } from "../src/lib/entrySheet";

// ورقة على شكل وثيقة حجز النقاط الإدارية (بيانات وهمية)
export function fakeSheet(wb: ExcelJS.Workbook, name: string, cls: number, n: number) {
  const ws = wb.addWorksheet(name);
  ws.columns = [18, 11, 11, 11, 16, 9, 11, 14].map((width) => ({ width }));
  const line = (r: number, text: string, center = true) => {
    ws.mergeCells(r, 1, r, 8);
    const c = ws.getCell(r, 1);
    c.value = text;
    c.alignment = { horizontal: center ? "center" : "right" };
  };
  line(1, "الجمهورية الجزائرية الديمقراطية الشعبية");
  line(2, "وزارة التربية الوطنية");
  line(3, "مديرية التربية لولاية تجريبية");
  ws.getCell(4, 1).value = "متوسطة تجريبية";
  ws.getCell(4, 6).value = "أولى متوسط " + cls + " مادة : الرياضيات";
  line(5, `وثيقة حجز النقاط الخاصة بـ:الفصل الأول السنة الدراسية : 2026-2027 الفوج التربوي : أولى متوسط ${cls}`, false);
  ws.getRow(6).values = ["رقم التعريف", "اللقب", "الاسم", "تاريخ الميلاد", "معدل تقويم النشاطات /20", "الفرض /20", "الاختبار /20", "التقديرات"];
  for (let i = 0; i < n; i++) {
    ws.getRow(7 + i).values = [`10014390${String(1000000 + i * 37)}`, `لقب${i + 1}`, `اسم${i + 1}`, new Date(Date.UTC(2014, i % 12, 1 + (i % 27))), i % 5 === 0 ? null : 10 + (i % 10) / 2, (i * 7) % 21, i % 7 === 0 ? null : 8.25 + (i % 9), ""];
  }
  return ws;
}

describe("ورقة حجز النقاط للطباعة", () => {
  it("تحافظ على الترويسة والأعمدة والعروض وصفوف التلاميذ", () => {
    const wb = new ExcelJS.Workbook();
    const ws = fakeSheet(wb, "1م1", 1, 42);
    const p = sheetToPrintable(ws, 6, Array.from({ length: 42 }, (_, i) => 7 + i), "1م1");
    expect(p.title.map((l) => l.map((c) => c.text))).toEqual([
      ["الجمهورية الجزائرية الديمقراطية الشعبية"],
      ["وزارة التربية الوطنية"],
      ["مديرية التربية لولاية تجريبية"],
      ["متوسطة تجريبية", "أولى متوسط 1 مادة : الرياضيات"],
      ["وثيقة حجز النقاط الخاصة بـ:الفصل الأول السنة الدراسية : 2026-2027 الفوج التربوي : أولى متوسط 1"],
    ]);
    expect(p.title[0][0].center).toBe(true);
    expect(p.head).toHaveLength(8);
    expect(p.head[4]).toBe("معدل تقويم النشاطات /20");
    expect(p.widths.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 0);
    expect(p.rows).toHaveLength(42);
    expect(p.rows[1]).toEqual(["100143901000037", "لقب2", "اسم2", "2014-02-02", "10.50", "7", "9.25", ""]);
    expect(p.rows[0][4]).toBe(""); // خانة فارغة تبقى فارغة
  });

  it("يكتب بيانات معاينة وهمية لأربعة أفواج", () => {
    const wb = new ExcelJS.Workbook();
    const sheets = [1, 2, 3, 4].map((k) => {
      const n = [42, 38, 45, 40][k - 1];
      const ws = fakeSheet(wb, `1م${k}`, k, n);
      return sheetToPrintable(ws, 6, Array.from({ length: n }, (_, i) => 7 + i), `1م${k}`);
    });
    if (process.env.ES_FAKE_OUT) writeFileSync(process.env.ES_FAKE_OUT, JSON.stringify(sheets));
    expect(sheets).toHaveLength(4);
  });
});
