import { describe, expect, it } from "vitest";
import { buildDaysReport, dayKey, algiersHour, normalizePath, recordDayEvent, summarizeDay } from "../src/lib/dayStats";
import type { SiteAnalyticsData } from "../src/lib/types";

const mk = (): SiteAnalyticsData => ({ totalVisits: 0 });
const at = (iso: string) => new Date(iso);

describe("dayStats", () => {
  it("اليوم بتوقيت الجزائر (UTC+1) لا UTC", () => {
    expect(dayKey(at("2026-12-05T23:30:00Z"))).toBe("2026-12-06");
    expect(algiersHour(at("2026-12-05T23:30:00Z"))).toBe(0);
    expect(dayKey(at("2026-12-05T10:00:00Z"))).toBe("2026-12-05");
  });

  it("تطبيع المسارات", () => {
    expect(normalizePath("/year/1/?x=1#a")).toBe("/year/1");
    expect(normalizePath("/admin/stats")).toBeNull();
    expect(normalizePath("https://evil")).toBeNull();
    expect(normalizePath("/a b<script>")).toBe("/other");
    expect(normalizePath("/")).toBe("/");
  });

  it("الأجهزة الفريدة منفصلة لكل يوم (لا تراكم)", () => {
    const a = mk();
    const base = { deviceType: "mobile" as const, type: "visit" as const };
    recordDayEvent(a, { ...base, visitorId: "d1", now: at("2026-12-05T10:00:00Z") });
    recordDayEvent(a, { ...base, visitorId: "d2", now: at("2026-12-05T11:00:00Z") });
    recordDayEvent(a, { ...base, visitorId: "d1", now: at("2026-12-06T10:00:00Z") });
    expect(summarizeDay(a.daysV2!["2026-12-05"]).uniqueDevices).toBe(2);
    expect(summarizeDay(a.daysV2!["2026-12-06"]).uniqueDevices).toBe(1);
    expect(a.daysV2Since).toBe("2026-12-05");
  });

  it("الصفحات والتنقل وأجهزة فريدة لكل صفحة", () => {
    const a = mk();
    const e = { deviceType: "mobile" as const, type: "page_view" as const, now: at("2026-12-05T10:00:00Z") };
    recordDayEvent(a, { ...e, visitorId: "d1", path: "/year/1", from: "/" });
    recordDayEvent(a, { ...e, visitorId: "d1", path: "/year/1", from: "/lesson/x" });
    recordDayEvent(a, { ...e, visitorId: "d2", path: "/year/1", from: "/" });
    const d = a.daysV2!["2026-12-05"];
    expect(d.pages["/year/1"].views).toBe(3);
    expect(buildDaysReport(a, at("2026-12-05T12:00:00Z"), 1).selected.pages[0]).toEqual({ path: "/year/1", views: 3, devices: 2 });
    expect(d.flow["/→/year/1"]).toBe(2);
    expect(d.pageViews).toBe(3);
  });

  it("لا تُسجَّل صفحات الإدارة، وجديد/عائد", () => {
    const a = mk();
    const e = { deviceType: "desktop" as const, type: "page_view" as const, now: at("2026-12-05T10:00:00Z") };
    recordDayEvent(a, { ...e, visitorId: "d1", path: "/admin", isNewVisitor: true });
    recordDayEvent(a, { ...e, visitorId: "d2", path: "/" });
    const d = a.daysV2!["2026-12-05"];
    expect(d.pageViews).toBe(1);
    const s = summarizeDay(d);
    expect(s.newDevices).toBe(1);
    expect(s.returningDevices).toBe(1);
  });

  it("يُقصّ ما هو أقدم من سنة", () => {
    const a = mk();
    const e = { deviceType: "mobile" as const, type: "visit" as const, visitorId: "d" };
    recordDayEvent(a, { ...e, now: at("2025-01-01T10:00:00Z") });
    recordDayEvent(a, { ...e, now: at("2026-12-05T10:00:00Z") });
    expect(Object.keys(a.daysV2!)).toEqual(["2026-12-05"]);
  });
});


describe("buildDaysReport", () => {
  it("يبني أياماً متتالية وتفصيل اليوم المختار بلا تراكم", () => {
    const a = mk();
    const e = { deviceType: "mobile" as const, type: "page_view" as const };
    recordDayEvent(a, { ...e, visitorId: "d1", path: "/year/1", from: "/", now: at("2026-12-04T10:00:00Z") });
    recordDayEvent(a, { ...e, visitorId: "d1", path: "/", now: at("2026-12-05T10:00:00Z") });
    recordDayEvent(a, { ...e, visitorId: "d2", path: "/", now: at("2026-12-05T11:00:00Z") });
    const r = buildDaysReport(a, at("2026-12-05T12:00:00Z"), 3);
    expect(r.days.map((d) => d.date)).toEqual(["2026-12-03", "2026-12-04", "2026-12-05"]);
    expect(r.days.map((d) => d.uniqueDevices)).toEqual([0, 1, 2]);
    expect(r.selected.date).toBe("2026-12-05");
    expect(r.selected.pages[0]).toEqual({ path: "/", views: 2, devices: 2 });
    expect(r.selected.hours).toHaveLength(24);
    const r2 = buildDaysReport(a, at("2026-12-05T12:00:00Z"), 3, "2026-12-04");
    expect(r2.selected.flows[0]).toEqual({ from: "/", to: "/year/1", count: 1 });
  });
});

describe("اشتقاق التفصيل (لا تضخم عند التزامن)", () => {
  it("النظام والساعة تُحسب من الأجهزة لا من عدّادات قابلة للتضخم", () => {
    const a = mk();
    const e = { deviceType: "desktop" as const, type: "visit" as const, os: "Linux", browser: "Chrome", now: at("2026-12-05T08:10:00Z") };
    recordDayEvent(a, { ...e, visitorId: "x" });
    recordDayEvent(a, { ...e, visitorId: "x", type: "page_view", path: "/" });
    const r = buildDaysReport(a, at("2026-12-05T12:00:00Z"), 1);
    expect(r.selected.os).toEqual({ Linux: 1 });
    expect(r.selected.hours[9]).toBe(1);
    expect(r.days[0].uniqueDevices).toBe(1);
  });
});
