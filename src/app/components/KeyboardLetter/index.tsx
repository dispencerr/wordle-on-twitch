import { useState, useEffect, useEffectEvent, useRef, RefObject } from "react";
import styles from "./index.module.scss";
import { gsap } from "gsap";
import { LetterStatus } from "@/app/types/enums";

type KeyboardLetterProps = {
  letter: string;
  status: LetterStatus;
  playPointSound: (status: LetterStatus) => void;
};

const STATUS_CLASSES: Partial<Record<LetterStatus, string>> = {
  [LetterStatus.LetterInCorrectPlace]: styles.green,
  [LetterStatus.LetterInWrongPlace]: styles.yellow,
  [LetterStatus.LetterNotInWord]: styles.black
};


const KeyboardLetter = ({
  letter,
  status,
  playPointSound
}: KeyboardLetterProps) => {
  const scoreRef: RefObject<HTMLDivElement | null> = useRef(null);
  const [previousStatus, setPreviousStatus] = useState(status);
  const [scoreChangeAmount, setScoreChangeAmount] = useState<number>(0);

  // When the status changes, record how many points it was worth.
  // Done during render rather than in an effect, so the new amount is shown in the same render.
  // Each letter status has a corresponding value, so the difference between them is the score.
  if (status !== previousStatus) {
    setPreviousStatus(status);
    // A change back to "unset" means a new round started, so there's no score to show
    setScoreChangeAmount(
      status === LetterStatus.Unset ? 0 : status - previousStatus
    );
  }

  const getScoreClasses = (): string => {
    const statusClasses: Partial<Record<LetterStatus, string>> = {
      [LetterStatus.LetterInCorrectPlace]: styles.greenScore,
      [LetterStatus.LetterInWrongPlace]: styles.yellowScore,
    };

    return `${styles.score} ${statusClasses[status] || ""}`.trim();
  };

  const gsapContextRef = useRef<gsap.Context | null>(null); // Collects this letter's animations

  /**
   * Create a GSAP context for the lifetime of the component, and stop its animations on unmount.
   * Declared before the status effect so the context exists when the first animation runs.
   */
  useEffect(() => {
    const ctx = gsap.context(() => {});
    gsapContextRef.current = ctx;
    return () => ctx.kill();
  }, []);

  /**
   * Play the animation for the score event based on what the letter status has changed to
   *
   * @param {LetterStatus} status - The new letter status
   */
  const animateScore = useEffectEvent((status: LetterStatus) => {
    gsapContextRef.current?.add(() => {
      const score = scoreRef.current;
      const tl = gsap.timeline();
      tl.fromTo(score, { opacity: 0 }, { opacity: 0, duration: 0.5 });
      tl.fromTo(
        score,
        { opacity: 1, y: 0 },
        {
          opacity: 0,
          y: -30,
          ease: "linear",
          duration: 1.5,
          onStart: () => {
            playPointSound(status)
          },
        }
      );
    });
  });

  /**
   * When the letter status increases, play the scoring animation (text color is based on the new status)
   */
  useEffect(() => {
    if (status !== LetterStatus.Unset) {
      animateScore(status);
    }
  }, [status]);

  return (
    <div
      className={`${styles.letter} ${STATUS_CLASSES[status] ?? ""}`}
    >
      <div ref={scoreRef} className={getScoreClasses()}>
        +{scoreChangeAmount}
      </div>
      {letter}
    </div>
  );
};

export default KeyboardLetter;
