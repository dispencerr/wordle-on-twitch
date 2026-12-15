import { LetterStatus } from "@/app/types/enums";
import { LetterStatusObject } from "@/app/types/types";

/**
 * Compare a guessed word with the answer and get the status of each letter in the guess
 *
 * @param {string} word - The guessed word
 * @param {string} answer - The answer
 * @returns {LetterStatus[]} - The status of each letter in the guess
 */
export const evaluateGuess = (word: string, answer: string): LetterStatus[] => {
  const wordLetterArray = word.split("");
  const answerCheckArray = answer.split("");
  const statusArray: LetterStatus[] = Array(word.length).fill(
    LetterStatus.LetterNotInWord
  ); // Assume all letters are incorrect by default

  // Loop through the letters and check if correct letter is in correct space
  for (let i = 0; i < wordLetterArray.length; i++) {
    if (wordLetterArray[i] === answerCheckArray[i]) {
      statusArray[i] = LetterStatus.LetterInCorrectPlace;
      answerCheckArray[i] = "-"; //Prevent further checks from counting this found letter
    }
  }
  // Loop through the letters and check if the letter exists in other spaces
  for (let i = 0; i < answerCheckArray.length; i++) {
    let letterFound = false;
    //Check other letters in answer
    for (let j = 0; j < wordLetterArray.length && !letterFound; j++) {
      if (
        wordLetterArray[i] === answerCheckArray[j] &&
        statusArray[i] !== LetterStatus.LetterInCorrectPlace
      ) {
        statusArray[i] = LetterStatus.LetterInWrongPlace;
        answerCheckArray[j] = "-";
        letterFound = true;
      }
    }
  }

  return statusArray;
};

/**
 * The result of applying one guess's letters to the keyboard
 */
export type LetterScoringResult = {
  letterStatus: LetterStatusObject; // Keyboard letter statuses after the guess
  points: number; // Points earned from letter statuses going up (not including the solve bonus)
};

/**
 * Apply a guess's letter statuses to the keyboard and work out the points earned.
 * A letter's status only ever goes up, in this order:
 * 0 = unset (default state)
 * 1 = letter not in word
 * 2 = letter in wrong place
 * 3 = letter in correct place
 * The guesser earns the size of each jump. If a letter appears more than once in the guess, its best status counts.
 *
 * @param {LetterStatusObject} letterStatus - The keyboard's letter statuses before the guess
 * @param {string} word - The guessed word
 * @param {LetterStatus[]} statuses - The status of each letter in the guess (from evaluateGuess)
 * @returns {LetterScoringResult} - The new keyboard letter statuses and the points earned
 */
export const scoreLetters = (
  letterStatus: LetterStatusObject,
  word: string,
  statuses: LetterStatus[]
): LetterScoringResult => {
  const newLetterStatus = { ...letterStatus };
  let points = 0;

  word.split("").forEach((letter, i) => {
    const current = newLetterStatus[letter] ?? LetterStatus.Unset;
    if (statuses[i] > current) {
      points += statuses[i] - current;
      newLetterStatus[letter] = statuses[i];
    }
  });

  return { letterStatus: newLetterStatus, points };
};

/**
 * Mark the answer's letters found by a guess. A found letter stays found.
 *
 * @param {boolean[]} letterFoundArray - Which letters of the answer were found before the guess
 * @param {LetterStatus[]} statuses - The status of each letter in the guess
 * @returns {boolean[]} - Which letters of the answer are found after the guess
 */
export const markFoundLetters = (
  letterFoundArray: boolean[],
  statuses: LetterStatus[]
): boolean[] =>
  letterFoundArray.map(
    (found, i) => found || statuses[i] === LetterStatus.LetterInCorrectPlace
  );
