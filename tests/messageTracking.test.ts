import { describe, expect, it } from "vitest";
import { isStrongCode, markSeen, newTrackingCode, normalizeCode, replyStatuses, unseenReplies } from "../src/lib/messageTracking";

describe("message tracking", () => {
  it("new codes are long and unambiguous", () => {
    const c = newTrackingCode(new Set());
    expect(c).toMatch(/^M-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
    expect(isStrongCode(c)).toBe(true);
    expect(isStrongCode("M-4821")).toBe(false);
    let i = 0;
    const seq = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1];
    expect(newTrackingCode(new Set(["M-2222-2222"]), () => seq[i++])).toBe("M-3333-3333");
  });

  it("normalizes typed codes", () => {
    expect(normalizeCode(" m-7kq2 9xhd ")).toBe("M-7KQ2-9XHD");
    expect(normalizeCode("7KQ29XHD")).toBe("M-7KQ2-9XHD");
    expect(normalizeCode("m-4821")).toBe("M-4821");
  });

  it("statuses reveal only whether a reply exists", () => {
    const msgs = [
      { trackingCode: "M-AAAA-BBBB", content: "secret", reply: { content: "ok", repliedAt: "2026-12-10T10:00:00Z" } },
      { trackingCode: "M-4821", content: "x" },
    ];
    const s = replyStatuses(msgs, ["m-aaaa-bbbb", "M-4821", "M-ZZZZ-ZZZZ"]);
    expect(s).toEqual([
      { code: "M-AAAA-BBBB", found: true, hasReply: true, repliedAt: "2026-12-10T10:00:00Z" },
      { code: "M-4821", found: true, hasReply: false },
      { code: "M-ZZZZ-ZZZZ", found: false, hasReply: false },
    ]);
    expect(JSON.stringify(s)).not.toContain("secret");
    expect(replyStatuses(msgs, Array.from({ length: 40 }, (_, i) => `M-${1000 + i}`))).toHaveLength(20);
  });

  it("unseen replies until opened, and again after a new reply", () => {
    const st = [{ code: "M-AAAA-BBBB", found: true, hasReply: true, repliedAt: "t1" }];
    expect(unseenReplies(st, {})).toHaveLength(1);
    const seen = markSeen({}, st[0]);
    expect(unseenReplies(st, seen)).toHaveLength(0);
    expect(unseenReplies([{ ...st[0], repliedAt: "t2" }], seen)).toHaveLength(1);
  });
});
