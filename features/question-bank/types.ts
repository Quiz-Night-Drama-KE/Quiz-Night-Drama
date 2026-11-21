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
  /** Why AI thinks the answer may have changed since it was written; null if it doesn't (or hasn't checked). */
  outOfDate: string | null;
};

export type BankOverview = {
  topics: { name: string; count: number }[];
  untagged: number;
  unchecked: number;
  venues: string[];
  hasNoVenue: boolean;
  years: string[];
};
