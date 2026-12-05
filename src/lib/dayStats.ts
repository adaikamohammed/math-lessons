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
  return { date, sessions: 0, pageViews: 0, devices: {}, pages: {}, hours: {}, flow: {}, os: {}, browsers: {} };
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
    dev = day.devices[ev.visitorId] = { v: 0, t: ev.deviceType, n: 0, p: {} };
    if (ev.os) day.os[ev.os] = (day.os[ev.os] || 0) + 1;
    if (ev.browser) day.browsers[ev.browser] = (day.browsers[ev.browser] || 0) + 1;
    const hk = String(algiersHour(ev.now));
    day.hours[hk] = (day.hours[hk] || 0) + 1; // أجهزة فريدة لأول ظهور في هذه الساعة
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
  const page = day.pages[path] || (Object.keys(day.pages).length < MAX_PAGES_PER_DAY ? (day.pages[path] = { views: 0, devices: 0 }) : null);
  if (!page) return;
  page.views += 1;
  if (!dev.p[path] && Object.keys(dev.p).length < MAX_PAGES_PER_DEVICE) {
    dev.p[path] = 1;
    page.devices += 1; // أجهزة فريدة زارت هذه الصفحة اليوم
  }
  const from = normalizePath(ev.from);
  if (from && from !== path) {
    const fk = `${from}→${path}`;
    if (day.flow[fk] || Object.keys(day.flow).length < MAX_FLOWS_PER_DAY) day.flow[fk] = (day.flow[fk] || 0) + 1;
  }
}

/** ملخص يوم: يُستخدم في الواجهة والتصدير. */
export function summarizeDay(day: DayStatsV2 | undefined) {
  if (!day) return { uniqueDevices: 0, newDevices: 0, returningDevices: 0, sessions: 0, pageViews: 0, peakHour: null as number | null };
  const devs = Object.values(day.devices);
  const newDevices = devs.filter((d) => d.n).length;
  let peakHour: number | null = null;
  let max = 0;
  for (const [h, c] of Object.entries(day.hours)) if (c > max) { max = c; peakHour = Number(h); }
  return { uniqueDevices: devs.length, newDevices, returningDevices: devs.length - newDevices, sessions: day.sessions, pageViews: day.pageViews, peakHour };
}
