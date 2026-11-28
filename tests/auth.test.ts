import { afterEach, describe, expect, it, vi } from "vitest";

// next/headers غير متاح خارج Next؛ نختبر الدوال الصرفة فقط
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("admin password", () => {
  it("is not configured without ADMIN_PASSWORD (no default password)", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    const auth = await import("@/lib/auth");
    expect(auth.isAdminConfigured()).toBe(false);
    expect(auth.passwordMatches("adaika2026")).toBe(false);
  });
  it("rejects passwords shorter than 8 characters", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "short");
    const auth = await import("@/lib/auth");
    expect(auth.isAdminConfigured()).toBe(false);
  });
  it("accepts only the exact configured password", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "Correct-Horse-9");
    const auth = await import("@/lib/auth");
    expect(auth.isAdminConfigured()).toBe(true);
    expect(auth.passwordMatches("Correct-Horse-9")).toBe(true);
    expect(auth.passwordMatches("correct-horse-9")).toBe(false);
    expect(auth.passwordMatches("")).toBe(false);
  });
});
