import { useEffect, useEffectEvent, useRef, RefObject } from "react";
import styles from "./index.module.scss";
import WordLetter from "../WordLetter";
import CooldownTimer from "../CooldownTimer";
import { gsap } from "gsap";
import { LetterStatus } from "@/app/types/enums";
import { Chat } from "@/app/types/types";
import { adjustContrast } from "@/app/lib/color";

const BACKGROUND_COLOR = "#18181b";
const USERNAME_TRIM_CUTOFF = 10; // Don't trim the username if there's this many characters or less
const MAXIMUM_USERNAME_CHARACTERS = 7; // If the username is trimmed, only display this many characters

type WordBlockProps = {
  chat: Chat;
  statuses: LetterStatus[]; // The status of each letter in the guess, worked out by the game
  isCorrectAnswer: boolean;
  timeoutLength: number;
  playWinSound: () => void;
  playWhooshSound: () => void;
};

const WordBlock = ({
  chat,
  statuses,
  isCorrectAnswer,
  timeoutLength,
  playWinSound,
  playWhooshSound,
}: WordBlockProps) => {
  const { word, color, user } = chat;

  const wordLetterArray = word.split(""); // Array of each letter in the guess string
  const solveBonus = word.length; // Bonus points for solving the word
  const wordContainerRef: RefObject<HTMLDivElement | null> = useRef(null);
  const wordElementRef: RefObject<HTMLDivElement | null> = useRef(null);
  const solveBonusRef: RefObject<HTMLDivElement | null> = useRef(null);

  /**
   * Play the animation of the bonus points for solving the word
   */
  const animateSolveBonus = (): void => {
    const solveBonus = solveBonusRef.current;
    if (solveBonus) {
      const tl = gsap.timeline();
      tl.fromTo(solveBonus, { opacity: 0 }, { opacity: 0, duration: 1.5 });
      tl.fromTo(
        solveBonus,
        { opacity: 1, y: 0 },
        { opacity: 0, y: -30, ease: "linear", duration: 1.5 }
      );
    }
  };

  /**
   * Animate the word guess sliding in
   */
  const animateWordEntry = (): void => {
    const wordContainer = wordContainerRef.current;
    if (wordContainer) {
      gsap.fromTo(
        wordContainer,
        { maxHeight: 0 },
        {
          maxHeight: 80,
          ease: "linear",
          duration: 0.5,
          onStart: playWhooshSound,
        }
      );
    }
  };

  /**
   * Animate the letter wave on a correct guess
   */
  const animateLettersOnWin = (): void => {
    const wordElement = wordElementRef.current;
    const wordContainer = wordContainerRef.current;
    if (wordElement && wordElement.children && wordContainer) {
      const letters = wordElement.children;
      const tl = gsap.timeline();
      tl.fromTo(letters, { y: 0 }, { y: 0, duration: 1.5 });
      tl.fromTo(
        letters,
        { y: 0 },
        {
          y: -15,
          ease: "power2",
          duration: 0.45,
          stagger: 0.15,
          onStart: playWinSound,
        }
      );
      tl.fromTo(
        letters,
        { y: -15 },
        { y: 0, ease: "power2", duration: 0.25, stagger: 0.15, delay: -0.8 }
      );
    }
  };

  /**
   * Play the entry animations, plus the win animations if this guess is the answer
   */
  const playEntryAnimations = useEffectEvent((): void => {
    animateWordEntry();
    if (isCorrectAnswer) {
      animateLettersOnWin();
      animateSolveBonus();
    }
  });

  /**
   * Play the animations when the component is generated
   */
  useEffect(() => {
    // Collect the animations so they can be stopped on unmount
    const ctx = gsap.context(() => {
      playEntryAnimations();
    });

    return () => ctx.kill();
  }, []);

  return (
    <div className={styles.blockCont} ref={wordContainerRef}>
      <div className={styles.block}>
        {isCorrectAnswer ? (
          <div ref={solveBonusRef} className={styles.solveBonus}>
            +{solveBonus}
          </div>
        ) : (
          <CooldownTimer timeoutLength={timeoutLength} />
        )}
        <span className={styles.user} style={{ color: adjustContrast(color, BACKGROUND_COLOR) }}>
          {user.length <= USERNAME_TRIM_CUTOFF
            ? user
            : user.slice(0, MAXIMUM_USERNAME_CHARACTERS) + "..."}
        </span>
        <div className={styles.word} ref={wordElementRef}>
          {wordLetterArray.map((letter, index) => (
            <WordLetter
              key={index}
              letter={letter}
              status={statuses[index]}
              length={word.length}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default WordBlock;
