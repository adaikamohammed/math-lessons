// جدول التوقيت الأسبوعي للأستاذ: منه نعرف الحصص المنتظرة كل يوم،
// فنكشف الحصص غير المدوّنة في الدفتر، ونملأ الأسبوع بنقرة.
import { addDays, isValidYmd, normalizePeriod, parseYmd, periodStart, schoolWeek, SCHOOL_DAYS } from "./diary";
import type { WeeklyDiaryEntry } from "./types";

export type TimetableKind = "class" | "tafwij" | "remedial";

export const TIMETABLE_KIND_LABELS: Record<TimetableKind, string> = {
  class: "حصة القسم",
  tafwij: "تفويج",
  remedial: "استدراك",
};

export type TimetableSlot = {
  day: number; // 0 = الأحد … 4 = الخميس
  periodTime: string; // "08:00 - 09:00"
  className: string; // "1م1" (فارغ في الاستدراك)
  kind: TimetableKind;
};

/** فترة بلا دراسة (عطلة، غياب، إضراب، امتحانات...) */
export type OffPeriod = { from: string; to: string; reason?: string };

export type Timetable = {
  slots: TimetableSlot[];
  validFrom?: string; // بداية العمل بهذا الجدول
  offDays: OffPeriod[];
  updatedAt?: string;
};

export const TIMETABLE_PERIODS = [
  "08:00 - 09:00",
  "09:00 - 10:00",
  "10:00 - 11:00",
  "11:00 - 12:00",
  "14:00 - 15:00",
  "15:00 - 16:00",
  "16:00 - 17:00",
];

const s = (day: number, periodTime: string, className: string, kind: TimetableKind = "class"): TimetableSlot => ({ day, periodTime, className, kind });

/** جدول الأستاذ 2026/2027 كما في الصورة المرسلة (اقتراح أوّلي يراجعه ويحفظه) */
export const SUGGESTED_TIMETABLE: Timetable = {
  validFrom: "2026-09-20",
  offDays: [],
  slots: [
    // الأحد
    s(0, "09:00 - 10:00", "2م3"),
    s(0, "10:00 - 11:00", "1م2"),
    s(0, "11:00 - 12:00", "1م3"),
    s(0, "14:00 - 15:00", "1م3"),
    s(0, "15:00 - 16:00", "1م2"),
    // الإثنين
    s(1, "08:00 - 09:00", "1م1"),
    s(1, "09:00 - 10:00", "1م2"),
    s(1, "10:00 - 11:00", "1م3"),
    s(1, "11:00 - 12:00", "2م3"),
    s(1, "14:00 - 15:00", "1م1", "tafwij"),
    s(1, "15:00 - 16:00", "2م3"),
    s(1, "16:00 - 17:00", "", "remedial"),
    // الثلاثاء
    s(2, "08:00 - 09:00", "1م1"),
    s(2, "09:00 - 10:00", "1م3", "tafwij"),
    s(2, "10:00 - 11:00", "1م2"),
    s(2, "11:00 - 12:00", "1م2", "tafwij"),
    // الأربعاء
    s(3, "08:00 - 09:00", "2م3"),
    s(3, "09:00 - 10:00", "2م3", "tafwij"),
    s(3, "11:00 - 12:00", "1م1"),
    // الخميس
    s(4, "14:00 - 15:00", "1م3"),
    s(4, "15:00 - 16:00", "1م1"),
  ],
};

const KINDS: TimetableKind[] = ["class", "tafwij", "remedial"];
const cls = (c: string) => (c || "").replace(/\s+/g, "");

export function sanitizeTimetable(raw: unknown, now = new Date().toISOString()): Timetable | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.slots)) return null;
  const seen = new Set<string>();
  const slots: TimetableSlot[] = [];
  for (const x of r.slots.slice(0, 80)) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const day = Number(o.day);
    const kind = KINDS.includes(o.kind as TimetableKind) ? (o.kind as TimetableKind) : "class";
    const periodTime = typeof o.periodTime === "string" ? normalizePeriod(o.periodTime) : "";
    const className = typeof o.className === "string" ? cls(o.className).slice(0, 12) : "";
    if (!(day >= 0 && day <= 4) || periodStart(periodTime) === null) continue;
    if (kind !== "remedial" && !className) continue;
    const key = `${day}|${periodStart(periodTime)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    slots.push({ day, periodTime, className: kind === "remedial" ? "" : className, kind });
  }
  const offDays: OffPeriod[] = (Array.isArray(r.offDays) ? r.offDays : [])
    .slice(0, 60)
    .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
    .filter((o) => isValidYmd(o.from) && isValidYmd(o.to ?? o.from))
    .map((o) => {
      const from = o.from as string;
      const to = (isValidYmd(o.to) ? o.to : from) as string;
      const reason = typeof o.reason === "string" ? o.reason.trim().slice(0, 80) : "";
      return { from: from <= to ? from : to, to: from <= to ? to : from, ...(reason ? { reason } : {}) };
    });
  return {
    slots: sortSlots(slots),
    ...(isValidYmd(r.validFrom) ? { validFrom: r.validFrom as string } : {}),
    offDays,
    updatedAt: now,
  };
}

export function sortSlots(slots: TimetableSlot[]): TimetableSlot[] {
  return [...slots].sort((a, b) => a.day - b.day || (periodStart(a.periodTime) ?? 0) - (periodStart(b.periodTime) ?? 0));
}

export function slotAt(tt: Timetable, day: number, periodTime: string): TimetableSlot | undefined {
  const m = periodStart(periodTime);
  return tt.slots.find((x) => x.day === day && periodStart(x.periodTime) === m);
}

/** عدد الحصص الأسبوعية لكل فوج */
export function weeklyLoad(tt: Timetable): { className: string; total: number; tafwij: number }[] {
  const map = new Map<string, { total: number; tafwij: number }>();
  for (const x of tt.slots) {
    if (x.kind === "remedial") continue;
    const v = map.get(x.className) || { total: 0, tafwij: 0 };
    v.total++;
    if (x.kind === "tafwij") v.tafwij++;
    map.set(x.className, v);
  }
  return [...map.entries()].map(([className, v]) => ({ className, ...v })).sort((a, b) => a.className.localeCompare(b.className));
}

export type Break = { from: string; to: string; reason?: string };

export function isOffDay(date: string, off: Break[]): Break | undefined {
  return off.find((b) => date >= b.from && date <= b.to);
}

export type ExpectedSession = TimetableSlot & { date: string };

/** الحصص المنتظرة بين تاريخين (تُستثنى العطل وأيام الغياب وما قبل بداية الجدول) */
export function expectedSessions(tt: Timetable, from: string, to: string, breaks: Break[] = []): ExpectedSession[] {
  const off = [...breaks, ...tt.offDays];
  const start = tt.validFrom && tt.validFrom > from ? tt.validFrom : from;
  const out: ExpectedSession[] = [];
  for (let d = start; d <= to; d = addDays(d, 1)) {
    const dow = parseYmd(d).getDay(); // 0 = الأحد
    if (dow > 4 || isOffDay(d, off)) continue;
    for (const x of tt.slots) if (x.day === dow) out.push({ ...x, date: d });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (periodStart(a.periodTime) ?? 0) - (periodStart(b.periodTime) ?? 0));
}

const entryKey = (date: string, periodTime: string) => `${date}|${periodStart(periodTime)}`;

/** حصص في الجدول ليس لها سطر في الدفتر (الاستدراك اختياري فلا يُعدّ ناقصاً) */
export function missingSessions(tt: Timetable, entries: WeeklyDiaryEntry[], from: string, to: string, breaks: Break[] = []): ExpectedSession[] {
  const inRange = entries.filter((e) => e.date >= from && e.date <= to);
  const have = new Set(inRange.map((e) => entryKey(e.date, e.periodTime)));
  const expected = expectedSessions(tt, from, to, breaks).filter((x) => x.kind !== "remedial");
  const expectedKeys = new Set(expected.map((x) => entryKey(x.date, x.periodTime)));
  // حصص الفوج المدوّنة في توقيت آخر من نفس اليوم (تبديل حصة): كل واحدة تغطي حصة ناقصة واحدة
  const spare = new Map<string, number>();
  for (const e of inRange) {
    if (expectedKeys.has(entryKey(e.date, e.periodTime))) continue;
    const k = `${e.date}|${cls(e.className)}`;
    spare.set(k, (spare.get(k) || 0) + 1);
  }
  return expected.filter((x) => {
    if (have.has(entryKey(x.date, x.periodTime))) return false;
    const k = `${x.date}|${cls(x.className)}`;
    const n = spare.get(k) || 0;
    if (n > 0) {
      spare.set(k, n - 1);
      return false;
    }
    return true;
  });
}

/** حصص مدوّنة خارج الجدول (تبديل، تعويض...) — للعلم فقط */
export function offScheduleEntries(tt: Timetable, entries: WeeklyDiaryEntry[], from: string, to: string): WeeklyDiaryEntry[] {
  return entries.filter((e) => {
    if (e.date < from || e.date > to || !/^\d\s*م\s*\d/.test(e.className)) return false;
    const dow = parseYmd(e.date).getDay();
    const x = slotAt(tt, dow, e.periodTime);
    return !x || cls(x.className) !== cls(e.className);
  });
}

/**
 * خانات الأسبوع من الجدول: حصة لكل خانة فارغة، بعنوان مقترح يعدّله الأستاذ.
 * titleFor(فوج) يعطي العنوان المقترح (مثلاً المورد الجاري في التدرج).
 */
export function fillWeek(
  tt: Timetable,
  entries: WeeklyDiaryEntry[],
  anyDate: string,
  titleFor: (className: string) => string | undefined = () => undefined,
  breaks: Break[] = [],
  now = new Date().toISOString()
): WeeklyDiaryEntry[] {
  const week = schoolWeek(anyDate);
  const have = new Set(entries.map((e) => entryKey(e.date, e.periodTime)));
  return expectedSessions(tt, week.sunday, week.thursday, breaks)
    .filter((x) => !have.has(entryKey(x.date, x.periodTime)))
    .map((x) => {
      const title = x.kind === "remedial" ? undefined : titleFor(x.className);
      return {
        id: `tt_${x.date}_${periodStart(x.periodTime)}_${x.className || "r"}`,
        date: x.date,
        periodTime: x.periodTime,
        className: x.kind === "remedial" ? "استدراك" : x.className,
        lessonTitle:
          x.kind === "remedial"
            ? "حصة استدراك"
            : x.kind === "tafwij"
              ? `أعمال موجهة (تفويج)${title ? `: ${title}` : ""}`
              : title || "حصة (اكتب العنوان)",
        sessionType: x.kind === "remedial" ? "معالجة بيداغوجية" : x.kind === "tafwij" ? "تفويج" : "درس ومورد جديد",
        createdAt: now,
      };
    });
}

/** بداية فحص الحصص الناقصة: الأحدث بين بداية الجدول وأول حصة مدوّنة في الدفتر */
export function checkStart(tt: Timetable | null | undefined, entries: WeeklyDiaryEntry[], today: string): string {
  const first = entries.filter((e) => /^\d\s*م\s*\d/.test(e.className)).map((e) => e.date).sort()[0] || today;
  return tt?.validFrom && tt.validFrom > first ? tt.validFrom : first;
}

export const dayName = (day: number) => SCHOOL_DAYS[day] || "";
