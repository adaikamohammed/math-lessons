// حضور حصص المعالجة: من دُعي ومن حضر، وحصيلة كل تلميذ
import type { Timetable } from "./timetable";

export type RemedialSession = {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string;
  classes: string[]; // «1م1»...
  topic?: string;
  invited: string[]; // معرّفات التلاميذ المدعوين
  present: string[]; // معرّفات الحاضرين (قد يحضر غير المدعو)
  note?: string;
};

export type RosterLite = { id: string; studentName: string; className: string };

export const normClass = (c: string) => (c || "").replace(/\s+/g, "");
const isYmd = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const strs = (v: unknown, max: number) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 80))].slice(0, max) : [];

export function sanitizeRemedial(raw: unknown): RemedialSession[] | null {
  if (!Array.isArray(raw)) return null;
  const out: RemedialSession[] = [];
  for (const r of raw.slice(0, 300)) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    if (typeof o.id !== "string" || !isYmd(o.date)) continue;
    out.push({
      id: o.id.slice(0, 40),
      date: o.date,
      ...(typeof o.time === "string" && o.time ? { time: o.time.slice(0, 20) } : {}),
      classes: strs(o.classes, 8).map(normClass),
      ...(typeof o.topic === "string" && o.topic.trim() ? { topic: o.topic.trim().slice(0, 200) } : {}),
      invited: strs(o.invited, 200),
      present: strs(o.present, 200),
      ...(typeof o.note === "string" && o.note.trim() ? { note: o.note.trim().slice(0, 300) } : {}),
    });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

export type AttendanceRow = RosterLite & { invited: number; attendedInvited: number; attended: number; rate: number | null };

/** حصيلة كل تلميذ: كم مرة دُعي، وكم حضر منها، وكم حضر إجمالاً */
export function attendanceSummary(sessions: RemedialSession[], roster: RosterLite[]): AttendanceRow[] {
  return roster
    .map((s) => {
      let invited = 0,
        attendedInvited = 0,
        attended = 0;
      for (const x of sessions) {
        const inv = x.invited.includes(s.id);
        const pre = x.present.includes(s.id);
        if (inv) invited++;
        if (pre) attended++;
        if (inv && pre) attendedInvited++;
      }
      return { ...s, invited, attendedInvited, attended, rate: invited ? attendedInvited / invited : null };
    })
    .filter((r) => r.invited || r.attended)
    .sort((a, b) => (a.rate ?? 2) - (b.rate ?? 2) || b.invited - a.invited);
}

/** أقرب موعد لحصة المعالجة في جدول التوقيت ابتداءً من تاريخ */
export function nextRemedialSlot(tt: Timetable | null, from: string): { date: string; time: string } | null {
  const slots = (tt?.slots || []).filter((s) => s.kind === "remedial");
  if (!slots.length) return null;
  const d0 = new Date(from + "T00:00:00Z");
  for (let i = 0; i < 14; i++) {
    const d = new Date(d0.getTime() + i * 86400000);
    // اليوم 0 في جدول التوقيت = الأحد
    const day = d.getUTCDay();
    const hit = slots.find((s) => s.day === day);
    if (hit) return { date: d.toISOString().slice(0, 10), time: hit.periodTime };
  }
  return null;
}
