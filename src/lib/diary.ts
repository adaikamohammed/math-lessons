// منطق الدفتر الأسبوعي والدفتر اليومي (بلا React، قابل للاختبار)
import type { DailyPlan, DiaryStep, WeeklyDiaryEntry } from "./types";
import { sanitizeKinds } from "./textbook";

export const ARABIC_MONTHS = [
  "جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان",
  "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

// الأسبوع الدراسي الجزائري: الأحد إلى الخميس
export const SCHOOL_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];

export type Slot = { id: string; start: string; end: string; label: string; period: "morning" | "afternoon" };

const slot = (id: string, start: string, end: string, period: Slot["period"]): Slot => ({
  id,
  start,
  end,
  label: `${start} - ${end}`,
  period,
});

export const MORNING_SLOTS: Slot[] = [
  slot("m1", "08:00", "09:00", "morning"),
  slot("m2", "09:00", "10:00", "morning"),
  slot("m3", "10:00", "11:00", "morning"),
  slot("m4", "11:00", "12:00", "morning"),
];

export const STANDARD_PERIODS = [
  "08:00 - 09:00", "09:00 - 10:00", "10:00 - 11:00", "11:00 - 12:00",
  "13:00 - 14:00", "13:30 - 14:30", "14:00 - 15:00", "14:30 - 15:30",
  "15:00 - 16:00", "15:30 - 16:30", "16:00 - 17:00",
];

export const SESSION_TYPES = [
  "درس ومورد جديد",
  "أعمال موجهة / وضعيات",
  "حل تمارين وتطبيقات",
  "إدماج كلي / جزئي",
  "تقويم تشخيصي",
  "وقفة تقويمية",
  "فرض محروس",
  "تصحيح الفرض / الاختبار",
  "معالجة بيداغوجية",
  "تفويج",
  "استقبال الأولياء",
];

export const FIELDS = ["أنشطة عددية", "أنشطة هندسية", "تنظيم معطيات", "دوال وتنظيم معطيات", "تقويم ومعالجة"];

export const DEFAULT_CLASSES = ["1م1", "1م2", "1م3", "2م3"];

// ───────── التواريخ (محلية دائماً، لا toISOString لتفادي انزياح المنطقة الزمنية) ─────────

export function ymd(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseYmd(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function addDays(s: string, n: number): string {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

export function isValidYmd(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseYmd(s).getTime());
}

export type WeekDay = { dateStr: string; dayName: string; dayNum: number; monthName: string };
export type SchoolWeek = { sunday: string; thursday: string; days: WeekDay[] };

/** أسبوع الدراسة الذي يقع فيه التاريخ؛ الجمعة والسبت يقودان إلى الأسبوع القادم */
export function schoolWeek(dateStr: string): SchoolWeek {
  const d = parseYmd(dateStr);
  const dow = d.getDay();
  const diff = dow === 5 ? 2 : dow === 6 ? 1 : -dow;
  const sunday = addDays(dateStr, diff);
  const days = SCHOOL_DAYS.map((dayName, i) => {
    const ds = addDays(sunday, i);
    const dd = parseYmd(ds);
    return { dateStr: ds, dayName, dayNum: dd.getDate(), monthName: ARABIC_MONTHS[dd.getMonth()] };
  });
  return { sunday, thursday: addDays(sunday, 4), days };
}

export function dayNameOf(dateStr: string): string {
  const dow = parseYmd(dateStr).getDay();
  return ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][dow];
}

/** "الأحد 13 ديسمبر 2026" */
export function longArabicDate(dateStr: string): string {
  const d = parseYmd(dateStr);
  return `${dayNameOf(dateStr)} ${d.getDate()} ${ARABIC_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// ───────── التوقيت والخانات ─────────

export function timeToMinutes(t: string): number | null {
  const m = (t || "").trim().replace(/h/i, ":").match(/(\d{1,2}):(\d{2})/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const h = (t || "").trim().match(/^(\d{1,2})/);
  return h ? Number(h[1]) * 60 : null;
}

export function periodStart(periodTime: string): number | null {
  return timeToMinutes((periodTime || "").split(/[-–—]/)[0] || "");
}

/** "8:00-9:00" أو "08h00 – 09h00" → "08:00 - 09:00" */
export function normalizePeriod(raw: string): string {
  const parts = (raw || "").split(/[-–—]/).map((p) => timeToMinutes(p));
  const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  if (parts.length >= 2 && parts[0] !== null && parts[1] !== null) return `${fmt(parts[0])} - ${fmt(parts[1])}`;
  if (parts[0] !== null && parts[0] !== undefined) return `${fmt(parts[0])} - ${fmt(parts[0] + 60)}`;
  return (raw || "").trim();
}

/** الحصة المسجلة في خانة زمنية: مطابقة ببداية الحصة (فارق أقل من 15 دقيقة) */
export function entriesForSlot(dayEntries: WeeklyDiaryEntry[], s: Slot): WeeklyDiaryEntry[] {
  const start = timeToMinutes(s.start);
  return dayEntries.filter((e) => {
    const m = periodStart(e.periodTime);
    return m !== null && start !== null && Math.abs(m - start) < 15;
  });
}

/** خانات الفترة المسائية حسب ما يستعمله الأستاذ فعلاً (13:00 أو 13:30 أو 14:00) */
export function afternoonSlots(entries: WeeklyDiaryEntry[]): Slot[] {
  const starts = new Set(entries.map((e) => periodStart(e.periodTime)).filter((m): m is number => m !== null && m >= 12 * 60));
  if (starts.size === 0) return [];
  if (starts.has(13 * 60 + 30) || starts.has(14 * 60 + 30) || starts.has(15 * 60 + 30)) {
    return [slot("a1", "13:30", "14:30", "afternoon"), slot("a2", "14:30", "15:30", "afternoon"), slot("a3", "15:30", "16:30", "afternoon")];
  }
  const list = [slot("a1", "14:00", "15:00", "afternoon"), slot("a2", "15:00", "16:00", "afternoon"), slot("a3", "16:00", "17:00", "afternoon")];
  return starts.has(13 * 60) ? [slot("a0", "13:00", "14:00", "afternoon"), ...list] : list;
}

// ───────── الأفواج والألوان ─────────

export function sortClasses(classes: string[]): string[] {
  const key = (c: string) => {
    const m = c.replace(/\s+/g, "").match(/^(\d+)\D*(\d+)?/);
    return m ? Number(m[1]) * 100 + Number(m[2] || 0) : 9999;
  };
  return [...new Set(classes.filter(Boolean))].sort((a, b) => key(a) - key(b) || a.localeCompare(b, "ar"));
}

export function levelOfClass(className: string): number | null {
  const m = (className || "").replace(/\s+/g, "").match(/^(\d)/);
  return m ? Number(m[1]) : null;
}

export const CLASS_COLOR_KEYS = ["emerald", "sky", "amber", "purple", "rose", "indigo", "teal"] as const;
export type ClassColorKey = (typeof CLASS_COLOR_KEYS)[number];

/** نفس تجزئة جسور حتى يحافظ كل فوج على لونه */
export function classColorKey(className: string): ClassColorKey {
  if (!className) return "emerald";
  let hash = 0;
  for (let i = 0; i < className.length; i++) hash = (hash << 5) - hash + className.charCodeAt(i);
  return CLASS_COLOR_KEYS[Math.abs(hash) % CLASS_COLOR_KEYS.length];
}

// ───────── الاستيراد من جسور ─────────

type Loose = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const opt = (v: unknown) => str(v) || undefined;

function toSteps(raw: unknown): DiaryStep[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s): s is Loose => typeof s === "object" && s !== null)
    .map((s, i) => ({ id: str(s.id) || String(i + 1), label: str(s.label) || `المرحلة ${i + 1}`, content: str(s.content) }))
    .filter((s) => s.content);
}

/**
 * يحوّل حصص "الدفتر اليومي" في جسور (diaryEntries) إلى حصص الدفتر الأسبوعي هنا.
 * يقبل المصفوفة مباشرة أو كائناً فيه diaryEntries. لا يأخذ إلا حقول الحصة (لا تلاميذ ولا نقاط).
 */
export function fromJusoor(raw: unknown, now = new Date().toISOString()): WeeklyDiaryEntry[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" && Array.isArray((raw as Loose).diaryEntries) ? ((raw as Loose).diaryEntries as unknown[]) : [];
  const out: WeeklyDiaryEntry[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const e = item as Loose;
    const date = str(e.date);
    const className = str(e.className);
    const lessonTitle = str(e.lessonTitle);
    if (!isValidYmd(date) || !className || !lessonTitle) continue;
    const steps = toSteps(e.stages);
    const objectives = str(e.objectives);
    const activities = str(e.activities);
    if (activities && steps.length === 0) steps.push({ id: "1", label: "سير الحصة", content: activities });
    const daily: DailyPlan | undefined =
      steps.length || objectives
        ? { objectives, steps, assessment: "", source: "jusoor", updatedAt: now }
        : undefined;
    const id = str(e.id) || `${date}_${str(e.periodTime)}_${className}`;
    out.push({
      id: id.startsWith("jusoor_") ? id : `jusoor_${id}`,
      date,
      periodTime: normalizePeriod(str(e.periodTime) || "08:00 - 09:00"),
      className,
      lessonTitle,
      section: opt(e.section),
      field: opt(e.field),
      sessionType: opt(e.sessionType),
      lessonNoteNumber: opt(e.lessonNoteNumber),
      homework: opt(e.homework),
      notes: opt(e.notes),
      daily,
      source: "jusoor",
      createdAt: str(e.createdAt) || now,
    });
  }
  return out;
}

const cellKey = (e: Pick<WeeklyDiaryEntry, "date" | "periodTime" | "className">) =>
  `${e.date}|${periodStart(e.periodTime)}|${e.className.replace(/\s+/g, "")}`;

/** دمج المستورد: نفس المعرّف يُحدَّث، ونفس الخانة والفوج بمعرّف آخر يُترك (لا تكرار) */
export function mergeImported(existing: WeeklyDiaryEntry[], incoming: WeeklyDiaryEntry[]) {
  const byId = new Map(existing.map((e) => [e.id, e]));
  const cells = new Map(existing.map((e) => [cellKey(e), e.id]));
  let added = 0, updated = 0, skipped = 0;
  const result = [...existing];
  for (const e of incoming) {
    if (byId.has(e.id)) {
      const i = result.findIndex((x) => x.id === e.id);
      const old = result[i];
      // لا نمحو تعديلات الأستاذ هنا على نص الدفتر اليومي
      result[i] = { ...e, daily: old.daily && old.daily.source !== "jusoor" ? old.daily : e.daily, lessonId: old.lessonId };
      updated++;
    } else if (cells.has(cellKey(e))) {
      skipped++;
    } else {
      result.push(e);
      byId.set(e.id, e);
      cells.set(cellKey(e), e.id);
      added++;
    }
  }
  return { entries: result, added, updated, skipped };
}

// ───────── السرعة في الإدخال ─────────

export function newEntryId(): string {
  return `wd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * نسخ حصص أسبوع إلى أسبوع آخر (نفس اليوم والتوقيت والفوج والعنوان)، دون الكتابة فوق خانة مشغولة.
 * لا يُنسخ نص الدفتر اليومي ولا الواجب لأنهما خاصان بتلك الحصة.
 */
export function copyWeek(entries: WeeklyDiaryEntry[], fromSunday: string, toSunday: string, now = new Date().toISOString()): WeeklyDiaryEntry[] {
  const fromEnd = addDays(fromSunday, 4);
  const occupied = new Set(entries.filter((e) => e.date >= toSunday && e.date <= addDays(toSunday, 4)).map(cellKey));
  const shift = Math.round((parseYmd(toSunday).getTime() - parseYmd(fromSunday).getTime()) / 86400000);
  const out: WeeklyDiaryEntry[] = [];
  for (const e of entries) {
    if (e.date < fromSunday || e.date > fromEnd) continue;
    const copy: WeeklyDiaryEntry = {
      id: newEntryId(),
      date: addDays(e.date, shift),
      periodTime: e.periodTime,
      className: e.className,
      lessonTitle: e.lessonTitle,
      section: e.section,
      field: e.field,
      sessionType: e.sessionType,
      lessonId: e.lessonId,
      createdAt: now,
    };
    if (occupied.has(cellKey(copy))) continue;
    occupied.add(cellKey(copy));
    out.push(copy);
  }
  return out;
}

/**
 * أين تُكرَّر حصة لفوج آخر في نفس الأسبوع: أول خانة فارغة من خانات هذا الفوج المعتادة
 * (اليوم والتوقيت اللذان درّسه فيهما خلال الأسابيع الأربعة الماضية)، بدءاً من يوم الحصة الأصلية.
 */
export function suggestSlotForClass(
  entries: WeeklyDiaryEntry[],
  className: string,
  fromDate: string
): { date: string; periodTime: string } | null {
  const week = schoolWeek(fromDate);
  const since = addDays(week.sunday, -28);
  const pattern = new Map<string, number>(); // "dayIndex|periodTime" → عدد المرات
  for (const e of entries) {
    if (e.className !== className || e.date < since || e.date >= week.sunday) continue;
    const di = SCHOOL_DAYS.indexOf(dayNameOf(e.date));
    if (di < 0) continue;
    const k = `${di}|${normalizePeriod(e.periodTime)}`;
    pattern.set(k, (pattern.get(k) || 0) + 1);
  }
  const busy = new Set(entries.filter((e) => e.date >= week.sunday && e.date <= week.thursday).map((e) => `${e.date}|${periodStart(e.periodTime)}`));
  const candidates = [...pattern.keys()]
    .map((k) => {
      const [di, periodTime] = k.split("|");
      return { date: addDays(week.sunday, Number(di)), periodTime };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || (periodStart(a.periodTime) ?? 0) - (periodStart(b.periodTime) ?? 0));
  const free = (c: { date: string; periodTime: string }) => !busy.has(`${c.date}|${periodStart(c.periodTime)}`);
  return candidates.find((c) => c.date >= fromDate && free(c)) || candidates.find(free) || null;
}

/** أول خانة صباحية فارغة في يوم معين (غير الخانات المستثناة) */
export function firstFreeSlot(entries: WeeklyDiaryEntry[], date: string, except: string[] = []): string | null {
  const taken = new Set([...entries.filter((e) => e.date === date).map((e) => e.periodTime), ...except].map((p) => periodStart(p)));
  return MORNING_SLOTS.find((s) => !taken.has(timeToMinutes(s.start)))?.label ?? null;
}

export type LessonSuggestion = { title: string; section?: string; field?: string; lessonId?: string; from: "platform" | "history" };

/** قائمة دروس قابلة لإعادة الاستعمال: دروس المنصة لمستوى الفوج + العناوين التي سبق تدوينها */
export function lessonSuggestions(
  platformLessons: { id: string; title: string; section?: string; field?: string; level?: number; type?: string }[],
  entries: WeeklyDiaryEntry[],
  className: string
): LessonSuggestion[] {
  const level = levelOfClass(className);
  const seen = new Set<string>();
  const out: LessonSuggestion[] = [];
  const add = (s: LessonSuggestion) => {
    const k = s.title.trim();
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push(s);
  };
  const recent = [...entries]
    .filter((e) => levelOfClass(e.className) === level)
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const e of recent) add({ title: e.lessonTitle, section: e.section, field: e.field, lessonId: e.lessonId, from: "history" });
  for (const l of platformLessons) {
    if (level !== null && l.level !== level) continue;
    if (l.type && l.type !== "lessons") continue;
    add({ title: l.title, section: l.section, field: l.field, lessonId: l.id, from: "platform" });
  }
  return out;
}

// ───────── مسودة الدفتر اليومي بلا ذكاء اصطناعي ─────────

/** مسودة منظمة حسب نوع الحصة، يعدّلها الأستاذ؛ تُستعمل حين لا يتوفر مفتاح الذكاء الاصطناعي */
export function templatePlan(e: Pick<WeeklyDiaryEntry, "lessonTitle" | "section" | "sessionType" | "className">): DailyPlan {
  const t = e.lessonTitle.trim();
  const type = e.sessionType || "";
  const now = new Date().toISOString();
  if (/فرض|اختبار/.test(type) && !/تصحيح/.test(type)) {
    return {
      objectives: `قياس مدى تحكم تلاميذ ${e.className} في موارد ${e.section || "المقطع"}.`,
      steps: [
        { id: "1", label: "التحضير", content: "تنظيم القسم، توزيع الأوراق وشرح التعليمات ومدة الإنجاز." },
        { id: "2", label: "الإنجاز", content: `إنجاز: ${t} — مراقبة فردية دون تدخل في الحل.` },
        { id: "3", label: "الختام", content: "جمع الأوراق والتأكد من الأسماء." },
      ],
      assessment: "تصحيح وفق سلم التنقيط وتحليل الأخطاء الشائعة.",
      source: "template",
      updatedAt: now,
    };
  }
  if (/تصحيح|معالجة/.test(type) || /تصحيح|مراجعة|معالجة/.test(t)) {
    return {
      objectives: "تصحيح الأخطاء الشائعة ومعالجة النقائص الملاحظة.",
      steps: [
        { id: "1", label: "تشخيص", content: "عرض الأخطاء الأكثر تكراراً وتصنيفها." },
        { id: "2", label: "تصحيح جماعي", content: `${t}: حل نموذجي تشاركي على السبورة.` },
        { id: "3", label: "تصحيح فردي", content: "يصحح كل تلميذ ورقته ويدوّن الملاحظات." },
      ],
      assessment: "تمرين قصير مشابه للتأكد من تجاوز الخطأ.",
      source: "template",
      updatedAt: now,
    };
  }
  return {
    objectives: `أن يتمكن التلميذ من: ${t}${e.section ? ` (${e.section})` : ""}.`,
    steps: [
      { id: "1", label: "وضعية الانطلاق (تمهيد واستذكار)", content: "استذكار المكتسبات القبلية اللازمة بأسئلة قصيرة." },
      { id: "2", label: "بناء التعلمات", content: `نشاط مقترح حول: ${t} — عمل فردي ثم مناقشة جماعية، ثم الحوصلة في الكراس.` },
      { id: "3", label: "إعادة الاستثمار", content: "تمرين تطبيقي في القسم، وتمرين منزلي." },
    ],
    assessment: "مراقبة الإنجاز الفردي وتصحيح التمرين التطبيقي.",
    source: "template",
    updatedAt: now,
  };
}

/** تنظيف ما يرسله المتصفح قبل حفظه */
export function sanitizeEntry(raw: unknown, now = new Date().toISOString()): WeeklyDiaryEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Loose;
  const date = str(e.date);
  const className = str(e.className);
  const lessonTitle = str(e.lessonTitle);
  if (!isValidYmd(date) || !className || !lessonTitle) return null;
  let daily: DailyPlan | undefined;
  if (e.daily && typeof e.daily === "object") {
    const d = e.daily as Loose;
    const source = ["ai", "template", "manual", "jusoor"].includes(str(d.source)) ? (str(d.source) as DailyPlan["source"]) : "manual";
    daily = {
      objectives: str(d.objectives).slice(0, 4000),
      steps: toSteps(d.steps).slice(0, 12).map((s) => ({ ...s, content: s.content.slice(0, 4000) })),
      assessment: str(d.assessment).slice(0, 4000),
      source,
      updatedAt: str(d.updatedAt) || now,
    };
  }
  const cut = (v: unknown, n = 300) => opt(v)?.slice(0, n);
  return {
    id: str(e.id).slice(0, 80) || newEntryId(),
    date,
    periodTime: normalizePeriod(str(e.periodTime) || "08:00 - 09:00"),
    className: className.slice(0, 30),
    lessonTitle: lessonTitle.slice(0, 300),
    section: cut(e.section),
    field: cut(e.field, 80),
    sessionType: cut(e.sessionType, 80),
    lessonNoteNumber: cut(e.lessonNoteNumber, 30),
    homework: cut(e.homework, 1000),
    notes: cut(e.notes, 2000),
    lessonId: cut(e.lessonId, 80),
    daily,
    source: str(e.source) === "jusoor" ? "jusoor" : undefined,
    textbookKinds: sanitizeKinds(e.textbookKinds),
    createdAt: str(e.createdAt) || now,
    updatedAt: now,
  };
}
