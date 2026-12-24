import type { TimelessRewrite } from "@/lib/ai/freshness";
import type { Question } from "@/lib/questions/types";
import type { Difficulty } from "@/lib/questions/difficulty";
import type { QuestionType } from "@/lib/questions/types";

/** A library question shown in the picker. */
export type BankItem = {
  id: string;
  /** The night it is in; null once it was taken out of its round or night and only lives in the library. */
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

/** A past question on the Questions page: the picker's fields plus what editing and resolving need. */
export type LibraryItem = BankItem & {
  /** The full question, to edit. */
  question: Question;
  timesPlayed: number;
  /** Share of answers that were right, or null when it has never been played. */
  percentCorrect: number | null;
  /** The venue it was last asked at, if known. */
  lastUsedVenue: string | null;
  /** When it was archived; null while it is offered for new nights. */
  archivedAt: string | null;
  /** When a played question last changed type, so its "% correct" was measured on the old one; null otherwise. */
  typeChangedAt: string | null;
  /** True only when it isn't part of a played or imported night, so deleting loses no history. */
  canDelete: boolean;
  /** AI's suggested timeless version, when it flagged the question. */
  rewrite: TimelessRewrite | null;
};

export type LibraryPage = {
  items: LibraryItem[];
  total: number;
  page: number;
  pageCount: number;
};
