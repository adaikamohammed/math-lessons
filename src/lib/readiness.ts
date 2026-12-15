// جاهزية الملف: كل وثيقة في شبكة المفتش (وثيقة تقييم أستاذ للدرس والوثائق التربوية) وحالتها.
import { levelOfClass } from "./diary";
import type { InternshipNotebook } from "./internship";
import { isClassSession, textbookRows } from "./textbook";
import type { MonthlyPlan, ProgressionPlan, WeeklyDiaryEntry } from "./types";
import { checkStart, missingSessions, type Timetable } from "./timetable";
import { noTeachingBreaks, type OrgCalendar } from "./calendar";

export type ManualCheck = { done: boolean; at: string };
export type ReadinessChecks = Record<string, ManualCheck>;

export type ReadinessStatus = "ready" | "partial" | "missing" | "manual";

export type ReadinessItem = {
  id: string;
  title: string;
  group: "الوثائق التربوية" | "التربص";
  status: ReadinessStatus;
  detail: string;
  href?: string;
  /** بند لا يمكن حسابه من الموقع (ورقي): يؤشّره الأستاذ */
  manual?: boolean;
  checkedAt?: string;
};

const MANUAL: { id: string; title: string; hint: string; href?: string }[] = [
  { id: "memos", title: "المذكرات (تسلسلها)", hint: "مكتوبة باليد: أشّر عليها حين تكون محيّنة" },
  { id: "assessment", title: "دفتر التقويم / كراس التنقيط", hint: "النقاط مرصودة في الموقع؛ أشّر حين يكون الدفتر الورقي محيّناً", href: "/admin/grades" },
  { id: "training", title: "دفتر التكوين", hint: "الندوات والأيام التكوينية التي حضرتها" },
  { id: "coordination", title: "دفتر التنسيق (بين أساتذة المادة)", hint: "محاضر التنسيق مع زملاء المادة" },
];

export function sanitizeChecks(raw: unknown, now = new Date().toISOString()): ReadinessChecks | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const ids = new Set(MANUAL.map((m) => m.id));
  const out: ReadinessChecks = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!ids.has(k) || !v || typeof v !== "object") continue;
    const c = v as Record<string, unknown>;
    out[k] = { done: c.done === true, at: typeof c.at === "string" && c.at ? c.at.slice(0, 40) : now };
  }
  return out;
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const dmy = (iso?: string) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");

export function readinessItems(input: {
  entries: WeeklyDiaryEntry[];
  progression: ProgressionPlan[];
  monthlyPlans: MonthlyPlan[];
  internship: InternshipNotebook | null;
  checks: ReadinessChecks;
  today: string; // YYYY-MM-DD
  isTrainee?: boolean;
  timetable?: Timetable | null;
  calendar?: OrgCalendar | null;
}): ReadinessItem[] {
  const { entries, progression, monthlyPlans, internship, checks, today } = input;
  const teaching = entries.filter(isClassSession);
  const classes = [...new Set(teaching.map((e) => e.className))];
  const levels = [...new Set(classes.map(levelOfClass).filter((x): x is number => x !== null))].sort();
  const items: ReadinessItem[] = [];

  // جدول التوقيت
  const tt = input.timetable;
  items.push({
    id: "timetable",
    title: "جدول التوقيت",
    group: "الوثائق التربوية",
    status: tt?.slots.length ? "ready" : "missing",
    detail: tt?.slots.length ? `${tt.slots.filter((x) => x.kind !== "remedial").length} ساعة أسبوعياً` : "لم يُحفظ بعد",
    href: "/admin/diary/timetable",
  });

  // التدرج السنوي: خطة لكل مستوى يدرّسه
  const planned = levels.filter((l) => progression.some((p) => p.level === l && p.sections.some((s) => s.resources.length)));
  items.push({
    id: "annual",
    title: "التدرج السنوي",
    group: "الوثائق التربوية",
    status: !levels.length ? "missing" : planned.length === levels.length ? "ready" : planned.length ? "partial" : "missing",
    detail: levels.length ? `${planned.length} من ${levels.length} مستوى` : "لا أفواج في الدفتر الأسبوعي بعد",
    href: "/admin/diary/progression",
  });

  // المخطط الشهري: يُشتق آلياً من التدرج؛ نذكر إن عُدّل لهذا الشهر
  const month = today.slice(0, 7);
  const edited = monthlyPlans.filter((m) => m.month === month).length;
  items.push({
    id: "monthly",
    title: "التدرج الشهري",
    group: "الوثائق التربوية",
    status: planned.length ? "ready" : "missing",
    detail: planned.length ? (edited ? "مشتق من التدرج، ومعدّل لهذا الشهر" : "مشتق آلياً من التدرج السنوي") : "يحتاج التدرج السنوي أولاً",
    href: "/admin/diary/monthly",
  });

  // الدفتر اليومي: حصص الأيام السبعة الأخيرة مسجلة؟
  const recent = teaching.filter((e) => e.date <= today && daysBetween(e.date, today) <= 7);
  const last = teaching.filter((e) => e.date <= today).map((e) => e.date).sort().pop();
  const gaps = tt?.slots.length
    ? missingSessions(tt, entries, checkStart(tt, entries, today), today, [...progression.flatMap((p) => p.breaks || []), ...noTeachingBreaks(input.calendar)]).length
    : 0;
  items.push({
    id: "daily",
    title: "الدفتر اليومي",
    group: "الوثائق التربوية",
    status: recent.length && !gaps ? "ready" : last ? "partial" : "missing",
    detail: last
      ? `آخر حصة مسجلة: ${dmy(last)} — ${recent.length} حصة في آخر 7 أيام${gaps ? ` — ${gaps} حصة من الجدول غير مدوّنة` : ""}`
      : "لا حصص مسجلة",
    href: "/admin/diary/daily",
  });

  // دفتر النصوص: آلي من الأسبوعي، لكل فوج
  const counts = classes.map((c) => textbookRows(entries, c, undefined, today).length);
  const withRows = counts.filter((n) => n > 0).length;
  items.push({
    id: "textbook",
    title: "دفتر النصوص (الدروس، الوظائف، الاستجوابات، التطبيقات)",
    group: "الوثائق التربوية",
    status: !classes.length ? "missing" : withRows === classes.length ? "ready" : "partial",
    detail: classes.length ? `${classes.length} أفواج — ${counts.reduce((a, b) => a + b, 0)} سطراً` : "لا حصص بعد",
    href: "/admin/diary/textbook",
  });

  for (const m of MANUAL) {
    const c = checks[m.id];
    items.push({
      id: m.id,
      title: m.title,
      group: "الوثائق التربوية",
      status: c?.done ? "ready" : "manual",
      detail: c?.done ? `محيّن (أُشّر عليه ${dmy(c.at)})` : m.hint,
      href: m.href,
      manual: true,
      checkedAt: c?.at,
    });
  }

  if (input.isTrainee !== false) {
    const sessions = internship?.sessions || [];
    const done = sessions.filter((s) => s.done || s.date).length;
    items.push({
      id: "mentoring",
      title: "بطاقة مرافقة الأستاذ المتربص",
      group: "التربص",
      status: done >= 15 ? "ready" : done ? "partial" : "missing",
      detail: `${done} من 15 حصة`,
      href: "/admin/diary/internship",
    });
    const dated = sessions.filter((s) => s.proposedDate).length;
    items.push({
      id: "calendar",
      title: "رزنامة المرافقة",
      group: "التربص",
      status: dated >= 15 ? "ready" : dated ? "partial" : "missing",
      detail: `${dated} من 15 تاريخاً مقترحاً`,
      href: "/admin/diary/internship",
    });
    const rated = Object.keys(internship?.evaluation?.mentor || {}).length;
    const self = Object.keys(internship?.evaluation?.self || {}).length;
    items.push({
      id: "evaluation",
      title: "بطاقة تقويم أستاذ متربص",
      group: "التربص",
      status: rated >= 20 ? "ready" : rated || self ? "partial" : "missing",
      detail: `المكوّن: ${rated}/20 — التقويم الذاتي: ${self}/20`,
      href: "/admin/diary/internship",
    });
    const sem = internship?.seminars?.length || 0;
    items.push({
      id: "seminars",
      title: "الندوات الداخلية",
      group: "التربص",
      status: sem ? "ready" : "missing",
      detail: sem ? `${sem} ندوة مسجلة` : "لا ندوات مسجلة",
      href: "/admin/diary/internship",
    });
  }
  return items;
}

export function readinessScore(items: ReadinessItem[]): { ready: number; total: number } {
  return { ready: items.filter((i) => i.status === "ready").length, total: items.length };
}
