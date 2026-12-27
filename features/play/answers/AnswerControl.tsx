import type { ComponentType } from "react";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { type AnswerProps } from "./answerTypes";
import { ButtonAnswer, CheckboxAnswer } from "./ChoiceAnswer";
import { MusicAnswer } from "./MusicAnswer";
import { ReorderAnswer } from "./ReorderAnswer";
import { TextAnswer } from "./TextAnswer";

const ANSWER_COMPONENTS: Record<CurrentQuestion["type"], ComponentType<AnswerProps>> = {
  button: ButtonAnswer,
  checkbox: CheckboxAnswer,
  reorder: ReorderAnswer,
  range: TextAnswer,
  typeanswer: TextAnswer,
  music: MusicAnswer,
};

/** Picks the answer control for the question type. */
export function AnswerControl(props: Readonly<AnswerProps>) {
  const Answer = ANSWER_COMPONENTS[props.question.type];
  return <Answer {...props} />;
}
