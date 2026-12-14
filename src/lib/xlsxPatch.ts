// كتابة قيم في خلايا ملف xlsx دون إعادة بنائه: نعدّل XML الخلايا المطلوبة فقط ونترك كل شيء آخر كما هو
// (الحماية، الخلايا غير المقفلة، الأنماط، الطباعة…). إعادة البناء بمكتبة كانت تقفل خانات النقاط وتفسد الملف.
import JSZip from "jszip";

/** value: رقم يُكتب في الخلية (أو بلا قيمة لفك القفل فقط)؛ unlock: تبقى الخلية قابلة للتعديل في الورقة المحمية */
export type CellEdit = { addr: string; value?: number; unlock?: boolean };
export type SheetEdits = { sheetName: string; cells: CellEdit[] };

const colNum = (letters: string) => letters.split("").reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0);
const splitAddr = (addr: string) => {
  const m = /^([A-Z]+)(\d+)$/.exec(addr);
  if (!m) throw new Error(`عنوان خلية غير صالح: ${addr}`);
  return { col: colNum(m[1]), row: Number(m[2]) };
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fmt = (v: number) => String(Math.round(v * 100) / 100);

/** يكتب قيمة رقمية في خلية داخل XML الورقة، مع الإبقاء على نمطها (s) */
export function setCellXml(xml: string, addr: string, value: number | undefined, styleFor?: (s: number) => number): string {
  const cellRe = new RegExp(`<c r="${esc(addr)}"((?:\\s[^>]*?)?)(/>|>([\\s\\S]*?)</c>)`);
  const m = cellRe.exec(xml);
  if (m) {
    const old = Number(/\ss="(\d+)"/.exec(m[1] || "")?.[1] ?? 0);
    const style = styleFor ? styleFor(old) : old;
    let cell: string;
    if (value !== undefined) cell = `<c r="${addr}"${style ? ` s="${style}"` : ""}><v>${fmt(value)}</v></c>`;
    else {
      // تغيير النمط فقط مع الإبقاء على المحتوى
      const attrs = (m[1] || "").replace(/\ss="\d+"/, "");
      cell = `<c r="${addr}"${style ? ` s="${style}"` : ""}${attrs}${m[2]}`;
    }
    return xml.slice(0, m.index) + cell + xml.slice(m.index + m[0].length);
  }
  const { col, row } = splitAddr(addr);
  const st = styleFor ? styleFor(0) : 0;
  const cell = value !== undefined ? `<c r="${addr}"${st ? ` s="${st}"` : ""}><v>${fmt(value)}</v></c>` : `<c r="${addr}"${st ? ` s="${st}"` : ""}/>`;
  const rowRe = new RegExp(`<row r="${row}"([^>]*?)(/>|>([\\s\\S]*?)</row>)`);
  const rm = rowRe.exec(xml);
  if (rm) {
    if (rm[2] === "/>") {
      const full = `<row r="${row}"${rm[1]}>${cell}</row>`;
      return xml.slice(0, rm.index) + full + xml.slice(rm.index + rm[0].length);
    }
    // إدراج الخلية في موضعها حسب العمود
    const inner = rm[3];
    const cells = [...inner.matchAll(/<c r="([A-Z]+)\d+"/g)];
    const after = cells.find((c) => colNum(c[1]) > col);
    const pos = after ? after.index! : inner.length;
    const newInner = inner.slice(0, pos) + cell + inner.slice(pos);
    const full = `<row r="${row}"${rm[1]}>${newInner}</row>`;
    return xml.slice(0, rm.index) + full + xml.slice(rm.index + rm[0].length);
  }
  // الصف غير موجود: نضيفه في مكانه داخل sheetData
  const rows = [...xml.matchAll(/<row r="(\d+)"/g)];
  const next = rows.find((r) => Number(r[1]) > row);
  const newRow = `<row r="${row}">${cell}</row>`;
  if (next) return xml.slice(0, next.index!) + newRow + xml.slice(next.index!);
  if (xml.includes("<sheetData/>")) return xml.replace("<sheetData/>", `<sheetData>${newRow}</sheetData>`);
  return xml.replace("</sheetData>", `${newRow}</sheetData>`);
}

/** مسار ملف XML لكل ورقة باسمها */
async function sheetPaths(zip: JSZip): Promise<Map<string, string>> {
  const wb = (await zip.file("xl/workbook.xml")?.async("string")) || "";
  const rels = (await zip.file("xl/_rels/workbook.xml.rels")?.async("string")) || "";
  const target = new Map<string, string>();
  for (const r of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /\bId="([^"]+)"/.exec(r[0])?.[1];
    const t = /\bTarget="([^"]+)"/.exec(r[0])?.[1];
    if (id && t) target.set(id, t.startsWith("/") ? t.slice(1) : `xl/${t}`);
  }
  const out = new Map<string, string>();
  for (const s of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = /\bname="([^"]*)"/.exec(s[0])?.[1];
    const rid = /\br:id="([^"]+)"/.exec(s[0])?.[1];
    if (name !== undefined && rid && target.has(rid)) out.set(decodeXml(name), target.get(rid)!);
  }
  return out;
}
const decodeXml = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** يضيف لكل نمط نسخة «غير مقفلة» عند الحاجة، ويعيد دالة: رقم النمط ← رقم نسخته غير المقفلة */
export function unlockedStyles(stylesXml: string): { xml: () => string; map: (s: number) => number } {
  let xml = stylesXml;
  const block = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml);
  if (!block) return { xml: () => xml, map: (s) => s };
  const xfs = [...block[1].matchAll(/<xf\b[^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g)].map((m) => m[0]);
  const isUnlocked = (xf: string) => /<protection\b[^>]*\blocked="(0|false)"/.test(xf);
  const added: string[] = [];
  const cache = new Map<number, number>();
  const map = (s: number) => {
    const base = xfs[s] ?? xfs[0];
    if (!base || isUnlocked(base)) return s;
    if (cache.has(s)) return cache.get(s)!;
    let twin: string;
    const withAttr = (x: string) => (/\bapplyProtection="/.test(x) ? x.replace(/\bapplyProtection="[^"]*"/, 'applyProtection="1"') : x.replace(/^<xf\b/, '<xf applyProtection="1"'));
    if (base.endsWith("/>")) twin = withAttr(base).replace(/\s*\/>$/, '><protection locked="0"/></xf>');
    else if (/<protection\b/.test(base)) twin = withAttr(base).replace(/<protection\b[^>]*?\/?>(?:<\/protection>)?/, '<protection locked="0"/>');
    else twin = withAttr(base).replace(/<\/xf>$/, '<protection locked="0"/></xf>');
    const idx = xfs.length + added.length;
    added.push(twin);
    cache.set(s, idx);
    return idx;
  };
  const out = () => {
    if (!added.length) return xml;
    const total = xfs.length + added.length;
    return xml.replace(block[0], block[0].replace(/<\/cellXfs>$/, added.join("") + "</cellXfs>").replace(/(<cellXfs\b[^>]*?\bcount=")\d+(")/, `$1${total}$2`));
  };
  return { xml: out, map };
}

export async function patchXlsx(buf: Buffer | Uint8Array, edits: SheetEdits[]): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buf);
  const paths = await sheetPaths(zip);
  const stylesFile = zip.file("xl/styles.xml");
  const styles = stylesFile ? unlockedStyles(await stylesFile.async("string")) : null;
  for (const e of edits) {
    const path = paths.get(e.sheetName);
    const f = path ? zip.file(path) : null;
    if (!f || !path) throw new Error(`لم أجد الورقة: ${e.sheetName}`);
    let xml = await f.async("string");
    for (const c of e.cells) xml = setCellXml(xml, c.addr, c.value, c.unlock && styles ? styles.map : undefined);
    zip.file(path, xml, { createFolders: false });
  }
  if (styles && stylesFile) zip.file("xl/styles.xml", styles.xml(), { createFolders: false });
  // Excel يعيد الحساب عند الفتح إن وُجدت صيغ
  return Buffer.from(await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}
