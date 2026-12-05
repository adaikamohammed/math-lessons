import { describe, expect, it } from "vitest";
import { sanitizeReview } from "../src/lib/examReview";

describe("قوائم المراجعة", () => {
  const valid = new Set(["a", "b", "c"]);
  it("العنوان ودرس واحد على الأقل مطلوبان", () => {
    expect(sanitizeReview({ title: "", items: [{ lessonId: "a" }] }, undefined, valid)).toBeNull();
    expect(sanitizeReview({ title: "ت", items: [] }, undefined, valid)).toBeNull();
    expect(sanitizeReview({ title: "ت", items: [{ lessonId: "zzz" }] }, undefined, valid)).toBeNull();
  });
  it("ينظّف المكرر وغير الموجود ويقصّ النص", () => {
    const r = sanitizeReview({ title: " فرض 1 ", message: "x".repeat(5000), level: 2, items: [{ lessonId: "a", note: " ص 3 " }, { lessonId: "a" }, { lessonId: "q" }, { lessonId: "b" }] }, undefined, valid)!;
    expect(r.title).toBe("فرض 1");
    expect(r.items).toEqual([{ lessonId: "a", note: "ص 3" }, { lessonId: "b" }]);
    expect(r.message!.length).toBe(1500);
    expect(r.level).toBe(2);
    expect(r.active).toBe(true);
  });
  it("التعديل يحافظ على المعرّف وتاريخ الإنشاء", () => {
    const first = sanitizeReview({ title: "أ", items: [{ lessonId: "a" }] }, undefined, valid)!;
    const second = sanitizeReview({ title: "ب", active: false, items: [{ lessonId: "c" }] }, first, valid)!;
    expect(second.id).toBe(first.id);
    expect(second.createdAt).toBe(first.createdAt);
    expect(second.active).toBe(false);
  });
});
