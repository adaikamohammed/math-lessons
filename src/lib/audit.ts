// سجل التعديلات: يلخّص ما غيّره كل حفظ (إضافة / تعديل / حذف) ليراه الأستاذ ويتتبّع أي خطأ.

export type AuditAction = "added" | "changed" | "removed";
export type AuditDetail = { kind: string; action: AuditAction; label: string };
export type AuditEntry = { at: string; details: AuditDetail[]; more: number; note?: string };

// اسم عربي لكل مجموعة، ودالة تُسمّي عنصرها
const COLLECTIONS: Record<string, { label: string; name: (x: Record<string, unknown>) => string }> = {
  lessons: { label: "درس", name: (x) => str(x.title) },
  studentRoster: { label: "تلميذ", name: (x) => str(x.studentName) },
  evaluations: { label: "تقييم", name: (x) => str(x.studentName) },
  gradebookRecords: { label: "نقاط", name: (x) => str(x.studentName) },
  summons: { label: "استدعاء ولي", name: (x) => str(x.studentName) },
  honors: { label: "لوحة الشرف", name: (x) => str(x.studentName) },
  penalties: { label: "خصم", name: (x) => str(x.studentName) },
  announcements: { label: "إعلان", name: (x) => str(x.title) },
  anonymousMessages: { label: "رسالة", name: (x) => str(x.subject || x.category) },
  rewardSubmissions: { label: "طلب جائزة", name: (x) => str(x.studentName) },
  examReviews: { label: "قائمة مراجعة", name: (x) => str(x.title) },
  inspectionSessions: { label: "زيارة تفتيش", name: (x) => str(x.title || x.date) },
};

// حقول تتغير مع كل زيارة (عدّادات) ولا تهمّ الأستاذ في السجل
const NOISE_FIELDS = new Set(["views", "viewedDevices", "uniqueDevicesCount"]);

const MAX_DETAILS = 12;
const str = (v: unknown): string => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : "بدون عنوان");

function strip(item: Record<string, unknown>): string {
  const copy: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(item)) if (!NOISE_FIELDS.has(k)) copy[k] = v;
  return JSON.stringify(copy);
}

type WithId = Record<string, unknown> & { id: string };
const asItems = (v: unknown): WithId[] =>
  Array.isArray(v) ? (v.filter((x) => x && typeof x === "object" && typeof (x as WithId).id === "string") as WithId[]) : [];

/** يقارن الحالة قبل الحفظ وبعده ويعيد قائمة التغييرات (فارغة إن لم يتغير سوى العدّادات) */
export function diffStates(before: object, after: object): { details: AuditDetail[]; more: number } {
  const b = before as Record<string, unknown>;
  const a = after as Record<string, unknown>;
  const all: AuditDetail[] = [];

  for (const [key, meta] of Object.entries(COLLECTIONS)) {
    const prev = new Map(asItems(b[key]).map((x) => [x.id, x]));
    const next = new Map(asItems(a[key]).map((x) => [x.id, x]));
    for (const [id, item] of next) {
      const old = prev.get(id);
      if (!old) all.push({ kind: meta.label, action: "added", label: meta.name(item) });
      else if (strip(old) !== strip(item)) all.push({ kind: meta.label, action: "changed", label: meta.name(item) });
    }
    for (const [id, item] of prev) {
      if (!next.has(id)) all.push({ kind: meta.label, action: "removed", label: meta.name(item) });
    }
  }
  return { details: all.slice(0, MAX_DETAILS), more: Math.max(0, all.length - MAX_DETAILS) };
}

export const AUDIT_FILE = "audit/log.json";
export const AUDIT_MAX_ENTRIES = 300;

/** يضيف مدخلة جديدة في أول القائمة ويقصّها إلى الحد الأقصى */
export function appendEntry(log: AuditEntry[], entry: AuditEntry): AuditEntry[] {
  return [entry, ...log].slice(0, AUDIT_MAX_ENTRIES);
}

export const BACKUP_NAME_RE = /^(platform_state_\d{4}-\d{2}-\d{2}|pre_restore_\d{10,})\.json$/;
