import React from "react";
import styles from "./index.module.scss";
import { LetterStatus } from "@/app/types/enums";

type WordLetterProps = {
  status: LetterStatus;
  letter: string;
  length: number;
};

const STATUS_CLASSES: Partial<Record<LetterStatus, string>> = {
  [LetterStatus.LetterInCorrectPlace]: styles.green,
  [LetterStatus.LetterInWrongPlace]: styles.yellow,
};

const WordLetter = ({ letter, status, length }: WordLetterProps) => {
  return (
    <div
      className={`${styles.letter} ${STATUS_CLASSES[status] ?? ""}`}
      style={
        {
          "--w": `calc(min(60px, 3.75vw) * 5 / ${length})`,
        } as React.CSSProperties
      }
    >
      {letter}
    </div>
  );
};

export default WordLetter;
