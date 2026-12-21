"use client";

import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { attentionFor, attentionInputProps, DraftInput, QuestionPart, replaceAt } from "../editor/QuestionPart";

type PartFieldsProps = {
  ids: string;
  name: "song" | "artist";
  label: string;
  placeholder: string;
  answer: string;
  alts: string[];
  onAnswer: (answer: string) => void;
  onAlts: (alts: string[]) => void;
  attention?: ReturnType<typeof attentionFor>;
};

/** The song or the artist: the answer, plus other spellings teams might type. */
export function PartFields({ ids, name, label, placeholder, answer, alts, onAnswer, onAlts, attention }: Readonly<PartFieldsProps>) {
  return (
    <QuestionPart tone="correct" label={label} labelFor={`${ids}-${name}`} hint="Spelling must match exactly" attention={attention}>
      <DraftInput id={`${ids}-${name}`} value={answer} placeholder={placeholder} onValueChange={onAnswer} {...attentionInputProps(attention)} />
      {alts.map((alt, index) => (
        <DraftInput
          key={`${ids}-${name}-alt-${index}`}
          value={alt}
          placeholder="Other spelling, optional"
          aria-label={`Other accepted ${name} ${index + 1}`}
          onValueChange={(value) => onAlts(replaceAt(alts, index, value))}
        />
      ))}
      <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => onAlts([...alts, ""])}>
        <PlusIcon aria-hidden />
        Add a spelling
      </Button>
    </QuestionPart>
  );
}
