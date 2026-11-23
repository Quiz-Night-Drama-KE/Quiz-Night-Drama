import type { Question } from "@/lib/questions/types";

export type DemoRound = { topic: string; questions: Question[] };

/** The venue name on the sample night. It isn't saved as a venue of its own. */
export const DEMO_VENUE = "Demo venue";
export const DEMO_TITLE = "Demo night: Kenya";
export const DEMO_QUESTION_SECONDS = 20;

/** Two short rounds of Kenyan-flavoured questions: single choice, typed answer and number. All answers are long-settled facts. */
export const DEMO_ROUNDS: DemoRound[] = [
  {
    topic: "Know Kenya",
    questions: [
      { type: "button", text: "What is the capital city of Kenya?", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"], answer: "Nairobi" },
      { type: "button", text: "Which is the highest mountain in Kenya?", options: ["Mount Kenya", "Mount Elgon", "Mount Longonot", "Mount Kilimanjaro"], answer: "Mount Kenya" },
      { type: "typeanswer", text: "Which ocean borders Kenya's coast?", answer: "Indian Ocean", alts: ["Indian"] },
      { type: "typeanswer", text: "Which lake, the largest in Africa, does Kenya share with Uganda and Tanzania?", answer: "Lake Victoria", alts: ["Victoria"] },
      { type: "range", text: "In what year did Kenya become independent?", value: 1963, min: 1963, max: 1963 },
    ],
  },
  {
    topic: "Food, sport and wildlife",
    questions: [
      { type: "button", text: "Ugali is mainly made from what?", options: ["Maize flour", "Rice", "Potatoes", "Bananas"], answer: "Maize flour" },
      { type: "button", text: "Which animals cross the Mara River in the Great Migration?", options: ["Wildebeest", "Elephants", "Giraffes", "Lions"], answer: "Wildebeest" },
      { type: "typeanswer", text: "Which Kenyan runner ran a marathon in under two hours in Vienna in 2019?", answer: "Eliud Kipchoge", alts: ["Kipchoge"] },
      { type: "typeanswer", text: "What is the Swahili word for “thank you”?", answer: "Asante", alts: ["Asante sana"] },
      { type: "range", text: "How many countries share a land border with Kenya?", value: 5, min: 5, max: 5 },
    ],
  },
];
