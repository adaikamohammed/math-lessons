import { describe, expect, it } from "vitest";
import { applyEventFields, countdown, eventLine, isCategory, isPublicVisible, remedialTemplate, sortAnnouncements, testTemplate } from "../src/lib/announcements";

const a = (id: string, extra: object = {}) => ({ id, title: id, content: "", category: "general", date: "", createdAt: "2026-12-01T10:00:00Z", ...extra }) as any;

describe("announcements", () => {
  it("event announcements hide the day after the event", () => {
    expect(isPublicVisible(a("x", { eventDate: "2026-12-20" }), "2026-12-20")).toBe(true);
    expect(isPublicVisible(a("x", { eventDate: "2026-12-20" }), "2026-12-21")).toBe(false);
    expect(isPublicVisible(a("x", { active: false }), "2026-12-01")).toBe(false);
    expect(isPublicVisible(a("x"), "2030-01-01")).toBe(true);
  });

  it("sorts pinned, then nearest upcoming event, then newest", () => {
    const list = [
      a("old", { createdAt: "2026-11-01T00:00:00Z" }),
      a("far", { eventDate: "2027-01-10" }),
      a("near", { eventDate: "2026-12-17" }),
      a("pin", { pinned: true, createdAt: "2026-10-01T00:00:00Z" }),
      a("new", { createdAt: "2026-12-14T00:00:00Z" }),
    ];
    expect(sortAnnouncements(list, "2026-12-15").map((x) => x.id)).toEqual(["pin", "near", "far", "new", "old"]);
  });

  it("countdown and event line", () => {
    expect(countdown("2026-12-15", "2026-12-15")).toBe("اليوم");
    expect(countdown("2026-12-16", "2026-12-15")).toBe("غداً");
    expect(countdown("2026-12-20", "2026-12-15")).toBe("بعد 5 أيام");
    expect(eventLine({ eventDate: "2026-12-20", eventTime: "08:00" }, "2026-12-15")).toBe("الأحد 20 ديسمبر • 08:00 — بعد 5 أيام");
  });

  it("validates event fields and clears with null", () => {
    const x = applyEventFields(a("x"), { eventDate: "2026-12-20", eventTime: "8:00", classes: ["1 م 1", "bad", "2م3", "1م1"] });
    expect(x).toMatchObject({ eventDate: "2026-12-20", eventTime: "08:00", classes: ["1م1", "2م3"] });
    const y = applyEventFields(x, { eventDate: null, classes: [] });
    expect(y.eventDate).toBeUndefined();
    expect(y.classes).toBeUndefined();
    expect(y.eventTime).toBe("08:00");
    expect(isCategory("test")).toBe(true);
    expect(isCategory("hack")).toBe(false);
  });

  it("templates", () => {
    const t = testTemplate({ kind: "فرض", classes: ["1م1", "1م2"], date: "2026-12-20", time: "08:00", topics: "الموارد 10 إلى 14" });
    expect(t.title).toBe("الفرض المحروس في الرياضيات — 1م1 و 1م2");
    expect(t.content).toContain("يوم الأحد 20 ديسمبر على الساعة 08:00");
    expect(t.content).toContain("يشمل: الموارد 10 إلى 14.");
    const r = remedialTemplate({ classes: [], date: "2026-12-14", time: "16:00", weekly: true });
    expect(r.content).toContain("كل الإثنين على الساعة 16:00 لتلاميذ كل الأفواج");
  });
});
