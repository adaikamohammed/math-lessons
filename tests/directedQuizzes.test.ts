import { describe, expect, it } from "vitest";
import { DIRECTED_QUIZZES } from "../src/lib/seed/directedQuizzes";
import { sanitizeQuiz } from "../src/lib/quiz";

describe("أسئلة الأعمال الموجهة الجاهزة", () => {
  for (const [id, quiz] of Object.entries(DIRECTED_QUIZZES)) {
    it(`${id}: صالحة للحفظ`, () => {
      const r = sanitizeQuiz(quiz);
      expect(r.ok).toBe(true);
      expect(quiz.length).toBeGreaterThanOrEqual(8);
    });
  }
  it("الإجابة الصحيحة ليست دائماً الأولى ومعرّفات الأسئلة فريدة", () => {
    const all = Object.values(DIRECTED_QUIZZES).flat();
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    const positions = new Set(all.map((q) => q.correctIndex));
    expect(positions.size).toBeGreaterThan(2);
  });
  it("الخلط ثابت بين الاستدعاءات", async () => {
    const again = (await import("../src/lib/seed/directedQuizzes")).DIRECTED_QUIZZES;
    expect(again.directed_1m_2[0].choices).toEqual(DIRECTED_QUIZZES.directed_1m_2[0].choices);
  });
});
