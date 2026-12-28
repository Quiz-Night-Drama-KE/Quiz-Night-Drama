import type { Standing } from "./scoring";

export type PodiumPlace = { place: 1 | 2 | 3; label: string; teams: string[]; score: number; isAheadOnTime?: boolean };

const PLACE_LABELS = { 1: "Winner", 2: "1st runner-up", 3: "2nd runner-up" } as const;

export function podium(finalStandings: Standing[]): PodiumPlace[] {
  const places: PodiumPlace[] = [];
  let lastRank = 0;
  for (const entry of finalStandings) {
    const current = places.at(-1);
    if (current && entry.rank === lastRank) {
      current.teams.push(entry.name);
      continue;
    }
    if (places.length === 3) break;
    const place = (places.length + 1) as PodiumPlace["place"];
    places.push({ place, label: PLACE_LABELS[place], teams: [entry.name], score: entry.score });
    lastRank = entry.rank;
  }
  for (const place of places) {
    const lastTeam = finalStandings.findLast((entry) => entry.rank === finalStandings.find((other) => other.name === place.teams[0])?.rank);
    const next = lastTeam ? finalStandings[finalStandings.indexOf(lastTeam) + 1] : undefined;
    if (next && next.score === place.score) place.isAheadOnTime = true;
  }
  return places;
}
