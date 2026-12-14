// التدرج السنوي (المقاطع والموارد وأسابيعها) ومقارنته بما دُوّن فعلاً في الدفتر الأسبوعي.
import type { ProgressionPlan, ProgressionResource, ProgressionSection, WeeklyDiaryEntry } from "./types";
import { addDays, isValidYmd, levelOfClass, parseYmd, schoolWeek, sortClasses } from "./diary";

export const LEVEL_NAMES: Record<number, string> = {
  1: "السنة الأولى متوسط",
  2: "السنة الثانية متوسط",
  3: "السنة الثالثة متوسط",
  4: "السنة الرابعة متوسط",
};

export function levelName(level: number | null): string {
  return (level && LEVEL_NAMES[level]) || "";
}

// ───────── أسابيع السنة ─────────

/** أحد أول أسبوع دراسي افتراضي: أول أحد بعد 20 سبتمبر من سنة الدخول */
export function defaultYearStart(today: string): string {
  const d = parseYmd(today);
  const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; // من أوت تبدأ سنة جديدة
  return schoolWeek(`${y}-09-21`).sunday;
}

/** رقم الأسبوع الدراسي (1 = أسبوع yearStart). أسابيع العطل لا تُحسب. */
export function weekNumber(yearStart: string, date: string, breaks: { from: string; to: string }[] = []): number {
  const start = schoolWeek(yearStart).sunday;
  const target = schoolWeek(date).sunday;
  if (target < start) return 0;
  let n = 0;
  for (let w = start; w <= target; w = addDays(w, 7)) {
    const thursday = addDays(w, 4);
    if (!breaks.some((b) => b.from <= w && b.to >= thursday)) n++;
  }
  return n;
}

// ───────── تطبيع النصوص العربية للمطابقة ─────────

const STOP = new Set(["في", "من", "على", "الى", "إلى", "و", "مع", "عن", "ال", "درس", "الدرس", "مورد", "المورد", "كتابه", "كتابة", "حصه", "حصة", "تابع", "رقم"]);

export function normalizeArabic(s: string): string {
  return (s || "")
    .replace(/[ً-ٰٟـ]/g, "") // التشكيل والتطويل
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function tokens(s: string): string[] {
  return normalizeArabic(s)
    .split(" ")
    .map((w) => (w.length > 3 && w.startsWith("ال") ? w.slice(2) : w))
    .filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w));
}

/** تشابه العنوانين: نسبة كلمات العنوان الأقصر الموجودة في الآخر (0..1) */
export function titleSimilarity(a: string, b: string): number {
  const ta = new Set(tokens(a));
  const tb = new Set(tokens(b));
  if (!ta.size || !tb.size) return 0;
  const [small, big] = ta.size <= tb.size ? [ta, tb] : [tb, ta];
  let hit = 0;
  for (const w of small) if (big.has(w)) hit++;
  return hit / small.size;
}

/** "المورد 3" أو "مورد رقم 3" أو "م.3" → 3 */
export function resourceNumberOf(text: string): number | null {
  const t = normalizeArabic(text);
  const m = t.match(/(?:^|\s)(?:ال)?مورد(?:\s+(?:المعرفي|رقم))?\s*(\d{1,2})(?!\d)/);
  return m ? Number(m[1]) : null;
}

/** "المقطع 2 | ..." → 2 */
export function sectionNumberOf(text: string): number | null {
  const m = normalizeArabic(text).match(/(?:^|\s)(?:ال)?مقطع(?:\s+(?:التعلمي|رقم))?\s*(\d{1,2})(?!\d)/);
  return m ? Number(m[1]) : null;
}

// ───────── المطابقة ─────────

/** حصص لا تدرّس مورداً: فراغ، استقبال الأولياء، فرض، اختبار، تفويج */
export function isTeachingEntry(e: Pick<WeeklyDiaryEntry, "lessonTitle" | "sessionType">): boolean {
  const s = `${e.sessionType || ""} ${e.lessonTitle || ""}`;
  return !/فراغ|استقبال الأولياء|فرض|اختبار|امتحان|تفويج|عطلة/.test(s);
}

export type FlatResource = ProgressionResource & { sectionIndex: number; sectionTitle: string; index: number; numberInSection: number };

export function flatten(plan: ProgressionPlan): FlatResource[] {
  const out: FlatResource[] = [];
  plan.sections.forEach((sec, si) =>
    sec.resources.forEach((r, ri) =>
      out.push({ ...r, sectionIndex: si, sectionTitle: sec.title, index: out.length, numberInSection: r.number ?? ri + 1 })
    )
  );
  return out;
}

/** المقطع الذي تنتمي إليه الحصة: برقمه، وإلا بتشابه العنوان */
function sectionOf(plan: ProgressionPlan, text: string): number | null {
  if (!text) return null;
  const n = sectionNumberOf(text);
  if (n !== null) {
    const byNum = plan.sections.findIndex((s) => sectionNumberOf(s.title) === n);
    if (byNum >= 0) return byNum;
  }
  let best = -1;
  let score = 0;
  plan.sections.forEach((s, i) => {
    const sc = titleSimilarity(s.title, text);
    if (sc > score) {
      score = sc;
      best = i;
    }
  });
  return score >= 0.6 ? best : null;
}

/** أي مورد من التدرج درّسته هذه الحصة؟ (lessonId، ثم رقم المورد داخل المقطع، ثم تشابه العنوان) */
export function matchEntry(plan: ProgressionPlan, e: WeeklyDiaryEntry, flat = flatten(plan)): FlatResource | null {
  if (!isTeachingEntry(e)) return null;
  if (e.lessonId) {
    const r = flat.find((x) => x.lessonId === e.lessonId);
    if (r) return r;
  }
  const si = sectionOf(plan, e.section || "") ?? sectionOf(plan, e.lessonTitle);
  const num = resourceNumberOf(e.lessonTitle) ?? resourceNumberOf(e.section || "");
  if (si !== null && num !== null) {
    const r = flat.find((x) => x.sectionIndex === si && x.numberInSection === num);
    if (r) return r;
  }
  const pool = si !== null ? flat.filter((x) => x.sectionIndex === si) : flat;
  let best: FlatResource | null = null;
  let score = 0;
  for (const r of pool) {
    const sc = titleSimilarity(r.title, e.lessonTitle);
    if (sc > score) {
      score = sc;
      best = r;
    }
  }
  return score >= 0.6 ? best : null;
}

// ───────── المقارنة ─────────

export type ClassProgress = {
  className: string;
  week: number; // رقم الأسبوع الحالي
  planned: FlatResource[]; // موارد هذا الأسبوع في التدرج
  expectedIndex: number; // آخر مورد كان يجب أن يُبدأ (‎-1 = لا شيء بعد)
  reached: FlatResource | null; // أبعد مورد دُرّس فعلاً
  reachedOn?: string; // تاريخ آخر حصة فيه
  delta: number | null; // موجب = متقدم، سالب = متأخر، null = لا يمكن الحكم
  status: "ahead" | "on_time" | "behind" | "unknown";
  matched: number; // حصص تدريس مطابقة
  unmatched: number; // حصص تدريس لم نعرف موردها
};

export function plannedForWeek(flat: FlatResource[], week: number): FlatResource[] {
  return flat.filter((r) => r.weekFrom !== undefined && r.weekFrom <= week && (r.weekTo ?? r.weekFrom) >= week);
}

/** آخر مورد يُفترض أنه بدأ عند الأسبوع المعطى */
export function expectedIndexAt(flat: FlatResource[], week: number): number {
  let idx = -1;
  for (const r of flat) if (r.weekFrom !== undefined && r.weekFrom <= week) idx = Math.max(idx, r.index);
  return idx;
}

/** أول تاريخ دُرّس فيه كل مورد لفوج (للطباعة: تاريخ الإنجاز الفعلي) */
export function firstTaughtDates(plan: ProgressionPlan, entries: WeeklyDiaryEntry[], className: string): Map<string, string> {
  const flat = flatten(plan);
  const out = new Map<string, string>();
  for (const e of [...entries].filter((x) => x.className === className).sort((a, b) => a.date.localeCompare(b.date))) {
    const r = matchEntry(plan, e, flat);
    if (r && !out.has(r.id)) out.set(r.id, e.date);
  }
  return out;
}

export function compareClass(
  plan: ProgressionPlan,
  entries: WeeklyDiaryEntry[],
  className: string,
  today: string,
  breaks: { from: string; to: string }[] = plan.breaks || []
): ClassProgress {
  const flat = flatten(plan);
  const week = weekNumber(plan.yearStart, today, breaks);
  let reached: FlatResource | null = null;
  let reachedOn: string | undefined;
  let matched = 0;
  let unmatched = 0;
  for (const e of entries) {
    if (e.className !== className || e.date > today || e.date < plan.yearStart) continue;
    if (!isTeachingEntry(e)) continue;
    const r = matchEntry(plan, e, flat);
    if (!r) {
      unmatched++;
      continue;
    }
    matched++;
    if (!reached || r.index > reached.index || (r.index === reached.index && e.date > (reachedOn || ""))) {
      reached = r;
      reachedOn = e.date;
    }
  }
  const expectedIndex = expectedIndexAt(flat, week);
  const hasWeeks = flat.some((r) => r.weekFrom !== undefined);
  let delta: number | null = null;
  if (hasWeeks && (reached || expectedIndex >= 0)) delta = (reached ? reached.index : -1) - expectedIndex;
  const status: ClassProgress["status"] = delta === null ? "unknown" : delta > 0 ? "ahead" : delta < 0 ? "behind" : "on_time";
  return { className, week, planned: plannedForWeek(flat, week), expectedIndex, reached, reachedOn, delta, status, matched, unmatched };
}

export function classesOfLevel(entries: WeeklyDiaryEntry[], level: number): string[] {
  return sortClasses(entries.filter((e) => levelOfClass(e.className) === level).map((e) => e.className));
}

export function statusText(p: ClassProgress): string {
  if (p.status === "unknown") return p.matched ? "لا أسابيع مبرمجة" : "لا حصص مطابقة بعد";
  if (p.status === "on_time") return "في الموعد";
  const n = Math.abs(p.delta || 0);
  const w = n === 1 ? "مورد واحد" : n === 2 ? "موردين" : `${n} موارد`;
  return p.status === "ahead" ? `متقدم بـ${w}` : `متأخر بـ${w}`;
}

// ───────── المخطط الشهري ─────────

export const ARABIC_MONTH_NAMES = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${ARABIC_MONTH_NAMES[(m || 1) - 1]} ${y}`;
}

/** أسابيع الدراسة التابعة لشهر: الأسبوع يتبع الشهر الذي يقع فيه أغلب أيامه (يوم الثلاثاء) */
export function monthWeeks(month: string): { sunday: string; thursday: string }[] {
  const first = `${month}-01`;
  const out: { sunday: string; thursday: string }[] = [];
  for (let sun = addDays(schoolWeek(first).sunday, -7); ; sun = addDays(sun, 7)) {
    const tue = addDays(sun, 2);
    if (tue.slice(0, 7) > month) break;
    if (tue.slice(0, 7) === month) out.push({ sunday: sun, thursday: addDays(sun, 4) });
  }
  return out;
}

export type MonthWeekView = {
  sunday: string;
  thursday: string;
  week: number; // رقم الأسبوع الدراسي (0 = قبل بداية السنة أو عطلة)
  holiday: boolean;
  planned: FlatResource[];
  /** المنجز لكل فوج: عناوين مختصرة بلا تكرار (المورد المطابق إن عُرف، وإلا عنوان الحصة) */
  done: Record<string, string[]>;
};

export function monthView(plan: ProgressionPlan | undefined, entries: WeeklyDiaryEntry[], month: string, classes: string[]): MonthWeekView[] {
  const flat = plan ? flatten(plan) : [];
  const breaks = plan?.breaks || [];
  return monthWeeks(month).map(({ sunday, thursday }) => {
    const holiday = breaks.some((b) => b.from <= sunday && b.to >= thursday);
    const week = plan && !holiday ? weekNumber(plan.yearStart, sunday, breaks) : 0;
    const done: Record<string, string[]> = {};
    for (const c of classes) {
      const seen = new Set<string>();
      const list: string[] = [];
      for (const e of entries
        .filter((x) => x.className === c && x.date >= sunday && x.date <= thursday && isTeachingEntry(x))
        .sort((a, b) => a.date.localeCompare(b.date))) {
        const r = plan ? matchEntry(plan, e, flat) : null;
        const label = r ? r.title : e.lessonTitle;
        const k = r ? r.id : normalizeArabic(e.lessonTitle);
        if (seen.has(k)) continue;
        seen.add(k);
        list.push(label);
      }
      done[c] = list;
    }
    return { sunday, thursday, week, holiday, planned: week ? plannedForWeek(flat, week) : [], done };
  });
}

export function sanitizeMonthly(raw: unknown, now = new Date().toISOString()): import("./types").MonthlyPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const level = typeof p.level === "number" && p.level >= 1 && p.level <= 4 ? Math.floor(p.level) : null;
  const month = typeof p.month === "string" && /^\d{4}-\d{2}$/.test(p.month) ? p.month : null;
  if (!level || !month) return null;
  const t = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "") || undefined;
  const weeks = (Array.isArray(p.weeks) ? p.weeks : [])
    .filter((w): w is Record<string, unknown> => !!w && typeof w === "object" && isValidYmd((w as Record<string, unknown>).sunday))
    .slice(0, 6)
    .map((w) => {
      const out: import("./types").MonthlyWeek = { sunday: w.sunday as string };
      const planned = t(w.planned, 1000);
      const notes = t(w.notes, 1000);
      if (planned) out.planned = planned;
      if (notes) out.notes = notes;
      return out;
    });
  const out: import("./types").MonthlyPlan = { id: `${level}-${month}`, level, month, weeks, updatedAt: now };
  const objectives = t(p.objectives, 2000);
  if (objectives) out.objectives = objectives;
  return out;
}

// ───────── إدخال سريع ─────────

export const newProgressionId = (p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function emptyPlan(level: number, today: string): ProgressionPlan {
  return { id: `level-${level}`, level, yearStart: defaultYearStart(today), sections: [] };
}

type PlatformLesson = { id: string; title: string; section?: string; field?: string; level?: number; type?: string; number?: number };

/** تعبئة من دروس الموقع: كل مقطع بموارده مرتبة برقمها */
export function prefillFromLessons(lessons: PlatformLesson[], level: number): ProgressionSection[] {
  const own = lessons.filter((l) => l.level === level && (!l.type || l.type === "lessons"));
  const groups = new Map<string, PlatformLesson[]>();
  for (const l of own) {
    const k = (l.section || "بدون مقطع").trim();
    groups.set(k, [...(groups.get(k) || []), l]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (sectionNumberOf(a) ?? 99) - (sectionNumberOf(b) ?? 99) || a.localeCompare(b, "ar"))
    .map(([title, ls]) => ({
      id: newProgressionId("sec"),
      title,
      field: ls.find((l) => l.field)?.field,
      resources: [...ls]
        .sort((a, b) => (a.number ?? 999) - (b.number ?? 999))
        .map((l) => ({ id: newProgressionId("res"), title: l.title, number: l.number, lessonId: l.id })),
    }));
}

/**
 * لصق قائمة نصية: سطر يبدأ بـ"المقطع" يفتح مقطعاً جديداً، وكل سطر آخر مورد.
 * الأسابيع اختيارية بعد "|" أو مسافة جدولة: "الكسور | 5-6" أو "الكسور	5	6".
 * ترقيم في أول السطر ("3." أو "مورد 3:") يصبح رقم المورد.
 */
export function parseProgressionText(text: string): ProgressionSection[] {
  const sections: ProgressionSection[] = [];
  for (const raw of (text || "").split(/\r?\n/)) {
    let line = raw.trim();
    if (!line) continue;
    let weekFrom: number | undefined;
    let weekTo: number | undefined;
    const parts = line.split(/\s*[|\t]\s*/);
    if (parts.length > 1) {
      const rest = parts.slice(1).join(" ");
      const m = rest.match(/(\d{1,2})(?:\D+(\d{1,2}))?/);
      if (m) {
        weekFrom = Number(m[1]);
        weekTo = m[2] ? Number(m[2]) : undefined;
      }
      line = parts[0];
    }
    if (/^(?:ال)?مقطع/.test(line)) {
      sections.push({ id: newProgressionId("sec"), title: line, resources: [] });
      continue;
    }
    if (!sections.length) sections.push({ id: newProgressionId("sec"), title: "المقطع 1", resources: [] });
    let number: number | undefined;
    const num = line.match(/^(?:(?:ال)?مورد\s*(?:رقم\s*)?)?(\d{1,2})\s*[.)\-:–]\s*/);
    if (num) {
      number = Number(num[1]);
      line = line.slice(num[0].length).trim();
    } else {
      const lead = line.match(/^(?:ال)?مورد\s*(?:رقم\s*)?(\d{1,2})\s*/);
      if (lead) {
        number = Number(lead[1]);
        line = line.slice(lead[0].length).replace(/^[:\-–]\s*/, "").trim();
      }
    }
    if (!line) continue;
    sections[sections.length - 1].resources.push({ id: newProgressionId("res"), title: line, number, weekFrom, weekTo });
  }
  return sections;
}

/** توزيع الأسابيع تلقائياً: عدد معيّن من الموارد في الأسبوع، وأسبوع إدماج وتقويم بعد كل مقطع (اختياري) */
export function autoSchedule(sections: ProgressionSection[], startWeek: number, perWeek: number, integrationWeek: boolean): ProgressionSection[] {
  const per = Math.max(1, Math.floor(perWeek));
  let week = Math.max(1, Math.floor(startWeek));
  let inWeek = 0;
  return sections.map((sec) => {
    const resources = sec.resources.map((r) => {
      const out = { ...r, weekFrom: week, weekTo: week };
      inWeek++;
      if (inWeek >= per) {
        week++;
        inWeek = 0;
      }
      return out;
    });
    if (inWeek > 0) {
      week++;
      inWeek = 0;
    }
    if (integrationWeek && resources.length) week++;
    return { ...sec, resources };
  });
}

// ───────── تنظيف ما يرسله المتصفح ─────────

type Loose = Record<string, unknown>;
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const wk = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 60 ? Math.floor(v) : undefined);

export function sanitizeProgression(raw: unknown, now = new Date().toISOString()): ProgressionPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Loose;
  const level = typeof p.level === "number" && p.level >= 1 && p.level <= 4 ? Math.floor(p.level) : null;
  if (!level) return null;
  const yearStart = isValidYmd(p.yearStart) ? (p.yearStart as string) : defaultYearStart(now.slice(0, 10));
  const sections = (Array.isArray(p.sections) ? p.sections : [])
    .filter((s): s is Loose => !!s && typeof s === "object")
    .slice(0, 30)
    .map((s) => ({
      id: str(s.id, 60) || newProgressionId("sec"),
      title: str(s.title, 200) || "مقطع",
      field: str(s.field, 80) || undefined,
      resources: (Array.isArray(s.resources) ? s.resources : [])
        .filter((r): r is Loose => !!r && typeof r === "object")
        .slice(0, 60)
        .map((r) => {
          const weekFrom = wk(r.weekFrom);
          const weekTo = wk(r.weekTo);
          const out: ProgressionResource = { id: str(r.id, 60) || newProgressionId("res"), title: str(r.title, 300) };
          if (typeof r.number === "number" && r.number > 0 && r.number < 100) out.number = Math.floor(r.number);
          if (str(r.lessonId, 80)) out.lessonId = str(r.lessonId, 80);
          if (weekFrom !== undefined) out.weekFrom = weekFrom;
          if (weekTo !== undefined && (weekFrom === undefined || weekTo >= weekFrom)) out.weekTo = weekTo;
          return out;
        })
        .filter((r) => r.title),
    }))
    .map((s) => (s.field ? s : { id: s.id, title: s.title, resources: s.resources }));
  const breaks = (Array.isArray(p.breaks) ? p.breaks : [])
    .filter((b): b is Loose => !!b && typeof b === "object" && isValidYmd((b as Loose).from) && isValidYmd((b as Loose).to))
    .slice(0, 10)
    .map((b) => ({ from: b.from as string, to: b.to as string }))
    .filter((b) => b.from <= b.to);
  const out: ProgressionPlan = { id: `level-${level}`, level, yearStart, sections, updatedAt: now };
  if (breaks.length) out.breaks = breaks;
  return out;
}
