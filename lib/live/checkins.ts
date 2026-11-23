/**
 * "How's it going?" between rounds: one light, Kenyan-flavoured check-in per break, with 4 answers.
 * Unscored, just for the room. A fixed set, shuffled per game, so a night never repeats one.
 */
export type Checkin = { question: string; answers: [string, string, string, string] };

export const CHECKINS: Checkin[] = [
  {
    question: "How’s the quiz treating you so far?",
    answers: ["Tuko sawa, we’re cruising", "Pole pole, we’re getting there", "Our brains are on Safaricom 3G", "We came for the chips, honestly"],
  },
  {
    question: "Be honest: how did that last round go?",
    answers: ["We ate and left no crumbs", "Hapo tulichanganyikiwa kidogo", "We guessed like it was KCPE multiple choice", "Next round is ours, sema amen"],
  },
  {
    question: "Your team’s mood right now?",
    answers: ["Confident like a matatu driver on Thika Road", "Calm like Sunday morning", "Stressed like end month", "Hungry. Bring the nyama choma"],
  },
  {
    question: "How sure were you on your answers?",
    answers: ["100%, put it on the news", "Asilimia hamsini, fifty-fifty", "We consulted the ancestors", "We just liked how it sounded"],
  },
  {
    question: "Who’s carrying your team tonight?",
    answers: ["The one who reads every headline", "The quiet one in the corner", "Google, if we’re honest… (we’re not)", "Nobody. We’re a democracy of confusion"],
  },
  {
    question: "Rate the questions so far:",
    answers: ["Easy like ugali and sukuma", "Spicy like pilipili", "Tough like Nairobi rent", "Who wrote these, an examiner?"],
  },
  {
    question: "What’s your strategy for the next round?",
    answers: ["Focus mode: phones down", "Trust the first answer", "Let the loudest person decide", "Pray and press submit"],
  },
  {
    question: "How’s the team chemistry?",
    answers: ["Tight like a harambee committee", "Some disagreements, but we move", "We’re arguing like a WhatsApp family group", "We’ve stopped talking to Kevin"],
  },
  {
    question: "How are you feeling about the leaderboard?",
    answers: ["Top spot, tunakuja na mbio", "Middle of the pack, chilling", "We’re at the bottom, but it’s a vibe", "Leaderboard? We don’t look"],
  },
  {
    question: "That last round was…",
    answers: ["Sweet like chai ya saa nne", "Okay-okay, nothing much", "Long like the queue at Huduma Centre", "Pure confusion, like a roundabout at rush hour"],
  },
  {
    question: "Energy check! Where are you at?",
    answers: ["Full charge, like a new phone", "Half battery, still going", "Low battery mode activated", "Need a mandazi to continue"],
  },
  {
    question: "If your team were a matatu, which one?",
    answers: ["The loud one with graffiti and music", "The clean, on-time one (rare)", "The one stuck at the stage waiting to fill up", "The one that took a shortcut and got lost"],
  },
];

/** A stable shuffle of the check-ins for a game, from its id: the same on every screen, different per game. */
function orderFor(gameId: string): number[] {
  let seed = 0;
  for (const character of gameId) seed = (seed * 31 + character.charCodeAt(0)) >>> 0;
  const order = CHECKINS.map((_, index) => index);
  for (let index = order.length - 1; index > 0; index--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const other = seed % (index + 1);
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
}

/** The check-in for the break after a round: different for each break in a game (up to the set's size). */
export function checkinFor(gameId: string, roundNumber: number): Checkin {
  const order = orderFor(gameId);
  return CHECKINS[order[roundNumber % order.length]];
}

export type CheckinTally = { question: string; answers: { text: string; count: number }[] };

/** The break's check-in with teams per answer (counts in answer order). */
export function checkinTally(gameId: string, roundNumber: number, counts: number[]): CheckinTally {
  const checkin = checkinFor(gameId, roundNumber);
  return { question: checkin.question, answers: checkin.answers.map((text, index) => ({ text, count: counts[index] ?? 0 })) };
}
