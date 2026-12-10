import styles from "./index.module.scss";
import KeyboardLetter from "../KeyboardLetter";
import { LetterStatusObject } from "@/app/types/types";
import { LetterStatus } from "@/app/types/enums";

const LETTER_ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
] as const;

type KeyboardProps = {
  letterStatus: LetterStatusObject;
  playPointSound: (status: LetterStatus) => void;
};

const Keyboard = ({
  letterStatus,
  playPointSound
}: KeyboardProps) => {
  return (
    <div className={styles.keyboard}>
      {LETTER_ROWS.map((row) => (
        <div className={styles.row} key={row.join("")}>
          {row.map(
            (letter) =>
              letterStatus[letter] !== undefined && (
                <KeyboardLetter
                  key={letter}
                  letter={letter}
                  status={letterStatus[letter]}
                  playPointSound={playPointSound}
                />
              )
          )}
        </div>
      ))}
    </div>
  );
};

export default Keyboard;
