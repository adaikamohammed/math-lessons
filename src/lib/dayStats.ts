// إحصائيات يومية دقيقة وغير تراكمية: كل يوم سجل مستقل بتوقيت الجزائر.
// الجهاز الفريد في اليوم = عدد مفاتيح devices لذلك اليوم فقط.
import type { DayStatsV2, SiteAnalyticsData, VisitorDeviceType } from "./types";

export const DAY_TIMEZONE = "Africa/Algiers";
export const DAYS_KEPT = 365;
const MAX_DEVICES_PER_DAY = 3000;
const MAX_PAGES_PER_DAY = 150;
const MAX_PAGES_PER_DEVICE = 40;
const MAX_FLOWS_PER_DAY = 200;

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: DAY_TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const hourFmt = new Intl.DateTimeFormat("en-GB", { timeZone: DAY_TIMEZONE, hour: "2-digit", hourCycle: "h23" });

/** تاريخ اليوم YYYY-MM-DD بتوقيت الجزائر */
export function dayKey(d: Date): string {
  return dayFmt.format(d);
}

/** ساعة اليوم 0..23 بتوقيت الجزائر */
export function algiersHour(d: Date): number {
  return parseInt(hourFmt.format(d), 10) % 24;
}

/** يطبّع المسار: بلا استعلام ولا شرطة أخيرة؛ المسارات الغريبة تصبح /other؛ لوحة الإدارة تُستثنى (null). */
export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let p = raw.split("?")[0].split("#")[0].trim();
  if (!p.startsWith("/")) return null;
  if (p.length > 1) p = p.replace(/\/+$/, "");
  if (p === "/admin" || p.startsWith("/admin/")) return null;
  if (p.length > 80 || !/^\/[A-Za-z0-9/_\-.%]*$/.test(p)) return "/other";
  return p;
}

export function emptyDay(date: string): DayStatsV2 {
  return { date, sessions: 0, pageViews: 0, devices: {}, pages: {}, flow: {} };
}

export type DayEvent = {
  type: "visit" | "lesson_view" | "feature_view" | "page_view";
  visitorId: string;
  path?: unknown;
  from?: unknown;
  isNewVisitor?: boolean;
  deviceType: VisitorDeviceType;
  os?: string;
  browser?: string;
  now: Date;
};

/** يسجّل الحدث في سجل يومه (يعدّل siteAnalytics مباشرة) ويقصّ الأيام الأقدم من سنة. */
export function recordDayEvent(analytics: SiteAnalyticsData, ev: DayEvent): void {
  const days = (analytics.daysV2 = analytics.daysV2 || {});
  const key = dayKey(ev.now);
  const isNewDay = !days[key];
  const day = (days[key] = days[key] || emptyDay(key));
  if (isNewDay) {
    if (!analytics.daysV2Since) analytics.daysV2Since = key;
    const cutoffKey = dayKey(new Date(ev.now.getTime() - DAYS_KEPT * 86400000));
    for (const k of Object.keys(days)) if (k < cutoffKey) delete days[k];
  }
  day.sessions = day.sessions || 0;

  let dev = day.devices[ev.visitorId];
  if (!dev) {
    if (Object.keys(day.devices).length >= MAX_DEVICES_PER_DAY) return; // حماية الحجم
    // التفصيل (النظام/المتصفح/الساعة) يُخزَّن داخل الجهاز نفسه ثم يُشتق عند القراءة،
    // فلا يتضخم العدّ عند تزامن حدثين لنفس الجهاز (دمج العدّادات كان يجمعهما مرتين)
    dev = day.devices[ev.visitorId] = { v: 0, t: ev.deviceType, n: 0, p: {}, o: ev.os, b: ev.browser, h: algiersHour(ev.now) };
  }
  if (ev.isNewVisitor) dev.n = 1;
  if (ev.type === "visit") {
    dev.v += 1;
    day.sessions += 1;
  }
  if (ev.type !== "page_view") return;

  const path = normalizePath(ev.path);
  if (!path) return;
  day.pageViews += 1;
  const page = day.pages[path] || (Object.keys(day.pages).length < MAX_PAGES_PER_DAY ? (day.pages[path] = { views: 0 }) : null);
  if (!page) return;
  page.views += 1;
  if (!dev.p[path] && Object.keys(dev.p).length < MAX_PAGES_PER_DEVICE) dev.p[path] = 1; // الأجهزة الفريدة تُشتق من p
  const from = normalizePath(ev.from);
  if (from && from !== path) {
    const fk = `${from}→${path}`;
    if (day.flow[fk] || Object.keys(day.flow).length < MAX_FLOWS_PER_DAY) day.flow[fk] = (day.flow[fk] || 0) + 1;
  }
}

/** أجهزة فريدة لأول ظهور في كل ساعة (مشتقة من الأجهزة؛ وللسجلات الأولى القديمة من العدّاد). */
export function deriveHours(day: DayStatsV2 | undefined): number[] {
  const out = Array(24).fill(0) as number[];
  if (!day) return out;
  const devs = Object.values(day.devices);
  if (devs.some((d) => typeof d.h === "number")) {
    for (const d of devs) if (typeof d.h === "number") out[d.h] += 1;
  } else {
    for (const [h, c] of Object.entries(day.hours || {})) out[Number(h)] = c;
  }
  return out;
}

function countBy(day: DayStatsV2 | undefined, pick: (d: DayStatsV2["devices"][string]) => string | undefined, legacy?: Record<string, number>) {
  const out: Record<string, number> = {};
  const devs = Object.values(day?.devices || {});
  if (devs.some((d) => pick(d))) {
    for (const d of devs) { const k = pick(d); if (k) out[k] = (out[k] || 0) + 1; }
    return out;
  }
  return { ...(legacy || {}) };
}

/** ملخص يوم: يُستخدم في الواجهة والتصدير. */
export function summarizeDay(day: DayStatsV2 | undefined) {
  if (!day) return { uniqueDevices: 0, newDevices: 0, returningDevices: 0, sessions: 0, pageViews: 0, peakHour: null as number | null };
  const devs = Object.values(day.devices);
  const newDevices = devs.filter((d) => d.n).length;
  let peakHour: number | null = null;
  let max = 0;
  deriveHours(day).forEach((c, h) => { if (c > max) { max = c; peakHour = h; } });
  return { uniqueDevices: devs.length, newDevices, returningDevices: devs.length - newDevices, sessions: day.sessions, pageViews: day.pageViews, peakHour };
}

export type DaysReport = {
  since: string | null;
  days: { date: string; uniqueDevices: number; newDevices: number; returningDevices: number; sessions: number; pageViews: number; hours: number[] }[];
  selected: {
    date: string;
    summary: ReturnType<typeof summarizeDay>;
    hours: number[]; // 24 قيمة
    pages: { path: string; views: number; devices: number }[];
    flows: { from: string; to: string; count: number }[];
    deviceTypes: { mobile: number; desktop: number; tablet: number };
    os: Record<string, number>;
    browsers: Record<string, number>;
  };
};

/** يبني تقرير آخر n يوماً (الأقدم أولاً) مع تفصيل اليوم المختار. */
export function buildDaysReport(analytics: SiteAnalyticsData | null | undefined, now: Date, n: number, selectedDate?: string): DaysReport {
  const days = analytics?.daysV2 || {};
  const count = Math.max(1, Math.min(n, DAYS_KEPT));
  const list: DaysReport["days"] = [];
  for (let i = count - 1; i >= 0; i--) {
    const date = dayKey(new Date(now.getTime() - i * 86400000));
    const s = summarizeDay(days[date]);
    list.push({ date, uniqueDevices: s.uniqueDevices, newDevices: s.newDevices, returningDevices: s.returningDevices, sessions: s.sessions, pageViews: s.pageViews, hours: deriveHours(days[date]) });
  }
  const sel = selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ? selectedDate : list[list.length - 1].date;
  const day = days[sel];
  const hours = deriveHours(day);
  const pageDevices: Record<string, number> = {};
  for (const d of Object.values(day?.devices || {})) for (const p of Object.keys(d.p)) pageDevices[p] = (pageDevices[p] || 0) + 1;
  const pages = Object.entries(day?.pages || {})
    .map(([path, p]) => ({ path, views: p.views, devices: pageDevices[path] || 0 }))
    .sort((a, b) => b.devices - a.devices || b.views - a.views);
  const flows = Object.entries(day?.flow || {})
    .map(([k, c]) => { const [from, to] = k.split("→"); return { from, to, count: c }; })
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
  const deviceTypes = { mobile: 0, desktop: 0, tablet: 0 };
  for (const d of Object.values(day?.devices || {})) deviceTypes[d.t] = (deviceTypes[d.t] || 0) + 1;
  return {
    since: analytics?.daysV2Since || null,
    days: list,
    selected: { date: sel, summary: summarizeDay(day), hours, pages, flows, deviceTypes, os: countBy(day, (d) => d.o, day?.os), browsers: countBy(day, (d) => d.b, day?.browsers) },
  };
}
