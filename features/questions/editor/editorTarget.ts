import type { AllowanceNote } from "@/lib/ai/allowance";
import type { Question } from "@/lib/questions/types";

export type EditorTarget = {
  nightId: string;
  roundId: string;
  roundNumber: number;
  topic: string;
  plannedCount: number;
  questionCount: number;
  existing?: { id: string; question: Question };
  aiNote?: AllowanceNote | null;
};
