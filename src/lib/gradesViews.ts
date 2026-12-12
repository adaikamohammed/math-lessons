// عدّاد اطلاع الأولياء على كشف النقاط: لكل فوج وفصل، بلا أسماء.
// نحفظ لكل تلميذ بصمات مختصرة للأجهزة التي اطّلعت (لا يُعاد عدّ نفس الجهاز)،
// وعدّاداً يومياً. البنية كائنات بمفاتيح حتى يدمجها الحفظ المتزامن دون ضياع.
import { createHash } from "crypto";
import type { LessonsData } from "./types";

export type ViewSource = "web" | "app";

export type ClassViews = {
  /** studentId → (بصمة الجهاز → تاريخ أول اطلاع) */
  seen: Record<string, Record<string, string>>;
  /** التاريخ → المصدر → { views: عدد الاطلاعات الجديدة } */
  daily: Record<string, Partial<Record<ViewSource, { views: number }>>>;
};

export type GradesViewsState = Record<string, ClassViews>;

/** حدّ الأجهزة المحفوظة لكل تلميذ (يكفي للعدّ ويمنع تضخم البيانات) */
export const MAX_DEVICES_PER_STUDENT = 5;

const norm = (c?: string) => (c || "").replace(/\s+/g, "").trim();

export const viewKey = (trimester: number, className: string) => `${trimester}|${norm(className)}`;

/** بصمة غير قابلة للعكس لمعرّف الجهاز (أو لعنوان الشبكة والمتصفح إن غاب المعرّف) */
export function deviceHash(raw: string, salt = ""): string {
  return createHash("sha256").update(`gv|${salt}|${raw}`).digest("base64url").slice(0, 12);
}

/** معرّف جهاز مقبول من المتصفح (dev_xxxx) أو null */
export function cleanDeviceId(v: unknown): string | null {
  return typeof v === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(v) ? v : null;
}

/** يسجل اطلاعاً. يعيد true إن كان جديداً (جهاز لم يطّلع على كشف هذا التلميذ في هذا الفصل) */
export function recordView(
  data: LessonsData,
  v: { trimester: number; className: string; studentId: string; device: string; source: ViewSource; now?: Date }
): boolean {
  const day = (v.now ?? new Date()).toISOString().slice(0, 10);
  const all = (data.gradesViews ??= {});
  const cls = (all[viewKey(v.trimester, v.className)] ??= { seen: {}, daily: {} });
  cls.seen ??= {};
  cls.daily ??= {};
  const devices = (cls.seen[v.studentId] ??= {});
  if (devices[v.device]) return false;
  if (Object.keys(devices).length >= MAX_DEVICES_PER_STUDENT) return false;
  devices[v.device] = day;
  const d = (cls.daily[day] ??= {});
  const s = (d[v.source] ??= { views: 0 });
  s.views += 1;
  return true;
}

export type ClassViewSummary = {
  className: string;
  totalStudents: number; // تلاميذ الفوج في القائمة
  students: number; // تلاميذ اطّلع وليّهم مرة على الأقل
  devices: number; // أجهزة مختلفة
  pct: number; // students / totalStudents
  web: number;
  app: number;
};

export type ViewsSummary = {
  trimester: number;
  classes: ClassViewSummary[];
  total: ClassViewSummary;
  /** آخر الأيام: التاريخ → عدد الاطلاعات الجديدة */
  days: { date: string; views: number }[];
};

/** ملخص الاطلاع لفصل: لكل فوج ومجموع الأفواج، مع سلسلة الأيام */
export function summarizeViews(
  state: GradesViewsState | undefined,
  trimester: number,
  classSizes: Record<string, number>,
  lastDays = 14,
  now = new Date()
): ViewsSummary {
  const names = new Set(Object.keys(classSizes).map(norm));
  for (const key of Object.keys(state || {})) {
    const [t, c] = key.split("|");
    if (Number(t) === trimester && c) names.add(c);
  }
  const perDay = new Map<string, number>();
  const allDevices = new Set<string>();

  const classes = [...names]
    .sort((a, b) => a.localeCompare(b, "ar"))
    .map((className): ClassViewSummary => {
      const cv = state?.[viewKey(trimester, className)];
      const seen = cv?.seen || {};
      const devices = new Set<string>();
      let students = 0;
      for (const devs of Object.values(seen)) {
        const ids = Object.keys(devs || {});
        if (ids.length) students++;
        ids.forEach((d) => {
          devices.add(d);
          allDevices.add(d);
        });
      }
      let web = 0;
      let app = 0;
      for (const [date, src] of Object.entries(cv?.daily || {})) {
        const w = src?.web?.views || 0;
        const a = src?.app?.views || 0;
        web += w;
        app += a;
        perDay.set(date, (perDay.get(date) || 0) + w + a);
      }
      const totalStudents = classSizes[className] || 0;
      return {
        className,
        totalStudents,
        students,
        devices: devices.size,
        pct: totalStudents ? Math.round((students / totalStudents) * 100) : 0,
        web,
        app,
      };
    });

  const sum = (k: "totalStudents" | "students" | "web" | "app") => classes.reduce((a, c) => a + c[k], 0);
  const totalStudents = sum("totalStudents");
  const students = sum("students");
  const total: ClassViewSummary = {
    className: "كل الأفواج",
    totalStudents,
    students,
    devices: allDevices.size,
    pct: totalStudents ? Math.round((students / totalStudents) * 100) : 0,
    web: sum("web"),
    app: sum("app"),
  };

  const days: { date: string; views: number }[] = [];
  for (let i = lastDays - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
    days.push({ date: d, views: perDay.get(d) || 0 });
  }
  return { trimester, classes, total, days };
}
