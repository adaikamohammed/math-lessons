import { describe, expect, it } from "vitest";
import { normalizeSearchText } from "@/lib/progress";

describe("normalizeSearchText", () => {
  it("ignores diacritics and alef variants", () => {
    expect(normalizeSearchText("الأَعْدَادُ")).toBe(normalizeSearchText("الاعداد"));
    expect(normalizeSearchText("إشارة")).toBe(normalizeSearchText("اشاره"));
  });
  it("normalizes ta marbuta and alef maqsura", () => {
    expect(normalizeSearchText("مسألة")).toBe(normalizeSearchText("مساله"));
    expect(normalizeSearchText("موسى")).toBe(normalizeSearchText("موسي"));
  });
  it("collapses whitespace and lowercases", () => {
    expect(normalizeSearchText("  Fractions   ")).toBe("fractions");
  });
});
