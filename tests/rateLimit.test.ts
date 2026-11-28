import { describe, expect, it } from "vitest";
import { clearHits, isLimited, recordHit } from "@/lib/rateLimit";

describe("rate limiter", () => {
  it("blocks after the maximum number of hits and can be cleared", () => {
    const key = "test:a";
    clearHits(key);
    for (let i = 0; i < 3; i++) {
      expect(isLimited(key, 3, 60_000).limited).toBe(false);
      recordHit(key, 60_000);
    }
    const blocked = isLimited(key, 3, 60_000);
    expect(blocked.limited).toBe(true);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    clearHits(key);
    expect(isLimited(key, 3, 60_000).limited).toBe(false);
  });
  it("keeps separate counters per key", () => {
    clearHits("test:b");
    clearHits("test:c");
    recordHit("test:b", 60_000);
    recordHit("test:b", 60_000);
    expect(isLimited("test:b", 2, 60_000).limited).toBe(true);
    expect(isLimited("test:c", 2, 60_000).limited).toBe(false);
  });
});
