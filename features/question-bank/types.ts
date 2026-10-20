import type { Difficulty } from "@/lib/questions/difficulty";
import type { QuestionType } from "@/lib/questions/types";

/** A past question shown in the picker. */
export type BankItem = {
  id: string;
  nightId: string;
  text: string;
  type: QuestionType;
  answer: string;
  topic: string | null;
  fromTitle: string;
  fromDate: string | null;
  fromVenue: string | null;
  difficulty: Difficulty | null;
  lastUsedOn: string | null;
};

export type BankOverview = { topics: { name: string; count: number }[]; untagged: number; venues: string[]; hasNoVenue: boolean; years: string[] };
