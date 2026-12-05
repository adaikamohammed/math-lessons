import { describe, expect, it } from "vitest";
import { applyRating, isValidDeviceId, parseStars, summarizeRatings } from "../src/lib/rating";

describe("تقييم الدروس", () => {
  it("يقبل 1–5 صحيحة فقط", () => {
    expect(parseStars(5)).toBe(5);
    expect(parseStars("3")).toBe(3);
    for (const bad of [0, 6, 2.5, "x", null, undefined]) expect(parseStars(bad)).toBeNull();
  });
  it("معرّف الجهاز", () => {
    expect(isValidDeviceId("dev_abc123xyz")).toBe(true);
    expect(isValidDeviceId("a b")).toBe(false);
    expect(isValidDeviceId("__proto__x")).toBe(false);
  });
  it("تقييم واحد لكل جهاز وقابل للتعديل", () => {
    let m = applyRating(undefined, "dev_aaaaaa", 5);
    m = applyRating(m, "dev_bbbbbb", 3);
    m = applyRating(m, "dev_aaaaaa", 1);
    expect(summarizeRatings(m)).toEqual({ average: 2, count: 2, counts: [1, 0, 1, 0, 0] });
  });
  it("بلا تقييمات", () => {
    expect(summarizeRatings(undefined).average).toBe(0);
  });
});
