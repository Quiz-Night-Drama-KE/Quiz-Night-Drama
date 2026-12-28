import type { TimelessRewrite } from "@/lib/ai/freshness";
import type { Question } from "@/lib/questions/types";
import type { Difficulty } from "@/lib/questions/difficulty";
import type { QuestionType } from "@/lib/questions/types";

export type BankItem = {
  id: string;
  nightId: string | null;
  text: string;
  type: QuestionType;
  answer: string;
  topic: string | null;
  fromTitle: string;
  fromDate: string | null;
  fromVenue: string | null;
  difficulty: Difficulty | null;
  lastUsedOn: string | null;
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

export type LibraryItem = BankItem & {
  question: Question;
  timesPlayed: number;
  percentCorrect: number | null;
  lastUsedVenue: string | null;
  archivedAt: string | null;
  typeChangedAt: string | null;
  canDelete: boolean;
  rewrite: TimelessRewrite | null;
};

export type LibraryPage = {
  items: LibraryItem[];
  total: number;
  page: number;
  pageCount: number;
};
