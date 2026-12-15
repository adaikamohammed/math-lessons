// إعلانات الأولياء: مواعيد الفروض والاختبارات، حصص المعالجة، وغيرها.
// الإعلان ذو الموعد يختفي تلقائياً عن الزوار بعد يوم الموعد.
import type { Announcement, AnnouncementCategory } from "./types";

export const CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  test: "📝 موعد فرض / اختبار",
  remedial: "🩹 حصة معالجة",
  absence: "⚠️ تنبيه غياب",
  urgent: "🚨 عاجل",
  lesson: "📚 دروس وواجبات",
  update: "🔔 تحديث",
  general: "📢 عام",
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as AnnouncementCategory[];

export const isCategory = (x: unknown): x is AnnouncementCategory => typeof x === "string" && x in CATEGORY_LABELS;

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^\d{1,2}:\d{2}$/;
const CLASS = /^\d\s*م\s*\d$/;

/** حقول الموعد والأفواج من طلب الأستاذ (null = احذف الحقل، undefined = لا تغيير) */
export function eventFields(body: Record<string, unknown>): Partial<Pick<Announcement, "eventDate" | "eventTime" | "classes">> & { clear: string[] } {
  const out: Partial<Pick<Announcement, "eventDate" | "eventTime" | "classes">> & { clear: string[] } = { clear: [] };
  if ("eventDate" in body) {
    if (typeof body.eventDate === "string" && YMD.test(body.eventDate)) out.eventDate = body.eventDate;
    else out.clear.push("eventDate");
  }
  if ("eventTime" in body) {
    if (typeof body.eventTime === "string" && HM.test(body.eventTime.trim())) out.eventTime = body.eventTime.trim().padStart(5, "0");
    else out.clear.push("eventTime");
  }
  if ("classes" in body) {
    const list = Array.isArray(body.classes)
      ? [...new Set(body.classes.filter((c): c is string => typeof c === "string").map((c) => c.replace(/\s+/g, "")).filter((c) => CLASS.test(c)))].slice(0, 8)
      : [];
    if (list.length) out.classes = list;
    else out.clear.push("classes");
  }
  return out;
}

export function applyEventFields<T extends Announcement>(a: T, body: Record<string, unknown>): T {
  const { clear, ...set } = eventFields(body);
  const next = { ...a, ...set } as T;
  for (const k of clear) delete (next as Record<string, unknown>)[k];
  return next;
}

/** ظاهر للزوار: مفعّل، وموعده (إن وُجد) لم يمض */
export function isPublicVisible(a: Announcement, today: string): boolean {
  if (a.active === false) return false;
  return !a.eventDate || a.eventDate >= today;
}

/** ترتيب العرض: المثبت، ثم المواعيد القادمة الأقرب، ثم الأحدث */
export function sortAnnouncements(list: Announcement[], today: string): Announcement[] {
  const upcoming = (a: Announcement) => (a.eventDate && a.eventDate >= today ? a.eventDate : null);
  return [...list].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    const ua = upcoming(a);
    const ub = upcoming(b);
    if (ua && ub && ua !== ub) return ua.localeCompare(ub);
    if (!!ua !== !!ub) return ua ? -1 : 1;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });
}

const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const MONTHS = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export function longDate(s: string): string {
  const d = parse(s);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** «اليوم»، «غداً»، «بعد 3 أيام»، «مضى» */
export function countdown(eventDate: string, today: string): string {
  const n = Math.round((parse(eventDate).getTime() - parse(today).getTime()) / 86400000);
  if (n < 0) return "مضى";
  if (n === 0) return "اليوم";
  if (n === 1) return "غداً";
  if (n === 2) return "بعد يومين";
  if (n <= 10) return `بعد ${n} أيام`;
  return `بعد ${n} يوماً`;
}

/** سطر الموعد كما يظهر للأولياء */
export function eventLine(a: Pick<Announcement, "eventDate" | "eventTime">, today: string): string | null {
  if (!a.eventDate) return null;
  return `${longDate(a.eventDate)}${a.eventTime ? ` • ${a.eventTime}` : ""} — ${countdown(a.eventDate, today)}`;
}

export const classesText = (classes?: string[]) => (classes?.length ? classes.join(" و ") : "كل الأفواج");

/** «الفوج 1م1» أو «الأفواج 1م1 و 1م2» أو «كل الأفواج» */
const whom = (classes: string[]) => (classes.length === 1 ? `الفوج ${classes[0]}` : classes.length ? `الأفواج ${classesText(classes)}` : "كل الأفواج");

/** نص جاهز لإعلان فرض أو اختبار */
export function testTemplate(p: { kind: "فرض" | "اختبار"; classes: string[]; date: string; time?: string; topics?: string }) {
  const title = `${p.kind === "فرض" ? "الفرض المحروس" : "الاختبار"} في الرياضيات — ${classesText(p.classes)}`;
  const content = [
    `نعلم أولياء وتلاميذ ${whom(p.classes)} أن ${p.kind === "فرض" ? "الفرض المحروس" : "الاختبار"} في مادة الرياضيات سيُجرى يوم ${longDate(p.date)}${p.time ? ` على الساعة ${p.time}` : ""} بإذن الله.`,
    p.topics?.trim() ? `يشمل: ${p.topics.trim()}.` : "",
    "يُرجى المراجعة الجيدة وإحضار الأدوات الهندسية والآلة الحاسبة.",
  ]
    .filter(Boolean)
    .join("\n");
  return { title, content };
}

/** نص جاهز لإعلان حصة معالجة */
export function remedialTemplate(p: { classes: string[]; date: string; time?: string; topic?: string; weekly?: boolean }) {
  const title = `حصة معالجة بيداغوجية — ${classesText(p.classes)}`;
  const when = p.weekly ? `كل ${DAYS[parse(p.date).getDay()]}` : `يوم ${longDate(p.date)}`;
  const content = [
    `تُنظَّم حصة معالجة في الرياضيات ${when}${p.time ? ` على الساعة ${p.time}` : ""} لتلاميذ ${whom(p.classes)}.`,
    p.topic?.trim() ? `الموضوع: ${p.topic.trim()}.` : "",
    "الحضور مهم للتلاميذ الذين يجدون صعوبة؛ نرجو من الأولياء الحرص على ذلك.",
  ]
    .filter(Boolean)
    .join("\n");
  return { title, content };
}

/** إشعار مختصر لتطبيق الهاتف يرافق إعلان الفرض/المعالجة (بلا أسماء تلاميذ) */
export function noticePush(p: { kind: "فرض" | "اختبار" | "معالجة"; classes: string[]; date: string; time?: string; weekly?: boolean }): {
  title: string;
  body: string;
  audience: "all" | "level-1" | "level-2";
} {
  const lv = new Set(p.classes.map((c) => c.replace(/\s+/g, "").charAt(0)));
  const audience = lv.size === 1 && lv.has("1") ? "level-1" : lv.size === 1 && lv.has("2") ? "level-2" : "all";
  const at = p.time ? ` على الساعة ${p.time}` : "";
  if (p.kind === "معالجة") {
    const when = p.weekly ? `كل ${longDate(p.date).split(" ")[0]}` : `يوم ${longDate(p.date)}`;
    return { title: "🩹 حصة معالجة في الرياضيات", body: `حصة معالجة لـ${whom(p.classes)} ${when}${at}. الحضور مفيد جداً.`.slice(0, 180), audience };
  }
  return {
    title: `📝 موعد ${p.kind} الرياضيات`,
    body: `${p.kind} الرياضيات لـ${whom(p.classes)} يوم ${longDate(p.date)}${at}. التفاصيل ومحاور المراجعة في الإعلانات.`.slice(0, 180),
    audience,
  };
}
