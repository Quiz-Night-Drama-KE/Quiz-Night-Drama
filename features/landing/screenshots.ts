/**
 * The landing page's product screenshots, captured from a test game with sample teams.
 * `src` stays null until the capture exists in public/landing/; the frame then shows its caption only.
 */
export type Screenshot = { src: string | null; alt: string; width: number; height: number };

export const SCREENSHOTS = {
  hostPhone: {
    src: null,
    alt: "The host's phone during a question: the question, how many teams have answered, and the button to reveal the answer.",
    width: 390,
    height: 844,
  },
  venueScreen: {
    src: null,
    alt: "The venue screen during a question: the question in large type, the countdown, and the fastest teams with their avatars.",
    width: 1920,
    height: 1080,
  },
  teamPhone: {
    src: null,
    alt: "A team's phone: their avatar and name, the question, and a box to type the answer.",
    width: 390,
    height: 844,
  },
  joinPhone: {
    src: null,
    alt: "A team joining on their phone: the game PIN, their team name and the avatar they picked.",
    width: 390,
    height: 844,
  },
  leaderboard: {
    src: null,
    alt: "The venue screen between rounds: teams ranked with their avatars and scores.",
    width: 1920,
    height: 1080,
  },
  drumroll: {
    src: null,
    alt: "The venue screen revealing an answer after the drumroll.",
    width: 1920,
    height: 1080,
  },
  aiQuestions: {
    src: null,
    alt: "Planning a night: AI-drafted questions waiting for the host to approve or edit.",
    width: 1440,
    height: 900,
  },
  importNights: {
    src: null,
    alt: "Importing a past quiz from a spreadsheet: questions reviewed one at a time before they join the library.",
    width: 1440,
    height: 900,
  },
} satisfies Record<string, Screenshot>;
