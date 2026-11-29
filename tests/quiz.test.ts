import { describe, expect, it } from "vitest";
import { sanitizeQuiz, scoreQuiz } from "@/lib/quiz";

const good = { question: "2 + 3 = ؟", choices: ["4", "5", "6"], correctIndex: 1, explanation: "جمع بسيط" };

describe("sanitizeQuiz", () => {
  it("accepts a valid question and trims text", () => {
    const r = sanitizeQuiz([{ ...good, question: "  2 + 3 = ؟  " }]);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.quiz[0].question).toBe("2 + 3 = ؟");
      expect(r.quiz[0].correctIndex).toBe(1);
      expect(r.quiz[0].id).toBeTruthy();
    }
  });
  it("accepts an empty quiz (removes it)", () => {
    expect(sanitizeQuiz([])).toEqual({ ok: true, quiz: [] });
  });
  it("rejects invalid shapes", () => {
    expect(sanitizeQuiz("x").ok).toBe(false);
    expect(sanitizeQuiz([null]).ok).toBe(false);
    expect(sanitizeQuiz([{ ...good, question: "  " }]).ok).toBe(false);
  });
  it("requires 2-5 distinct non-empty choices and a valid correct index", () => {
    expect(sanitizeQuiz([{ ...good, choices: ["only"] }]).ok).toBe(false);
    expect(sanitizeQuiz([{ ...good, choices: ["1", "2", "3", "4", "5", "6"] }]).ok).toBe(false);
    expect(sanitizeQuiz([{ ...good, choices: ["4", ""] }]).ok).toBe(false);
    expect(sanitizeQuiz([{ ...good, choices: ["4", "4"] }]).ok).toBe(false);
    expect(sanitizeQuiz([{ ...good, correctIndex: 3 }]).ok).toBe(false);
    expect(sanitizeQuiz([{ ...good, correctIndex: -1 }]).ok).toBe(false);
    expect(sanitizeQuiz([{ ...good, correctIndex: "1" }]).ok).toBe(true);
  });
  it("limits the number of questions", () => {
    expect(sanitizeQuiz(Array.from({ length: 31 }, () => good)).ok).toBe(false);
    expect(sanitizeQuiz(Array.from({ length: 30 }, () => good)).ok).toBe(true);
  });
});

describe("scoreQuiz", () => {
  it("counts correct answers and ignores unanswered", () => {
    const r = sanitizeQuiz([good, good, good]);
    if (!r.ok) throw new Error("setup");
    expect(scoreQuiz(r.quiz, [1, 0, undefined])).toBe(1);
    expect(scoreQuiz(r.quiz, [1, 1, 1])).toBe(3);
  });
});

import { applyQuizResults } from "@/lib/quiz";

describe("applyQuizResults", () => {
  const quiz = [
    { id: "q1", question: "a", choices: ["1", "2"], correctIndex: 0 },
    { id: "q2", question: "b", choices: ["1", "2"], correctIndex: 1 },
  ];
  it("counts attempts and correct answers per question", () => {
    const first = applyQuizResults(undefined, quiz, [
      { questionId: "q1", correct: true },
      { questionId: "q2", correct: false },
    ]);
    expect(first).toEqual({ q1: { attempts: 1, correct: 1 }, q2: { attempts: 1, correct: 0 } });
    const second = applyQuizResults(first, quiz, [{ questionId: "q2", correct: true }]);
    expect(second.q2).toEqual({ attempts: 2, correct: 1 });
    expect(second.q1).toEqual({ attempts: 1, correct: 1 });
  });
  it("ignores unknown questions, duplicates and bad shapes", () => {
    const r = applyQuizResults({}, quiz, [
      { questionId: "zzz", correct: true },
      { questionId: "q1", correct: true },
      { questionId: "q1", correct: false },
      { questionId: "q2", correct: "yes" },
      null,
    ]);
    expect(r).toEqual({ q1: { attempts: 1, correct: 1 } });
    expect(applyQuizResults({}, quiz, "nope")).toEqual({});
  });
  it("keeps the hint when sanitizing", () => {
    const s = sanitizeQuiz([{ question: "q", choices: ["a", "b"], correctIndex: 0, hint: "  فكّر بالجمع  " }]);
    expect(s.ok && s.quiz[0].hint).toBe("فكّر بالجمع");
  });
});
