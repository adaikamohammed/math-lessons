import { describe, expect, it } from "vitest";
import {
  buildWhatsappText,
  classifyCell,
  columnStats,
  continuousFromComponents,
  examVsTest,
  followUpGroups,
  impactOfContinuous,
  listByState,
  parseScore,
  suggestContinuous,
  suggestForClass,
} from "../src/lib/gradeInsights";

const st = (studentName: string, extra: Record<string, unknown> = {}) => ({ studentName, ...extra });

describe("تصنيف الخانات", () => {
  it("غ وغياب = غائب، — = معلّق، فراغ، رقم", () => {
    expect(classifyCell("غ")).toBe("absent");
    expect(classifyCell(" غياب ")).toBe("absent");
    expect(classifyCell("—")).toBe("pending");
    expect(classifyCell("ليس الآن")).toBe("pending");
    expect(classifyCell("")).toBe("empty");
    expect(classifyCell(undefined)).toBe("empty");
    expect(classifyCell("abc")).toBe("empty");
    expect(classifyCell("13,5")).toBe("number");
    expect(classifyCell(0)).toBe("number");
  });
  it("تحليل الأرقام (فاصلة عربية وأرقام هندية)", () => {
    expect(parseScore("13,5")).toBe(13.5);
    expect(parseScore("١٤")).toBe(14);
    expect(parseScore("x")).toBeNull();
  });
});

describe("قوائم غ والواتساب", () => {
  const rows = [
    st("يوسف بن علي", { homework2Score: "غ", quiz1Score: 3 }),
    st("أحمد قاسم", { homework2Score: "غ", quiz1Score: "غ" }),
    st("سارة منصور", { homework2Score: 1, quiz1Score: "—" }),
    st("نور الهدى", { homework2Score: "" }),
  ];
  it("يرتّب الأسماء أبجدياً ويحصر غ فقط", () => {
    expect(listByState(rows, "homework2Score")).toEqual(["أحمد قاسم", "يوسف بن علي"]);
    expect(listByState(rows, "homework2Score", "empty")).toEqual(["نور الهدى"]);
  });
  it("المجموعات تتجاهل الأعمدة بلا غائبين", () => {
    const g = followUpGroups(rows, ["homework2Score", "quiz1Score", "test1Score"]);
    expect(g.map((x) => x.label)).toEqual(["وظيفة 2", "استجواب 1"]);
  });
  it("النص يحوي الأسماء كاملة بلا علامات", () => {
    const t = buildWhatsappText({ className: "1م3", trimesterLabel: "الفصل الأول", groups: followUpGroups(rows, ["homework2Score"]), total: 4 });
    expect(t).toContain("قسم 1م3");
    expect(t).toContain("1) أحمد قاسم");
    expect(t).toContain("2) يوسف بن علي");
    expect(t).toContain("وظيفة 2");
    expect(t).not.toMatch(/\b3\b.*quiz/);
  });
  it("نص مناسب حين لا غائبين", () => {
    expect(buildWhatsappText({ className: "1م3", trimesterLabel: "ف1", groups: [], total: 3 })).toContain("لا يوجد");
  });
});

describe("إحصاءات العمود", () => {
  const rows = [st("أ", { test1Score: 18 }), st("ب", { test1Score: 12 }), st("ج", { test1Score: 6 }), st("د", { test1Score: "غ" }), st("هـ", { test1Score: "—" }), st("و", {})];
  it("يستبعد غ والمعلّق والفارغ من المتوسط ويعدّها", () => {
    const s = columnStats(rows, "test1Score");
    expect(s).toMatchObject({ total: 6, recorded: 3, absent: 1, pending: 1, empty: 1, mean: 12, median: 12, min: 6, max_: 18 });
    expect(s.passRate).toBe(67);
    expect(s.top[0]).toEqual({ name: "أ", score: 18 });
    expect(s.bottom[0]).toEqual({ name: "ج", score: 6 });
    expect(s.bands.reduce((a, b) => a + b.count, 0)).toBe(3);
  });
  it("لا قيم: لا أرقام", () => {
    expect(columnStats([st("أ")], "examScore").mean).toBeNull();
  });
});

describe("الاختبار مقابل الفرض", () => {
  it("تحسّن وتراجع ومتابعة", () => {
    const r = examVsTest([
      st("أ", { test1Score: 10, examScore: 15 }),
      st("ب", { test1Score: 14, examScore: 9 }),
      st("ج", { test1Score: 12, examScore: 12 }),
      st("د", { test1Score: 12, examScore: "غ" }),
    ]);
    expect(r).toMatchObject({ paired: 3, improved: 1, declined: 1, same: 1, examAbsent: 1 });
    expect(r.needsFollowUp.map((x) => x.name)).toEqual(["ب"]);
    expect(r.biggestRise[0].name).toBe("أ");
  });
});

describe("اقتراح التقويم", () => {
  it("فرض 19 واختبار 18 ← 20", () => {
    const s = suggestContinuous(st("أ", { test1Score: 19, examScore: 18, continuousScore: 15 }));
    expect(s.suggested).toBe(20);
    expect(s.reason).toBe("full");
  });
  it("تقويم 10 وفرض 15 واختبار 14 ← 14.5", () => {
    const s = suggestContinuous(st("ب", { test1Score: 15, examScore: 14, continuousScore: 10 }));
    expect(s.performance).toBe(14.33);
    expect(s.suggested).toBe(14.5);
    expect(s.delta).toBe(4.5);
    expect(s.belowTen).toBe(false);
  });
  it("لا يُخفَّض التقويم أبداً", () => {
    const s = suggestContinuous(st("ج", { test1Score: 8, examScore: 8, continuousScore: 16 }));
    expect(s.suggested).toBeNull();
    expect(s.reason).toBe("keep");
  });
  it("المقترح تحت 10 يُعلَّم ويُعرَض خيار 10 دون فرضه", () => {
    const s = suggestContinuous(st("د", { test1Score: 7, examScore: 6, continuousScore: 4 }));
    expect(s.performance).toBe(6.33);
    expect(s.suggested).toBe(6.5);
    expect(s.belowTen).toBe(true);
    expect(s.floorOption).toBe(10);
    expect(s.reason).toBe("below-ten");
  });
  it("علامة واحدة فقط ← ثقة منخفضة", () => {
    const s = suggestContinuous(st("هـ", { test1Score: 16, examScore: "غ", continuousScore: 12 }));
    expect(s.confidence).toBe("low");
    expect(s.suggested).toBe(16);
    expect(s.reason).toBe("single-score");
  });
  it("بلا فرض ولا اختبار ← لا اقتراح حتى لو التقويم < 10", () => {
    const s = suggestContinuous(st("و", { test1Score: "غ", examScore: "—", continuousScore: 3 }));
    expect(s.suggested).toBeNull();
    expect(s.reason).toBe("none");
  });
  it("فرق كبير يُنبَّه", () => {
    expect(suggestContinuous(st("ز", { test1Score: 18, examScore: 17, continuousScore: 8 })).largeGap).toBe(true);
  });
  it("التقويم المعتمد سابقاً يُعامل كالحالي", () => {
    const s = suggestContinuous(st("ح", { test1Score: 15, examScore: 14, continuousScore: 10, continuousAdjusted: 14.5 }));
    expect(s.current).toBe(14.5);
    expect(s.suggested).toBeNull();
  });
  it("الترتيب: تحت 10 أولاً ثم الفروق الكبيرة", () => {
    const list = suggestForClass([
      st("ط", { test1Score: 15, examScore: 14, continuousScore: 13 }),
      st("ي", { test1Score: 7, examScore: 6, continuousScore: 4 }),
      st("ك", { test1Score: 18, examScore: 17, continuousScore: 8 }),
    ]);
    expect(list.map((x) => x.name)).toEqual(["ي", "ك", "ط"]);
  });
});

describe("الأثر على المعدل", () => {
  it("رفع التقويم Δ يرفع المعدل Δ/6", () => {
    const row = st("أ", { test1Score: 14, examScore: 12, continuousScore: 10 });
    const r = impactOfContinuous(row, 16);
    expect(r.before).toEqual({ monitoring: 12, average: 12 });
    expect(r.after).toEqual({ monitoring: 15, average: 13 });
  });
});

describe("التقويم من الخانات", () => {
  it("مجموع بسقف الخانة وسقف 20", () => {
    expect(continuousFromComponents(st("أ", { behaviorScore: 9, quiz1Score: 4, homework1Score: 2 }))).toBe(10);
    expect(continuousFromComponents(st("ب", { continuousScore: 25 }))).toBe(20);
    expect(continuousFromComponents(st("ج", {}))).toBeNull();
  });
});
