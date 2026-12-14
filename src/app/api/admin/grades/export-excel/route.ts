import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { getLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { matchStudents, officialValues, parseSheetTitle, type FillRecord } from "@/lib/excelFill";
import { cellText, sheetToPrintable, type PrintableSheet } from "@/lib/entrySheet";
import { patchXlsx, type SheetEdits } from "@/lib/xlsxPatch";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

// exceljs يقرأ <strike val="0"/> و<i val="0"/> و<b val="0"/> كأنها مفعّلة فتظهر خطوطاً وميلاً في الخلايا؛
// نحوّل هذه الوسوم إلى الصيغة المختصرة (مفعّل) أو نحذفها (معطّل) قبل التحميل.
async function normalizeFontFlags(buf: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buf);
  const styles = zip.file("xl/styles.xml");
  if (!styles) return buf;
  let xml = await styles.async("string");
  xml = xml.replace(/<(b|i|strike|u)\s+val="(0|false|none)"\s*\/>/g, "");
  xml = xml.replace(/<(b|i|strike)\s+val="(1|true)"\s*\/>/g, "<$1/>");
  zip.file("xl/styles.xml", xml);
  return Buffer.from(await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

type SheetReport = { sheet: string; className: string; filled: number; total: number; missing: string[]; empty: string[] };

// يستقبل وثيقة حجز النقاط الإدارية (xlsx) ويعيدها معبّأة بالتقويم المعتمد والفرض والاختبار من الموقع
export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "ارفع ملف Excel (xlsx) صالحاً بحجم أقل من 5 ميغابايت" }, { status: 400 });
    }
    const forcedTri = Number(form.get("trimester"));
    // format=json: نفس التعبئة، لكن نعيد الأوراق كبيانات لطباعتها PDF بدل ملف Excel
    const asJson = form.get("format") === "json";
    const printable: PrintableSheet[] = [];

    const original = Buffer.from(await file.arrayBuffer());
    // exceljs للقراءة فقط؛ الكتابة تتم بتعديل خلايا النقاط مباشرة في الملف الأصلي (patchXlsx)
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await normalizeFontFlags(original)) as unknown as ExcelJS.Buffer);
    const edits: SheetEdits[] = [];

    const data = await getLessonsData();
    const roster = new Map((data.studentRoster || []).map((s) => [s.id, s]));
    const all = (data.gradebookRecords || []) as unknown as (FillRecord & { trimester?: number; className?: string })[];

    const reports: SheetReport[] = [];
    for (const ws of wb.worksheets) {
      // الفوج والفصل من السطر الخامس (أو أي سطر من الأعلى يحوي «الفوج التربوي»)
      let title = "";
      for (let r = 1; r <= 8 && !title; r++) { const t = cellText(ws.getRow(r).getCell(1).value); if (t.includes("الفوج")) title = t; }
      const { className, trimester: triFromSheet } = parseSheetTitle(title);
      if (!className) continue;
      const trimester = forcedTri === 1 || forcedTri === 2 || forcedTri === 3 ? forcedTri : triFromSheet || 1;

      // أعمدة الوثيقة من سطر العناوين العربية
      let headerRow = 0, colCont = 5, colTest = 6, colExam = 7, colNote = 0;
      for (let r = 1; r <= 12; r++) {
        const texts = ws.getRow(r).values as ExcelJS.CellValue[];
        const idx = (re: RegExp) => texts.findIndex((v) => re.test(cellText(v)));
        const t = idx(/الفرض/), e = idx(/[اإ]ل?[اإ]?ختبار|الإختبار/), c = idx(/تقويم/);
        if (t > 0 && e > 0) { headerRow = r; colTest = t; colExam = e; if (c > 0) colCont = c; const n = idx(/تقدير/); if (n > 0) colNote = n; break; }
      }
      if (!headerRow) continue;

      const students: { rowNo: number; name: string; birthDate: string }[] = [];
      for (let r = headerRow + 1; r <= ws.rowCount; r++) {
        const row = ws.getRow(r);
        if (!/^\d{8,}/.test(cellText(row.getCell(1).value).trim())) continue;
        const name = `${cellText(row.getCell(2).value)} ${cellText(row.getCell(3).value)}`.trim();
        students.push({ rowNo: r, name, birthDate: cellText(row.getCell(4).value).trim() });
      }

      const records: FillRecord[] = all
        .filter((g) => g.className === className && Number(g.trimester) === trimester)
        .map((g) => ({ ...g, birthDate: roster.get(g.studentId || "")?.birthDate }));
      const match = matchStudents(students.map((s) => ({ name: s.name, birthDate: s.birthDate })), records);

      const rep: SheetReport = { sheet: ws.name, className, filled: 0, total: students.length, missing: [], empty: [] };
      const sheetEdits: SheetEdits = { sheetName: ws.name, cells: [] };
      const addr = (col: number, row: number) => `${ws.getColumn(col).letter}${row}`;
      students.forEach((s, i) => {
        const j = match[i];
        // غير موجود في الموقع، أو بلا نقاط، أو غائب/معلّق: نكتب 0 في الخانة (طلب الأستاذ)
        const v = j === null ? { continuous: null, test: null, exam: null } : officialValues(records[j]);
        if (j === null) rep.missing.push(s.name);
        else if (v.continuous === null && v.test === null && v.exam === null) rep.empty.push(s.name);
        else rep.filled++;
        const vals: [number, number][] = [
          [colCont, v.continuous ?? 0],
          [colTest, v.test ?? 0],
          [colExam, v.exam ?? 0],
        ];
        const row = ws.getRow(s.rowNo);
        for (const [col, val] of vals) {
          row.getCell(col).value = val;
          // خانات النقاط تبقى قابلة للتعديل كما صمّمتها الإدارة، حتى لو وصل الملف مقفلاً
          sheetEdits.cells.push({ addr: addr(col, s.rowNo), value: val, unlock: true });
        }
        if (colNote) sheetEdits.cells.push({ addr: addr(colNote, s.rowNo), unlock: true });
      });
      edits.push(sheetEdits);
      reports.push(rep);
      if (asJson) printable.push(sheetToPrintable(ws, headerRow, students.map((s) => s.rowNo), className));
    }

    if (reports.length === 0) {
      return NextResponse.json({ error: "لم أجد في الملف أوراق وثيقة حجز النقاط (سطر «الفوج التربوي» وعمودَي الفرض والاختبار)" }, { status: 422 });
    }
    if (asJson) {
      return NextResponse.json({ sheets: printable, reports }, { headers: { "Cache-Control": "no-store" } });
    }
    const out = await patchXlsx(original, edits);
    return new NextResponse(new Uint8Array(out), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=\"filled.xlsx\"",
        "X-Fill-Report": encodeURIComponent(JSON.stringify(reports)),
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("export-excel error:", e);
    return NextResponse.json({ error: "تعذر قراءة الملف أو تعبئته" }, { status: 500 });
  }
}
