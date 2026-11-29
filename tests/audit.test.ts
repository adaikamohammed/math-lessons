import { describe, expect, it } from "vitest";
import { appendEntry, AUDIT_MAX_ENTRIES, BACKUP_NAME_RE, diffStates } from "@/lib/audit";

const L = (id: string, title: string, extra: object = {}) => ({ id, title, ...extra });

describe("diffStates", () => {
  it("reports added, changed and removed lessons by title", () => {
    const before = { lessons: [L("a", "A"), L("b", "B"), L("c", "C")] };
    const after = { lessons: [L("a", "A"), L("b", "B edited"), L("d", "D")] };
    const { details } = diffStates(before, after);
    expect(details).toContainEqual({ kind: "درس", action: "changed", label: "B edited" });
    expect(details).toContainEqual({ kind: "درس", action: "added", label: "D" });
    expect(details).toContainEqual({ kind: "درس", action: "removed", label: "C" });
    expect(details).toHaveLength(3);
  });
  it("ignores view counters so visits do not flood the log", () => {
    const before = { lessons: [L("a", "A", { views: 1, viewedDevices: ["x"] })], siteAnalytics: { totalVisits: 1 } };
    const after = { lessons: [L("a", "A", { views: 2, viewedDevices: ["x", "y"], uniqueDevicesCount: 2 })], siteAnalytics: { totalVisits: 2 } };
    expect(diffStates(before, after).details).toEqual([]);
  });
  it("caps the number of details and counts the rest", () => {
    const after = { lessons: Array.from({ length: 20 }, (_, i) => L(`n${i}`, `T${i}`)) };
    const r = diffStates({ lessons: [] }, after);
    expect(r.details).toHaveLength(12);
    expect(r.more).toBe(8);
  });
  it("names students and handles missing collections", () => {
    const r = diffStates({}, { studentRoster: [{ id: "s1", studentName: "تلميذ" }] });
    expect(r.details).toEqual([{ kind: "تلميذ", action: "added", label: "تلميذ" }]);
  });
});

describe("audit log helpers", () => {
  it("prepends and truncates", () => {
    let log = [] as ReturnType<typeof appendEntry>;
    for (let i = 0; i < AUDIT_MAX_ENTRIES + 5; i++) log = appendEntry(log, { at: String(i), details: [], more: 0 });
    expect(log).toHaveLength(AUDIT_MAX_ENTRIES);
    expect(log[0].at).toBe(String(AUDIT_MAX_ENTRIES + 4));
  });
  it("only allows known backup file names (no path tricks)", () => {
    expect(BACKUP_NAME_RE.test("platform_state_2026-11-28.json")).toBe(true);
    expect(BACKUP_NAME_RE.test("pre_restore_1795953317425.json")).toBe(true);
    expect(BACKUP_NAME_RE.test("../lessons-db.json")).toBe(false);
    expect(BACKUP_NAME_RE.test("platform_state_2026-11-28.json/../x")).toBe(false);
  });
});
