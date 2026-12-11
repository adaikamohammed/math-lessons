import { describe, expect, it } from "vitest";
import { dailyBackupName, expiredBackups } from "../src/lib/privateStore";

describe("expiredBackups", () => {
  it("keeps 30 days of daily backups and never touches pre_restore copies", () => {
    const now = new Date("2026-12-11T10:00:00Z").getTime();
    const names = [
      dailyBackupName("2026-12-10"),
      dailyBackupName("2026-11-12"),
      dailyBackupName("2026-11-10"),
      "pre_restore_1700000000000.json",
      "notes.txt",
    ];
    expect(expiredBackups(names, now)).toEqual(["platform_state_2026-11-10.json"]);
  });
});
