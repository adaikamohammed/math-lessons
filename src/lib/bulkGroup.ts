// تجميع ملفات رفع جماعي إلى دروس: كل مجلد فرعي = درس، وعنوانه ورقمه من اسم المجلد.
export type BulkFileInfo = { path: string; name: string };
export type BulkGroup<T extends BulkFileInfo> = { key: string; title: string; number: number | null; files: T[] };

const ACCEPT_RE = /\.(jpe?g|png|webp|gif|heic|pdf)$/i;

export const isAcceptedBulkFile = (name: string) => ACCEPT_RE.test(name);

/** "03 - الأعداد الطبيعية" → { number: 3, title: "الأعداد الطبيعية" } */
export function parseLessonFolderName(raw: string): { number: number | null; title: string } {
  const name = raw.replace(/[_]+/g, " ").trim();
  const m = name.match(/^(\d{1,3})\s*[-–.)_:]*\s*(.*)$/);
  if (m) return { number: Number(m[1]), title: m[2].trim() || name };
  return { number: null, title: name };
}

const naturalSort = (a: string, b: string) => a.localeCompare(b, "ar", { numeric: true, sensitivity: "base" });

/**
 * - مسار من الشكل «مجلد/درس/صورة»: كل «درس» مجموعة.
 * - مسار من الشكل «مجلد/صورة» أو ملفات مفردة: مجموعة واحدة باسم المجلد (أو فارغة).
 */
export function groupBulkFiles<T extends BulkFileInfo>(files: T[]): BulkGroup<T>[] {
  const map = new Map<string, T[]>();
  for (const f of files) {
    if (!isAcceptedBulkFile(f.name)) continue;
    const parts = (f.path || f.name).split("/").filter(Boolean);
    const key = parts.length >= 3 ? parts[1] : parts.length === 2 ? parts[0] : "";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }
  const groups: BulkGroup<T>[] = [];
  for (const [key, list] of map) {
    list.sort((a, b) => naturalSort(a.name, b.name));
    const parsed = parseLessonFolderName(key);
    groups.push({ key, title: parsed.title, number: parsed.number, files: list });
  }
  groups.sort((a, b) => (a.number ?? 1e9) - (b.number ?? 1e9) || naturalSort(a.key, b.key));
  return groups;
}
