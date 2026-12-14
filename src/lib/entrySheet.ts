// نسخة قابلة للطباعة من «وثيقة حجز النقاط» الإدارية: نفس الأسطر والأعمدة والعرض كما في ملف Excel
import type ExcelJS from "exceljs";

export type TitleCell = { col: number; text: string; center: boolean };
export type PrintableSheet = {
  sheet: string;
  className: string;
  title: TitleCell[][]; // أسطر الترويسة (فوق جدول التلاميذ)
  head: string[]; // عناوين الأعمدة
  widths: number[]; // نسبة عرض كل عمود (المجموع 100)
  rows: string[][]; // صفوف التلاميذ كما ستظهر
};

export const cellText = (v: ExcelJS.CellValue): string => {
  if (v == null) return "";
  if (typeof v === "object") {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if ("richText" in v) return v.richText.map((r) => r.text).join("");
    if ("result" in v) return cellText((v as { result?: ExcelJS.CellValue }).result ?? "");
    if ("text" in v) return String(v.text ?? "");
  }
  if (typeof v === "number") {
    if (Math.abs(v) >= 1e6) return v.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 0 });
    return Number.isInteger(v) ? String(v) : (Math.round(v * 100) / 100).toFixed(2);
  }
  return String(v).trim();
};

/** يحوّل ورقة (بعد تعبئتها) إلى بيانات طباعة: الترويسة، العناوين، العروض، وصفوف التلاميذ */
export function sheetToPrintable(
  ws: ExcelJS.Worksheet,
  headerRow: number,
  studentRows: number[],
  className: string
): PrintableSheet {
  const hdr = ws.getRow(headerRow);
  let maxCol = 0;
  for (let c = 1; c <= Math.max(hdr.cellCount, 12); c++) if (cellText(hdr.getCell(c).value)) maxCol = c;
  // عمود التقديرات أو آخر عمود قد يكون فارغ العنوان في بعض الملفات: نأخذ الأعرض بين العناوين والصفوف
  for (const r of studentRows) {
    const row = ws.getRow(r);
    for (let c = maxCol + 1; c <= row.cellCount; c++) if (cellText(row.getCell(c).value)) maxCol = c;
  }

  const head = Array.from({ length: maxCol }, (_, i) => cellText(hdr.getCell(i + 1).value));
  const raw = head.map((_, i) => ws.getColumn(i + 1).width || 10);
  const total = raw.reduce((a, b) => a + b, 0);
  const widths = raw.map((w) => Math.round((w / total) * 1000) / 10);

  const title: TitleCell[][] = [];
  for (let r = 1; r < headerRow; r++) {
    const row = ws.getRow(r);
    const cells: TitleCell[] = [];
    const seen = new Set<string>();
    for (let c = 1; c <= Math.max(maxCol, row.cellCount); c++) {
      const cell = row.getCell(c);
      // الخلايا المدمجة تتكرر قيمتها في كل خلية من الدمج: نأخذها مرة واحدة
      if (cell.isMerged && cell.master && cell.master.address !== cell.address) continue;
      const text = cellText(cell.value);
      if (!text || seen.has(text)) continue;
      seen.add(text);
      const h = cell.alignment?.horizontal;
      cells.push({ col: c, text, center: h === "center" || h === "centerContinuous" });
    }
    if (cells.length) title.push(cells);
  }

  const rows = studentRows.map((r) => {
    const row = ws.getRow(r);
    return Array.from({ length: maxCol }, (_, i) => cellText(row.getCell(i + 1).value));
  });

  return { sheet: ws.name, className, title, head, widths, rows };
}
