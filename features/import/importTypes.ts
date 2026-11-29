import type { QuestionSpec } from "@/lib/ai/questionSpec";
import type { Question } from "@/lib/questions/types";

export type ImportInput = {
  title: string;
  date: string;
  questions: {
    question: Question;
    stats?: { played: number; correct: number };
  }[];
};

export type MissingAnswer = {
  type: QuestionSpec["type"];
  text: string;
  options?: string[];
};
