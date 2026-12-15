"use client";
import { useState, useEffect, useEffectEvent, useReducer, useRef } from "react";
import styles from "./index.module.scss";
import Scoreboard from "../Scoreboard";
import Keyboard from "../Keyboard";
import BigLetters from "../BigLetters";
import WordBlock from "../WordBlock";
import EntryField from "../EntryField";
import answerList from "@/app/data/5letters/solutionwords.json";
import wordList from "@/app/data/5letters/words.json";
import { LetterStatus } from "@/app/types/enums";
import { ChatUserstate, Client } from "tmi.js";
import { createRoundState, roundReducer } from "@/app/lib/round";

import { Chat, Sound, TimeoutStatusObject } from "@/app/types/types";

const SOUNDS = {
  whooshSound: { file: "/sounds/whoosh.wav", volume: 0.5 },
  pointSound1: { file: "/sounds/coin3.wav", volume: 0.3 },
  pointSound2: { file: "/sounds/coin2.wav", volume: 0.4 },
  pointSound3: { file: "/sounds/coin.wav", volume: 0.5 },
  cardSound: { file: "/sounds/card.wav", volume: 1.0 },
  winSound: { file: "/sounds/success.wav", volume: 0.5 },
} as const;

const BETWEEN_ROUND_DELAY = 4500;
const TIMEOUT_LENGTH = 3000; // How long a user is timed out for, in milliseconds

/**
 * Load the sounds into the game
 */
const preloadSounds = () => {
  Object.values(SOUNDS).forEach((sound) => {
    const audio = new Audio(sound.file);
    audio.volume = sound.volume;
    audio.preload = "auto";
  });
};

/**
 * Start an audio element, ignoring the browser blocking it.
 * Browsers block sound until the user has interacted with the page (e.g. when a channel page is
 * opened directly in a tab). OBS browser sources allow it, so this only affects normal browsers.
 *
 * @param {HTMLAudioElement} audio - The audio to play
 */
const tryToPlay = (audio: HTMLAudioElement): void => {
  audio.play().catch((error: unknown) => {
    if (error instanceof DOMException && error.name === "NotAllowedError") return;
    console.warn("Could not play sound", error);
  });
};

/**
 * Play a given sound
 *
 * @param {Sound} soundObject - Sound to be played
 */
const playSound = (soundObject: Sound): void => {
  const soundFile = new Audio(soundObject.file);
  soundFile.volume = soundObject.volume;
  tryToPlay(soundFile);
};

const playPointSound = (status: LetterStatus): void => {
  switch (status) {
    case LetterStatus.LetterNotInWord:
      playSound(SOUNDS.pointSound1)
      break;
    case LetterStatus.LetterInWrongPlace:
      playSound(SOUNDS.pointSound2)
      break;
    case LetterStatus.LetterInCorrectPlace:
      playSound(SOUNDS.pointSound3)
      break;
  }
}

const VALID_GUESSES = new Set(wordList);
const WORD_LENGTH = 5; // Length of the solution and valid guesses

/**
 * Pick a random answer, never repeating the previous one
 *
 * @param {string} previousAnswer - The answer to avoid
 * @returns {string} - The new answer
 */
const pickRandomAnswer = (previousAnswer = ""): string => {
  let newWord = previousAnswer;
  while (newWord === previousAnswer) {
    newWord = answerList[Math.floor(Math.random() * answerList.length)];
  }
  return newWord;
};

type GameProps = {
  client: Client | null;
};

const Game = ({ client }: GameProps) => {
  const [round, dispatch] = useReducer(roundReducer, undefined, () =>
    createRoundState(pickRandomAnswer())
  ); // The answer, guesses, letter statuses and scores; all scoring happens in roundReducer
  const { answer, guesses, letterStatus, letterFoundArray, userScores, isWordFound } = round;
  const [timeoutStatus, setTimeoutStatus] = useState<TimeoutStatusObject>(
    {}
  ); // Object tracking the timeout status of each user
  const timeoutsRef = useRef(new Set<number>()); // Pending timeouts, cleared on unmount

  /**
   * setTimeout that is automatically cancelled if the game unmounts before it fires
   *
   * @param {() => void} callback - Function to run after the delay
   * @param {number} delay - Delay in milliseconds
   */
  const scheduleTimeout = (callback: () => void, delay: number) => {
    const id = window.setTimeout(() => {
      timeoutsRef.current.delete(id);
      callback();
    }, delay);
    timeoutsRef.current.add(id);
  };

  /**
   * Clear any pending timeouts when the game unmounts
   */
  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      timeouts.forEach((id) => window.clearTimeout(id));
      timeouts.clear();
    };
  }, []);

  /**
   * Time out a user, preventing them from guessing for the TIMEOUT_LENGTH variable
   *
   * @param {string} user - user to time out
   */
  const timeoutUser = (user: string) => {
    setTimeoutStatus((prevObject) => ({
      ...prevObject,
      [user]: true,
    }));
    scheduleTimeout(() => {
      setTimeoutStatus((prevObject) => ({
        ...prevObject,
        [user]: false,
      }));
    }, TIMEOUT_LENGTH);
  };

  /**
   * Start a new round a few seconds after the word is solved
   */
  useEffect(() => {
    if (!isWordFound) return;

    const id = window.setTimeout(() => {
      dispatch({ type: "newRound", answer: pickRandomAnswer(answer) });
      setTimeoutStatus({});
    }, BETWEEN_ROUND_DELAY);

    return () => window.clearTimeout(id);
  }, [isWordFound, answer]);

  /**
   * Run checks on the new chat message and, if a valid guess, send it to the round reducer for scoring.
   * The reducer checks again that the word is unsolved and not yet guessed, using the latest state,
   * in case several messages arrive before the next render.
   *
   * @param {Chat} newChat - The chat that is being checked for validity
   */
  const handleChatEntry = (newChat: Chat) => {
    const chat = { ...newChat, word: newChat.word.trim() };
    const { word, user } = chat;

    if (
      !timeoutStatus[user] && // User is not timed out
      !isWordFound && // Word hasn't already been found this round
      word.length === WORD_LENGTH && // Word is the correct length
      !guesses.some((guess) => guess.chat.word === word) && // Word isn't already guessed
      VALID_GUESSES.has(word) // Word is in the valid word list
    ) {
      dispatch({ type: "guess", chat });
      timeoutUser(user);
    }
  };

  /**
   * Play the "cardSound" once for each letter in the word
   */
  const playCardSounds = () => {
    let count = WORD_LENGTH;

    const cardSoundFile = new Audio(SOUNDS.cardSound.file);
    cardSoundFile.volume = SOUNDS.cardSound.volume;

    const playCardSound = () => {
      cardSoundFile.currentTime = 0;
      tryToPlay(cardSoundFile);

      count -= 1;
      if (count > 0) {
        scheduleTimeout(playCardSound, 100);
      }
    };

    playCardSound();
  };

  const onChatMessage = useEffectEvent((newChat: Chat) => {
    handleChatEntry(newChat);
  });

  /**
   * Listen for chat messages
   */
  useEffect(() => {
    if (!client) return;

    const onMessage = (_channel: string, tags: ChatUserstate, message: string) => {
      onChatMessage({
        word: message.trim().toLowerCase(),
        user: tags["display-name"] || "User",
        color: tags.color || "#FFFFFF",
        isMod: tags.mod === true || tags.badges?.broadcaster === "1",
      });
    };

    client.on("message", onMessage);

    return () => {
      client.removeListener("message", onMessage);
    };
  }, [client]);

  /**
   * Preload the sounds once when the game starts
   */
  useEffect(() => {
    preloadSounds();
  }, []);

  return (
    <div className={styles.gameContainer}>
      <div className={styles.leftContainer}>
        <Scoreboard userScores={userScores} />
      </div>
      <div className={styles.middleContainer}>
        <div className={styles.header}>
          <h1>Wordle on Twitch</h1>
          <h2>https://wordle-on-twitch.vercel.app/</h2>
        </div>
        <BigLetters
          answer={answer}
          letterFoundArray={letterFoundArray}
          isWordFound={isWordFound}
          playCardSounds={playCardSounds}
        />
        <Keyboard
          letterStatus={letterStatus}
          playPointSound={playPointSound}
        />
      </div>
      <div className={styles.rightContainer}>
        <div className={styles.wordBlockContainer}>
          {guesses.map((guess, index) => (
            <WordBlock
              key={index}
              chat={guess.chat}
              statuses={guess.statuses}
              isCorrectAnswer={guess.isCorrect}
              timeoutLength={TIMEOUT_LENGTH}
              playWinSound={() => playSound(SOUNDS.winSound)}
              playWhooshSound={() => playSound(SOUNDS.whooshSound)}
            />
          ))}
        </div>
        {!client && (
          <EntryField
            handleChatEntry={handleChatEntry}
            wordLength={WORD_LENGTH}
          />
        )}
      </div>
    </div>
  );
};

export default Game;
