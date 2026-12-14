import { describe, expect, it } from "vitest";
import { setCellXml } from "../src/lib/xlsxPatch";

const sheet = (rows: string) => `<worksheet><sheetData>${rows}</sheetData><sheetProtection password="D130" sheet="1"/></worksheet>`;

describe("كتابة خلايا xlsx دون إعادة بناء الملف", () => {
  it("تستبدل قيمة خلية موجودة وتبقي نمطها (غير المقفل)", () => {
    const x = sheet('<row r="9"><c r="A9" t="s"><v>3</v></c><c r="E9" s="4"/><c r="F9" s="4" t="s"><v>7</v></c></row>');
    const y = setCellXml(setCellXml(x, "E9", 12.5), "F9", 0);
    expect(y).toContain('<c r="E9" s="4"><v>12.5</v></c>');
    expect(y).toContain('<c r="F9" s="4"><v>0</v></c>');
    expect(y).toContain('<c r="A9" t="s"><v>3</v></c>');
    expect(y).toContain('<sheetProtection password="D130" sheet="1"/>');
  });
  it("لا تخلط بين E9 و E90", () => {
    const x = sheet('<row r="9"><c r="E9" s="4"/></row><row r="90"><c r="E90" s="4"><v>5</v></c></row>');
    expect(setCellXml(x, "E9", 1)).toContain('<c r="E90" s="4"><v>5</v></c>');
  });
  it("تضيف خلية ناقصة في ترتيب الأعمدة، وصفاً ناقصاً في ترتيب الصفوف", () => {
    const x = sheet('<row r="9"><c r="A9"><v>1</v></c><c r="H9"><v>2</v></c></row><row r="12"><c r="A12"/></row>');
    const y = setCellXml(x, "F9", 3);
    expect(y.indexOf('r="F9"')).toBeGreaterThan(y.indexOf('r="A9"'));
    expect(y.indexOf('r="F9"')).toBeLessThan(y.indexOf('r="H9"'));
    const z = setCellXml(x, "E10", 4);
    expect(z.indexOf('<row r="10">')).toBeGreaterThan(z.indexOf('<row r="9"'));
    expect(z.indexOf('<row r="10">')).toBeLessThan(z.indexOf('<row r="12"'));
  });
  it("تقرّب إلى رقمين", () => {
    expect(setCellXml(sheet('<row r="9"><c r="E9"/></row>'), "E9", 13.3333)).toContain("<v>13.33</v>");
  });
});

import { unlockedStyles } from "../src/lib/xlsxPatch";
describe("فك قفل خانات النقاط", () => {
  const styles = `<styleSheet><cellXfs count="3"><xf xfId="0" fontId="0"/><xf xfId="0" fontId="2" borderId="1" applyBorder="1"/><xf xfId="0" fontId="2" applyProtection="true"><protection locked="false"/></xf></cellXfs></styleSheet>`;
  it("ينشئ نسخة غير مقفلة من النمط المقفل ويعيد استعمالها", () => {
    const u = unlockedStyles(styles);
    expect(u.map(1)).toBe(3);
    expect(u.map(1)).toBe(3);
    expect(u.map(2)).toBe(2); // غير مقفل أصلاً
    const x = u.xml();
    expect(x).toContain('count="4"');
    expect(x).toContain('<xf applyProtection="1" xfId="0" fontId="2" borderId="1" applyBorder="1"><protection locked="0"/></xf></cellXfs>');
  });
  it("يغيّر نمط الخلية مع الإبقاء على القيمة أو كتابتها", () => {
    const u = unlockedStyles(styles);
    const sh = `<sheetData><row r="9"><c r="E9" s="1"/><c r="H9" s="1" t="s"><v>4</v></c></row></sheetData>`;
    let y = setCellXml(sh, "E9", 12, u.map);
    y = setCellXml(y, "H9", undefined, u.map);
    expect(y).toContain('<c r="E9" s="3"><v>12</v></c>');
    expect(y).toContain('<c r="H9" s="3" t="s"><v>4</v></c>');
  });
});
