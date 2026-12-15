// The word set the game uses. To play with a different word length, change this import
// (e.g. to "@/app/data/6letters"); the word length and everything that uses it follow.
import { answers, guesses } from "@/app/data/5letters";

export const WORD_LENGTH = answers[0].length; // Length of the solution and valid guesses
export const VALID_GUESSES = new Set(guesses);

/**
 * Pick a random answer, never repeating the previous one
 *
 * @param {string} previousAnswer - The answer to avoid
 * @returns {string} - The new answer
 */
export const pickRandomAnswer = (previousAnswer = ""): string => {
  let newWord = previousAnswer;
  while (newWord === previousAnswer) {
    newWord = answers[Math.floor(Math.random() * answers.length)];
  }
  return newWord;
};
