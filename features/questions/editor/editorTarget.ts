import type { AllowanceNote } from "@/lib/ai/allowance";
import type { Question } from "@/lib/questions/types";

/** Which round the question editor writes into, and the question when editing one. */
export type EditorTarget = {
  nightId: string;
  /** The night's organization, for storing slide images in its folder. */
  orgId: string;
  roundId: string;
  roundNumber: number;
  topic: string;
  plannedCount: number;
  /** How many questions the round has now. */
  questionCount: number;
  /** When editing: the question and its id. */
  existing?: { id: string; question: Question };
  /** Today's AI allowance, when it's low or used up. */
  aiNote?: AllowanceNote | null;
};
