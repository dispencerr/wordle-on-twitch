import { LetterStatus } from "@/app/types/enums";
import {
  Chat,
  LetterStatusObject,
  UserScoresObject,
} from "@/app/types/types";
import { evaluateGuess, markFoundLetters, scoreLetters } from "./scoring";

const KEYBOARD_LETTERS = "qwertyuiopasdfghjklzxcvbnm";

export type Guess = {
  chat: Chat;
  statuses: LetterStatus[]; // The status of each letter in the guess
  isCorrect: boolean;
};

export type RoundState = {
  answer: string; // The current word solution
  guesses: Guess[]; // All valid guesses this round, in order
  letterStatus: LetterStatusObject; // The status of each keyboard letter this round
  letterFoundArray: boolean[]; // Whether each letter of the answer has been found
  userScores: UserScoresObject; // The score of each user, kept between rounds
  isWordFound: boolean; // True after the word is solved, blocking guesses until the next round
};

export type RoundAction =
  | { type: "guess"; chat: Chat }
  | { type: "newRound"; answer: string };

/**
 * Status of every keyboard letter at the start of a round, all set as "unset"
 */
const createLetterStatus = (): LetterStatusObject =>
  Object.fromEntries(
    KEYBOARD_LETTERS.split("").map((letter) => [letter, LetterStatus.Unset])
  );

/**
 * Round state for a fresh round with the given answer
 *
 * @param {string} answer - The answer for the round
 * @param {UserScoresObject} userScores - Scores carried over from earlier rounds
 */
export const createRoundState = (
  answer: string,
  userScores: UserScoresObject = {}
): RoundState => ({
  answer,
  guesses: [],
  letterStatus: createLetterStatus(),
  letterFoundArray: Array(answer.length).fill(false),
  userScores,
  isWordFound: false,
});

/**
 * Apply a valid guess: score it, update the keyboard and big letters, and award the solve bonus.
 * Ignores the guess if the word is already solved or was already guessed this round,
 * so messages handled in the same batch can't both count.
 *
 * @param {RoundState} state - The round before the guess
 * @param {Chat} chat - The chat message containing the guess
 */
const applyGuess = (state: RoundState, chat: Chat): RoundState => {
  const word = chat.word;
  if (state.isWordFound || state.guesses.some((g) => g.chat.word === word)) {
    return state;
  }

  const statuses = evaluateGuess(word, state.answer);
  const isCorrect = word === state.answer;
  const { letterStatus, points } = scoreLetters(state.letterStatus, word, statuses);
  const solveBonus = isCorrect ? word.length : 0;
  const newGuess: Guess = { chat, statuses, isCorrect };

  return {
    ...state,
    guesses: [...state.guesses, newGuess],
    letterStatus,
    letterFoundArray: markFoundLetters(state.letterFoundArray, statuses),
    userScores: {
      ...state.userScores,
      [chat.user]: (state.userScores[chat.user] ?? 0) + points + solveBonus,
    },
    isWordFound: isCorrect,
  };
};

export const roundReducer = (state: RoundState, action: RoundAction): RoundState => {
  switch (action.type) {
    case "guess":
      return applyGuess(state, action.chat);
    case "newRound":
      return createRoundState(action.answer, state.userScores);
  }
};
