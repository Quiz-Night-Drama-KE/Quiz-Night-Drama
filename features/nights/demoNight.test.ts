import { describe, expect, it } from "vitest";
import { questionSchema } from "@/lib/questions/schema";
import { findQuestionProblem } from "@/lib/questions/validate";
import { DEMO_ROUNDS } from "./demoNight";

describe("DEMO_ROUNDS", () => {
  const questions = DEMO_ROUNDS.flatMap((round) => round.questions);

  it("is two short rounds", () => {
    expect(DEMO_ROUNDS).toHaveLength(2);
    for (const round of DEMO_ROUNDS) expect(round.questions.length).toBeLessThanOrEqual(6);
  });

  it("mixes single-choice, typed and number questions", () => {
    expect(new Set(questions.map((question) => question.type))).toEqual(new Set(["button", "typeanswer", "range"]));
  });

  it("only has valid, complete questions", () => {
    for (const question of questions) {
      expect(questionSchema.safeParse(question).success).toBe(true);
      expect(findQuestionProblem(question)).toBe("");
    }
  });
});
