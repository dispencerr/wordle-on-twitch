import { RefObject, useEffect, useEffectEvent, useRef } from "react";
import styles from "./index.module.scss";
import BigLetter from "../BigLetterItem";
import { gsap } from "gsap";

type BigLettersProps = {
  answer: string;
  letterFoundArray: boolean[];
  isWordFound: boolean;
  playCardSounds: () => void;
};

const LETTER_MARGIN_RIGHT = "min(20px, 1.25vw)";

const BigLetters = ({
  answer,
  letterFoundArray,
  isWordFound,
  playCardSounds,
}: BigLettersProps) => {
  const answerLettersArray = answer.split("");
  const contRef: RefObject<HTMLDivElement | null> = useRef(null);

  /**
   * Animate the letters leaving the board
   */
  const bringLettersOut = useEffectEvent(() => {
    const letterContainer = contRef.current;
    if (letterContainer && letterContainer.children.length) {
      const letters = letterContainer.children;
      const tl = gsap.timeline();
      tl.fromTo(letters, { y: 0 }, { y: 0, ease: "power2", duration: 3.5 });
      tl.fromTo(
        letters,
        { y: 0 },
        {
          y: -200,
          ease: "sine.in",
          duration: 0.5,
          stagger: 0.1,
          onStart: playCardSounds,
        }
      );
    }
  });

  /**
   * Animate the letters entering the board
   */
  const bringLettersIn = useEffectEvent(() => {
    const letterContainer = contRef.current;
    if (letterContainer && letterContainer.children.length) {
      const letters = letterContainer.children;
      const tl = gsap.timeline();
      tl.fromTo(
        letters,
        { y: 200 },
        {
          y: 0,
          ease: "power2",
          duration: 0.75,
          stagger: 0.1,
          onStart: playCardSounds,
        }
      );
    }
  });

  /**
   * Bring the letters in or out when the value of isWordFound changes and when a new answer's letters are rendered.
   * bringLettersIn/bringLettersOut are effect events, so they always see the latest props and are not dependencies.
   */
  useEffect(() => {
    // Collect the animations so they can be stopped on cleanup
    const ctx = gsap.context(() => {
      if (isWordFound === false) {
        bringLettersIn();
      } else {
        bringLettersOut();
      }
    });

    return () => ctx.kill();
  }, [isWordFound, answer]);

  return (
    <div className={styles.bigLetters} ref={contRef}>
      {answerLettersArray.map((letter, index) => (
        <BigLetter
          key={index}
          letter={letter}
          isLetterFound={letterFoundArray[index]}
          width={`calc((100% - (${LETTER_MARGIN_RIGHT}*${answer.length - 1}))/${answer.length
            })`}
        />
      ))}
    </div>
  );
};

export default BigLetters;
