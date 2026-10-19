/** Why a host can reject an AI-written question. Keys match the rejections table's check constraint. */
export const REJECTION_REASONS = {
  too_hard: "Too hard",
  too_easy: "Too easy",
  answer_wrong: "Answer wrong or disputable",
  unclear: "Question unclear",
  off_topic: "Off topic",
  not_interesting: "Not interesting",
  too_similar: "Too similar to another question",
  other: "Other",
} as const;

export type RejectionReason = keyof typeof REJECTION_REASONS;
export const REJECTION_REASON_KEYS = Object.keys(REJECTION_REASONS) as RejectionReason[];

export type Rejection = { question: string; answer: string; reasons: RejectionReason[]; note: string };

/** The organization's most common reasons, most frequent first, from its recent rejections. */
export function commonReasons(rejections: { reasons: string[] }[], limit = 5): { label: string; count: number }[] {
  const counts = new Map<RejectionReason, number>();
  for (const { reasons } of rejections) {
    for (const reason of reasons) {
      if (reason in REJECTION_REASONS) counts.set(reason as RejectionReason, (counts.get(reason as RejectionReason) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([reason, count]) => ({ label: REJECTION_REASONS[reason], count }));
}

/** The prompt section that tells AI what this host has rejected before, or "" when there's nothing yet. */
export function feedbackSection(topicRejections: Rejection[], reasons: { label: string; count: number }[]): string {
  if (!topicRejections.length && !reasons.length) return "";
  const lines = ["The host has rejected earlier questions. Learn from their feedback and avoid the same problems."];
  if (reasons.length) {
    const counted = reasons.map(({ label, count }) => label + " (" + count + ")").join(", ");
    lines.push(`Their most common reasons overall: ${counted}.`);
  }
  if (topicRejections.length) {
    lines.push("Questions they rejected for this topic:");
    for (const rejection of topicRejections) {
      const why = rejection.reasons.map((reason) => REJECTION_REASONS[reason]).join(", ") || "no reason given";
      const note = rejection.note ? ". Host's note: " + rejection.note : "";
      lines.push(`- "${rejection.question}" (answer: ${rejection.answer || "none"}): ${why}${note}`);
    }
  }
  return lines.join("\n");
}
