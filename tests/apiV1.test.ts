import { describe, it, expect } from "vitest";
import { buildAppConfig, toLessonIndexItem } from "../src/lib/apiV1";
import type { Lesson } from "../src/lib/types";

describe("apiV1", () => {
  it("فهرس الدرس خفيف ولا يحوي الصور", () => {
    const l = {
      id: "a", level: 1, number: 2, title: "t", createdAt: "x",
      images: [{ id: "i", url: "u", name: "n", createdAt: "x" }], homeworkImages: [],
      quiz: [{ id: "q", question: "?", choices: ["a", "b"], correctIndex: 0 }],
    } as unknown as Lesson;
    const item = toLessonIndexItem(l) as Record<string, unknown>;
    expect(item.imageCount).toBe(1);
    expect(item.hasQuiz).toBe(true);
    expect(item.type).toBe("lessons");
    expect("images" in item).toBe(false);
    expect("quiz" in item).toBe(false);
  });
  it("إعداد التطبيق الافتراضي والصيانة", () => {
    expect(buildAppConfig({})).toEqual({ apiVersion: 1, minVersion: "1.0.0", maintenance: null });
    expect(buildAppConfig({ APP_MIN_VERSION: "1.2.0", APP_MAINTENANCE_MESSAGE: "صيانة" })).toMatchObject({
      minVersion: "1.2.0",
      maintenance: "صيانة",
    });
    expect(buildAppConfig({ APP_MIN_VERSION: "bad" }).minVersion).toBe("1.0.0");
  });
});

describe("withV1", () => {
  it("يضيف رؤوس الإصدار ويحفظ الحالة والجسم", async () => {
    const { withV1 } = await import("../src/lib/apiV1");
    const res = await withV1(new Response('{"a":1}', { status: 429, headers: { "Retry-After": "5" } }));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("5");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(await res.text()).toBe('{"a":1}');
  });
});
