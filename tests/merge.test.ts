import { describe, expect, it } from "vitest";
import { mergeStates } from "@/lib/merge";

type L = { id: string; title: string; views?: number };
type S = { lessons: L[]; siteAnalytics?: { totalVisits: number }; notes?: string[] };

const base: S = {
  lessons: [
    { id: "a", title: "A", views: 1 },
    { id: "b", title: "B", views: 1 },
    { id: "c", title: "C", views: 1 },
  ],
  siteAnalytics: { totalVisits: 10 },
};

describe("mergeStates", () => {
  it("keeps my edit and the other device's visit counter", () => {
    const mine: S = { ...base, lessons: base.lessons.map((l) => (l.id === "a" ? { ...l, title: "A edited" } : l)) };
    const theirs: S = { ...base, siteAnalytics: { totalVisits: 11 }, lessons: base.lessons.map((l) => (l.id === "b" ? { ...l, views: 2 } : l)) };
    const out = mergeStates(base, mine, theirs);
    expect(out.lessons.find((l) => l.id === "a")?.title).toBe("A edited");
    expect(out.lessons.find((l) => l.id === "b")?.views).toBe(2);
    expect(out.siteAnalytics?.totalVisits).toBe(11);
  });
  it("applies my deletion without resurrecting the lesson", () => {
    const mine: S = { ...base, lessons: base.lessons.filter((l) => l.id !== "c") };
    const theirs: S = { ...base, siteAnalytics: { totalVisits: 12 } };
    const out = mergeStates(base, mine, theirs);
    expect(out.lessons.map((l) => l.id)).toEqual(["a", "b"]);
    expect(out.siteAnalytics?.totalVisits).toBe(12);
  });
  it("keeps lessons added by the other device and by me", () => {
    const mine: S = { ...base, lessons: [...base.lessons, { id: "m", title: "mine" }] };
    const theirs: S = { ...base, lessons: [...base.lessons, { id: "t", title: "theirs" }] };
    const out = mergeStates(base, mine, theirs);
    expect(out.lessons.map((l) => l.id).sort()).toEqual(["a", "b", "c", "m", "t"]);
  });
  it("respects a deletion made by the other device", () => {
    const theirs: S = { ...base, lessons: base.lessons.filter((l) => l.id !== "b") };
    const out = mergeStates(base, { ...base }, theirs);
    expect(out.lessons.map((l) => l.id)).toEqual(["a", "c"]);
  });
  it("my change wins when both edit the same lesson", () => {
    const edit = (title: string) => base.lessons.map((l) => (l.id === "a" ? { ...l, title } : l));
    const out = mergeStates(base, { ...base, lessons: edit("mine") }, { ...base, lessons: edit("theirs") });
    expect(out.lessons.find((l) => l.id === "a")?.title).toBe("mine");
  });
  it("treats arrays without ids as one block", () => {
    const b: S = { ...base, notes: ["x"] };
    expect(mergeStates(b, { ...b }, { ...b, notes: ["x", "y"] }).notes).toEqual(["x", "y"]);
    expect(mergeStates(b, { ...b, notes: ["z"] }, { ...b, notes: ["x", "y"] }).notes).toEqual(["z"]);
  });
});

describe("mergeStates counters and fields", () => {
  it("adds visit counters changed by two devices", () => {
    const b = { lessons: [], siteAnalytics: { totalVisits: 10, todayVisits: 2 } };
    const mine = { lessons: [], siteAnalytics: { totalVisits: 11, todayVisits: 3 } };
    const theirs = { lessons: [], siteAnalytics: { totalVisits: 11, todayVisits: 3 } };
    const out = mergeStates(b, mine, theirs);
    expect(out.siteAnalytics).toEqual({ totalVisits: 12, todayVisits: 4 });
  });
  it("adds lesson views changed by two devices but merges other fields", () => {
    const b = { lessons: [{ id: "a", title: "A", views: 5, notes: "" }] };
    const mine = { lessons: [{ id: "a", title: "A", views: 6, notes: "" }] };
    const theirs = { lessons: [{ id: "a", title: "A", views: 6, notes: "note" }] };
    const out = mergeStates(b, mine, theirs);
    expect(out.lessons[0]).toEqual({ id: "a", title: "A", views: 7, notes: "note" });
  });
  it("does not add scores: my grade wins on a true conflict", () => {
    const b = { gradebookRecords: [{ id: "g", score: 10 }] };
    const mine = { gradebookRecords: [{ id: "g", score: 12 }] };
    const theirs = { gradebookRecords: [{ id: "g", score: 14 }] };
    expect(mergeStates(b, mine, theirs).gradebookRecords[0].score).toBe(12);
  });
  it("keeps events appended by both devices in id-less arrays", () => {
    const b = { siteAnalytics: { recentEvents: ["e1"] } };
    const mine = { siteAnalytics: { recentEvents: ["e1", "mine"] } };
    const theirs = { siteAnalytics: { recentEvents: ["e1", "theirs"] } };
    expect(mergeStates(b, mine, theirs).siteAnalytics.recentEvents).toEqual(["e1", "theirs", "mine"]);
  });
});
