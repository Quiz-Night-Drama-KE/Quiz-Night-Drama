import type { ComponentType } from "react";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { type AnswerProps } from "./answerTypes";
import { ButtonAnswer, CheckboxAnswer } from "./ChoiceAnswer";
import { InfoSlideAnswer } from "./InfoSlideAnswer";
import { ReorderAnswer } from "./ReorderAnswer";
import { TextAnswer } from "./TextAnswer";

const ANSWER_COMPONENTS: Partial<Record<CurrentQuestion["type"], ComponentType<AnswerProps>>> = {
  button: ButtonAnswer,
  checkbox: CheckboxAnswer,
  reorder: ReorderAnswer,
  range: TextAnswer,
  typeanswer: TextAnswer,
};

/** Picks the answer control for the question type; anything else is an info slide. */
export function AnswerControl(props: Readonly<AnswerProps>) {
  const Answer = ANSWER_COMPONENTS[props.question.type] ?? InfoSlideAnswer;
  return <Answer {...props} />;
}
