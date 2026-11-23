/** Words blocked anywhere in a team name (long enough that innocent matches are very unlikely). */
const BLOCKED_SUBSTRINGS = ["nigger", "nigga", "faggot", "fuck", "motherfucker", "shit", "bitch", "whore", "kumanina", "msenge", "matako", "wanker", "bastard"];

/** Short or ordinary-looking words blocked only as whole words, so "Scunthorpe" or "Assembly" pass. */
const BLOCKED_WHOLE_WORDS = ["kuma", "mavi", "fala", "malaya", "cunt", "shenzi", "slut", "dick", "cock", "piss", "tit", "tits", "fag", "coon", "kike", "spic", "twat", "ass", "arse", "damn", "retard"];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "@": "a", $: "s" };

function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[01345@$]/g, (char) => LEET[char] ?? char);
}

/** True when the team name contains a blocked word. */
export function isOffensiveTeamName(name: string): boolean {
  const folded = fold(name);
  const squashed = folded.replace(/[^a-z]/g, "");
  if (BLOCKED_SUBSTRINGS.some((word) => squashed.includes(word))) return true;
  const words = folded.split(/[^a-z]+/).filter(Boolean);
  if (BLOCKED_WHOLE_WORDS.some((word) => words.includes(word))) return true;
  // Spaced-out letters ("f u c k"): a run of single letters joined is checked as a word.
  const singles = folded.match(/(?:^|[^a-z])(?:[a-z](?:[^a-z]+|$)){3,}/g) ?? [];
  return singles.some((run) => {
    const joined = run.replace(/[^a-z]/g, "");
    return BLOCKED_SUBSTRINGS.includes(joined) || BLOCKED_WHOLE_WORDS.includes(joined);
  });
}

export const OFFENSIVE_TEAM_NAME_MESSAGE = "Pick a different team name: that one isn't allowed.";
