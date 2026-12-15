import { describe, expect, it } from "vitest";
import { maskList, maskStudentName, privacyOf } from "../src/lib/privacy";

describe("privacy masking", () => {
  it("keeps the given name (last) and the surname initial", () => {
    expect(maskStudentName("بن علي يوسف")).toBe("يوسف ب.");
    expect(maskStudentName("قدوري عبد الرحمان")).toBe("عبد الرحمان ق.");
    expect(maskStudentName("  سالمي   مريم ")).toBe("مريم س.");
    expect(maskStudentName("يوسف")).toBe("يوسف");
    expect(maskStudentName("")).toBe("");
  });
  it("defaults to masked; can be turned off", () => {
    expect(privacyOf(undefined)).toEqual({ maskSummons: true, maskHonors: true });
    expect(privacyOf({ maskHonors: false }).maskHonors).toBe(false);
    const l = [{ studentName: "بن علي يوسف", className: "1م1" }];
    expect(maskList(l, true)[0].studentName).toBe("يوسف ب.");
    expect(maskList(l, false)[0].studentName).toBe("بن علي يوسف");
  });
});

import { floodCheck, isExpiredWeak, FLOOD_MAX_SITEWIDE } from "../src/lib/messageTracking";

describe("message abuse guards", () => {
  const now = Date.parse("2026-12-15T10:00:00Z");
  const ago = (min: number) => new Date(now - min * 60000).toISOString();
  it("expires old weak codes a month after the reply only", () => {
    expect(isExpiredWeak({ trackingCode: "AB12", reply: { repliedAt: ago(60 * 24 * 31) } }, now)).toBe(true);
    expect(isExpiredWeak({ trackingCode: "AB12", reply: { repliedAt: ago(60 * 24 * 5) } }, now)).toBe(false);
    expect(isExpiredWeak({ trackingCode: "AB12" }, now)).toBe(false);
    expect(isExpiredWeak({ trackingCode: "M-7KQ2-9XHD", reply: { repliedAt: ago(60 * 24 * 90) } }, now)).toBe(false);
  });
  it("flags duplicates and site-wide floods", () => {
    expect(floodCheck([{ content: "سؤال  عن الفرض", createdAt: ago(30) }], "سؤال عن الفرض", now)).toBe("duplicate");
    expect(floodCheck([{ content: "سؤال عن الفرض", createdAt: ago(60 * 25) }], "سؤال عن الفرض", now)).toBe(null);
    const many = Array.from({ length: FLOOD_MAX_SITEWIDE }, (_, i) => ({ content: `m${i}`, createdAt: ago(2) }));
    expect(floodCheck(many, "جديد", now)).toBe("flood");
  });
});

import { noticePush } from "../src/lib/announcements";
describe("notice push", () => {
  it("targets the right level and stays within limits", () => {
    const a = noticePush({ kind: "فرض", classes: ["1م1", "1م3"], date: "2026-12-21", time: "10:00" });
    expect(a.audience).toBe("level-1");
    expect(a.body).toContain("الإثنين 21");
    expect(a.title.length).toBeLessThanOrEqual(60);
    expect(noticePush({ kind: "معالجة", classes: ["2م3"], date: "2026-12-21", weekly: true }).audience).toBe("level-2");
    expect(noticePush({ kind: "اختبار", classes: ["1م1", "2م3"], date: "2026-12-21" }).audience).toBe("all");
    expect(noticePush({ kind: "اختبار", classes: [], date: "2026-12-21" }).body).toContain("كل الأفواج");
  });
});
