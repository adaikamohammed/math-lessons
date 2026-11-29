import { describe, it, expect } from "vitest";
import { realFeatureMetric } from "../src/lib/types";

describe("realFeatureMetric", () => {
  it("يطرح الرقم التقديري القديم قبل التنظيف", () => {
    const a = { totalVisits: 0, featureStats: { grades: { views: 523, uniqueDevicesCount: 98, viewedDevices: ["a", "b"] } } };
    expect(realFeatureMetric(a, "grades")).toEqual({ views: 3, uniqueDevicesCount: 2 });
  });
  it("لا يطرح شيئاً بعد التنظيف", () => {
    const a = { totalVisits: 0, featureBaselineRemoved: true, featureStats: { grades: { views: 3, uniqueDevicesCount: 2, viewedDevices: ["a"] } } };
    expect(realFeatureMetric(a, "grades")).toEqual({ views: 3, uniqueDevicesCount: 2 });
  });
  it("صفر لخدمة بلا بيانات", () => {
    expect(realFeatureMetric({ totalVisits: 0 }, "honor")).toEqual({ views: 0, uniqueDevicesCount: 0 });
  });
});
