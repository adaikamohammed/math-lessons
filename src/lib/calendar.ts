// الرزنامة التنظيمية: تجمع آلياً في تقويم واحد أيام التكوين، العطل، حصص الجدول،
// مواعيد الفروض والمعالجة، حصص المرافقة، والمواعيد الشخصية — وتكشف التعارضات.
import { addDays, isValidYmd, parseYmd } from "./diary";

export type PeriodKind = "training" | "holiday" | "exam" | "other";
/** الأيام المعنية داخل الفترة */
export type PeriodDays = "no-friday" | "saturday" | "all" | "school"; // school = الأحد→الخميس

export type CalPeriod = {
  id: string;
  title: string;
  kind: PeriodKind;
  from: string;
  to: string;
  days: PeriodDays;
  hoursPerDay?: number;
  time?: string; // "08:00 - 13:00"
  place?: string;
  note?: string;
};

export type EventKind = "meeting" | "exam" | "deadline" | "personal" | "training";
export type CalEvent = { id: string; date: string; title: string; kind: EventKind; time?: string; note?: string };

/** غياب عن يوم تكوين (التكوين إلزامي: يُقدَّم اعتذار مكتوب) */
export type CalAbsence = { date: string; reason?: string; excuseSubmitted?: boolean };

export type OrgCalendar = {
  periods: CalPeriod[];
  events: CalEvent[];
  absences: CalAbsence[];
  updatedAt?: string;
};

export const PERIOD_KIND_LABELS: Record<PeriodKind, string> = {
  training: "تكوين",
  holiday: "عطلة",
  exam: "امتحان",
  other: "أخرى",
};
export const EVENT_KIND_LABELS: Record<EventKind, string> = {
  meeting: "اجتماع / مجلس",
  exam: "امتحان / اختبار",
  deadline: "آخر أجل",
  personal: "شخصي",
  training: "يوم تكويني",
};
export const DAYS_LABELS: Record<PeriodDays, string> = {
  "no-friday": "كل الأيام عدا الجمعة",
  saturday: "السبت فقط",
  all: "كل الأيام",
  school: "أيام الدراسة (الأحد→الخميس)",
};

const TRAINING_PLACE = "ثانوية بوصبيع صالح عبد المجيد — حي تكسبست، الوادي";
const tp = (id: string, title: string, from: string, to: string, days: PeriodDays): CalPeriod => ({
  id,
  title,
  kind: "training",
  from,
  to,
  days,
  hoursPerDay: 5,
  time: "08:00 - 13:00",
  place: TRAINING_PLACE,
});

/** رزنامة التكوين البيداغوجي التحضيري 2026-2027 — مديرية التربية لولاية الوادي (مراسلة 13/12/2026) */
export const TRAINING_PRESET_2026: CalPeriod[] = [
  tp("tr1", "التكوين التحضيري — عطلة الشتاء", "2026-12-19", "2026-12-31", "no-friday"),
  tp("tr2", "التكوين التحضيري — أيام السبت", "2027-01-02", "2027-03-06", "saturday"),
  tp("tr3", "التكوين التحضيري — عطلة الربيع", "2027-03-20", "2027-04-01", "no-friday"),
  tp("tr4", "التكوين التحضيري — أيام السبت", "2027-04-10", "2027-05-22", "saturday"),
  tp("tr5", "التكوين التحضيري — التكوين الصيفي", "2027-07-03", "2027-07-15", "no-friday"),
  {
    id: "tr6",
    title: "امتحان نهاية التكوين ومناقشة المذكرة",
    kind: "exam",
    from: "2027-07-17",
    to: "2027-07-19",
    days: "all",
    time: "08:00",
    place: TRAINING_PLACE,
    note: "حضور إلزامي",
  },
];

/** عطل وأعياد 2026-2027 (الأعياد الدينية تقريبية: تُضبط حسب الإعلان الرسمي) */
export const HOLIDAYS_PRESET_2026: CalPeriod[] = [
  { id: "h-winter", title: "عطلة الشتاء", kind: "holiday", from: "2026-12-18", to: "2027-01-02", days: "all" },
  { id: "h-yennayer", title: "رأس السنة الأمازيغية (يناير)", kind: "holiday", from: "2027-01-12", to: "2027-01-12", days: "all" },
  { id: "h-fitr", title: "عيد الفطر (تقريبي)", kind: "holiday", from: "2027-03-10", to: "2027-03-11", days: "all" },
  { id: "h-spring", title: "عطلة الربيع", kind: "holiday", from: "2027-03-19", to: "2027-04-03", days: "all" },
  { id: "h-may1", title: "عيد العمال", kind: "holiday", from: "2027-05-01", to: "2027-05-01", days: "all" },
  { id: "h-adha", title: "عيد الأضحى (تقريبي)", kind: "holiday", from: "2027-05-16", to: "2027-05-17", days: "all" },
  { id: "h-hijri", title: "رأس السنة الهجرية (تقريبي)", kind: "holiday", from: "2027-06-06", to: "2027-06-06", days: "all" },
  { id: "h-summer", title: "العطلة الصيفية (تقريبي)", kind: "holiday", from: "2027-06-10", to: "2027-08-31", days: "all" },
];

export function emptyCalendar(): OrgCalendar {
  return { periods: [], events: [], absences: [] };
}

const weekday = (d: string) => parseYmd(d).getDay(); // 0 الأحد … 5 الجمعة 6 السبت

export function dayMatches(days: PeriodDays, date: string): boolean {
  const w = weekday(date);
  if (days === "saturday") return w === 6;
  if (days === "no-friday") return w !== 5;
  if (days === "school") return w <= 4;
  return true;
}

/** أيام الفترة الفعلية */
export function periodDates(p: Pick<CalPeriod, "from" | "to" | "days">): string[] {
  const out: string[] = [];
  if (!isValidYmd(p.from) || !isValidYmd(p.to) || p.to < p.from) return out;
  for (let d = p.from, n = 0; d <= p.to && n < 400; d = addDays(d, 1), n++) if (dayMatches(p.days, d)) out.push(d);
  return out;
}

export type TrainingStats = {
  totalDays: number;
  totalHours: number;
  doneDays: number; // أيام مضت (حتى أمس)
  absentDays: number;
  remainingDays: number;
  next?: { date: string; period: CalPeriod };
  firstDay?: string;
  exam?: CalPeriod;
  byMonth: { month: string; days: number }[];
};

export function trainingStats(cal: OrgCalendar, today: string): TrainingStats {
  const training = cal.periods.filter((p) => p.kind === "training");
  const days = training.flatMap((p) => periodDates(p).map((date) => ({ date, period: p }))).sort((a, b) => a.date.localeCompare(b.date));
  const unique = [...new Map(days.map((d) => [d.date, d])).values()];
  const absent = new Set(cal.absences.map((a) => a.date));
  const byMonth = new Map<string, number>();
  for (const d of unique) byMonth.set(d.date.slice(0, 7), (byMonth.get(d.date.slice(0, 7)) || 0) + 1);
  const totalHours = unique.reduce((n, d) => n + (d.period.hoursPerDay || 0), 0);
  return {
    totalDays: unique.length,
    totalHours,
    doneDays: unique.filter((d) => d.date < today && !absent.has(d.date)).length,
    absentDays: unique.filter((d) => absent.has(d.date)).length,
    remainingDays: unique.filter((d) => d.date >= today).length,
    next: unique.find((d) => d.date >= today),
    firstDay: unique[0]?.date,
    exam: cal.periods.find((p) => p.kind === "exam"),
    byMonth: [...byMonth.entries()].map(([month, n]) => ({ month, days: n })),
  };
}

// ── تجميع كل الطبقات في خريطة أيام ──

export type LayerKind = "training" | "exam" | "holiday" | "teaching" | "test" | "remedial" | "mentoring" | "event" | "absence" | "missing";

export type DayItem = { kind: LayerKind; title: string; time?: string; detail?: string };

export type CalendarSources = {
  calendar: OrgCalendar;
  /** عطل التدرج السنوي */
  breaks?: { from: string; to: string }[];
  /** عدد حصص الجدول حسب اليوم 0..4 */
  sessionsPerWeekday?: number[];
  tests?: { date: string; title: string; time?: string; classes?: string[]; kind: "test" | "remedial" }[];
  mentoring?: { date: string; title: string; done?: boolean }[];
  /** حصص الجدول غير المدوّنة (تاريخ → عدد) */
  missing?: Record<string, number>;
};

export function buildDayMap(src: CalendarSources, from: string, to: string): Map<string, DayItem[]> {
  const map = new Map<string, DayItem[]>();
  const push = (date: string, item: DayItem) => {
    if (date < from || date > to) return;
    const l = map.get(date) || [];
    l.push(item);
    map.set(date, l);
  };
  const absent = new Map(src.calendar.absences.map((a) => [a.date, a]));
  const offDays = new Set<string>();

  for (const p of src.calendar.periods) {
    for (const d of periodDates(p)) {
      if (p.kind === "holiday") offDays.add(d);
      const kind: LayerKind = p.kind === "training" ? "training" : p.kind === "exam" ? "exam" : p.kind === "holiday" ? "holiday" : "event";
      push(d, { kind, title: p.title, time: p.time, detail: p.place });
      if (p.kind === "training" && absent.has(d)) {
        const a = absent.get(d)!;
        push(d, { kind: "absence", title: "غياب عن التكوين", detail: a.excuseSubmitted ? "قُدّم الاعتذار المكتوب" : "⚠️ لم يُقدَّم الاعتذار المكتوب بعد" });
      }
    }
  }
  for (const b of src.breaks || []) {
    for (const d of periodDates({ from: b.from, to: b.to, days: "all" })) {
      offDays.add(d);
      if (!(map.get(d) || []).some((x) => x.kind === "holiday")) push(d, { kind: "holiday", title: "عطلة (من التدرج)" });
    }
  }
  if (src.sessionsPerWeekday) {
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const w = weekday(d);
      const n = w <= 4 ? src.sessionsPerWeekday[w] || 0 : 0;
      if (n && !offDays.has(d)) push(d, { kind: "teaching", title: `${n} حصص في الجدول` });
    }
  }
  for (const t of src.tests || []) {
    push(t.date, { kind: t.kind, title: t.title, time: t.time, detail: t.classes?.length ? t.classes.join("، ") : undefined });
  }
  for (const m of src.mentoring || []) push(m.date, { kind: "mentoring", title: m.title, detail: m.done ? "منجزة" : "مبرمجة" });
  for (const e of src.calendar.events) push(e.date, { kind: "event", title: e.title, time: e.time, detail: e.note });
  for (const [d, n] of Object.entries(src.missing || {})) if (n) push(d, { kind: "missing", title: `${n} حصة غير مدوّنة في الدفتر` });
  return map;
}

export type Conflict = { date: string; text: string };

/** تعارضات آلية: تكوين مع حصص، فرض في عطلة أو يوم تكوين، مرافقة يوم جمعة/عطلة... */
export function findConflicts(map: Map<string, DayItem[]>): Conflict[] {
  const out: Conflict[] = [];
  for (const [date, items] of [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const has = (k: LayerKind) => items.some((i) => i.kind === k);
    const teaching = items.find((i) => i.kind === "teaching");
    if (has("training") && teaching) out.push({ date, text: `يوم تكوين وعندك ${teaching.title.replace(" في الجدول", "")}: رتّب التعويض مع الإدارة` });
    if (has("exam") && teaching) out.push({ date, text: "امتحان نهاية التكوين يوم دراسة" });
    for (const k of ["test", "remedial", "mentoring"] as LayerKind[]) {
      const it = items.find((i) => i.kind === k);
      if (!it) continue;
      if (has("holiday")) out.push({ date, text: `«${it.title}» في يوم عطلة` });
      else if (has("training")) out.push({ date, text: `«${it.title}» في يوم تكوين` });
      else if (weekday(date) === 5) out.push({ date, text: `«${it.title}» يوم جمعة` });
    }
    if (items.some((i) => i.kind === "absence" && i.detail?.startsWith("⚠️"))) out.push({ date, text: "غياب عن التكوين دون اعتذار مكتوب" });
  }
  return out;
}

/** أشهر السنة الدراسية: سبتمبر → جويلية */
export function schoolYearMonths(startYear: number): string[] {
  return [9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7].map((m) => `${m >= 9 ? startYear : startYear + 1}-${String(m).padStart(2, "0")}`);
}

export function schoolYearOf(today: string): number {
  const [y, m] = today.split("-").map(Number);
  return m >= 8 ? y : y - 1;
}

/** خلايا شهر يبدأ بالسبت كما في الرزنامة الرسمية (null = خانة فارغة) */
export function monthGrid(month: string): (string | null)[] {
  const [y, m] = month.split("-").map(Number);
  const first = `${month}-01`;
  const lead = (weekday(first) + 1) % 7; // السبت = 0
  const days = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

const KINDS_P: PeriodKind[] = ["training", "holiday", "exam", "other"];
const KINDS_E: EventKind[] = ["meeting", "exam", "deadline", "personal", "training"];
const DAYS_P: PeriodDays[] = ["no-friday", "saturday", "all", "school"];
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export function sanitizeCalendar(raw: unknown, now = new Date().toISOString()): OrgCalendar | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []).filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
  const periods: CalPeriod[] = arr(r.periods)
    .slice(0, 80)
    .filter((p) => isValidYmd(p.from) && isValidYmd(p.to) && str(p.title, 120))
    .map((p, i) => {
      const from = p.from as string;
      const to = p.to as string;
      const hours = Number(p.hoursPerDay);
      return {
        id: str(p.id, 40) || `p${i}_${from}`,
        title: str(p.title, 120),
        kind: KINDS_P.includes(p.kind as PeriodKind) ? (p.kind as PeriodKind) : "other",
        from: from <= to ? from : to,
        to: from <= to ? to : from,
        days: DAYS_P.includes(p.days as PeriodDays) ? (p.days as PeriodDays) : "all",
        ...(hours > 0 && hours <= 12 ? { hoursPerDay: hours } : {}),
        ...(str(p.time, 20) ? { time: str(p.time, 20) } : {}),
        ...(str(p.place, 160) ? { place: str(p.place, 160) } : {}),
        ...(str(p.note, 300) ? { note: str(p.note, 300) } : {}),
      };
    });
  const events: CalEvent[] = arr(r.events)
    .slice(0, 300)
    .filter((e) => isValidYmd(e.date) && str(e.title, 120))
    .map((e, i) => ({
      id: str(e.id, 40) || `e${i}_${e.date}`,
      date: e.date as string,
      title: str(e.title, 120),
      kind: KINDS_E.includes(e.kind as EventKind) ? (e.kind as EventKind) : "personal",
      ...(str(e.time, 20) ? { time: str(e.time, 20) } : {}),
      ...(str(e.note, 300) ? { note: str(e.note, 300) } : {}),
    }));
  const seen = new Set<string>();
  const absences: CalAbsence[] = arr(r.absences)
    .slice(0, 100)
    .filter((a) => isValidYmd(a.date) && !seen.has(a.date as string) && (seen.add(a.date as string), true))
    .map((a) => ({
      date: a.date as string,
      ...(str(a.reason, 200) ? { reason: str(a.reason, 200) } : {}),
      ...(a.excuseSubmitted === true ? { excuseSubmitted: true } : {}),
    }));
  return { periods, events, absences, updatedAt: now };
}

/** فترات العطل والتكوين كأيام بلا تدريس (لفحص الحصص الناقصة) */
export function noTeachingBreaks(cal: OrgCalendar | null | undefined): { from: string; to: string }[] {
  if (!cal) return [];
  const out: { from: string; to: string }[] = [];
  for (const p of cal.periods) {
    if (p.kind === "holiday") out.push({ from: p.from, to: p.to });
    else if (p.kind === "training" || p.kind === "exam") for (const d of periodDates(p)) if (weekday(d) <= 4) out.push({ from: d, to: d });
  }
  return out;
}
