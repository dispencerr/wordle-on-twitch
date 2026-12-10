"use client";
import { useState, useEffect, useEffectEvent, useRef } from "react";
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

import {
  Chat,
  LetterStatusObject,
  Sound,
  TimeoutStatusObject,
  UserScoresObject,
} from "@/app/types/types";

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
const KEYBOARD_LETTERS = "qwertyuiopasdfghjklzxcvbnm";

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

/**
 * Status of every keyboard letter at the start of a round, all set as "unset"
 */
const createLetterStatus = (): LetterStatusObject =>
  Object.fromEntries(
    KEYBOARD_LETTERS.split("").map((letter) => [letter, LetterStatus.Unset])
  );

/**
 * Found status of each letter of the answer at the start of a round, all not found
 */
const createLetterFoundArray = (): boolean[] => Array(WORD_LENGTH).fill(false);

type GameProps = {
  client: Client | null;
};

const Game = ({ client }: GameProps) => {
  const [answer, setAnswer] = useState(() => pickRandomAnswer()); // The current word solution
  const [guessArray, setGuessArray] = useState<string[]>([]); // Array of all words guessed this round
  const [chatArray, setChatArray] = useState<Chat[]>([]); // Array of all valid chat guesses (as chat objects) this round
  const [letterFoundArray, setLetterFoundArray] = useState(createLetterFoundArray); // Array detecting the found status of each individual letter in the solution
  const [letterStatus, setLetterStatus] = useState(createLetterStatus); // Object tracking the status of each letter in the alphabet for this round
  const [timeoutStatus, setTimeoutStatus] = useState<TimeoutStatusObject>(
    {}
  ); // Object tracking the timeout status of each user
  const [userScores, setUserScores] = useState<UserScoresObject>({}); // Object tracking the scores of each user
  const [isWordFound, setIsWordFound] = useState(false); // Turns true after the word has been solved, blocking guesses until the round is reset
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
   * Update the object keeping track of whether or not each letter in the answer has been "found". Used to update the big letter visual.
   * Each time a word is guessed, it calls this function, passing on the status of each of the letters in the word. If any of them are "LetterInCorrectPlace",
   * then that letter has been found, and the state will be updated accordingly.
   * It never changes it back to false because you cannot "unfind" a letter. (initializeLetterFoundArray is used to reset after the word is found)
   * false = letter not yet found (default state)
   * true = letter in correct place
   *
   * @param {LetterStatus[]} statusFromGuess - The array of letter statuses from a guess.
   */
  const updateLetterFoundArray = (statusFromGuess: LetterStatus[]) => {
    const tempLetterFoundArray = [...letterFoundArray];
    for (let i = 0; i < statusFromGuess.length; i++) {
      if (statusFromGuess[i] === LetterStatus.LetterInCorrectPlace) {
        tempLetterFoundArray[i] = true;
      }
    }
    setLetterFoundArray([...tempLetterFoundArray]);
  };

  /**
   * When a word is guessed, the WordBlock component gets the letter status of each letter in the guess and passes it to this function,
   * which updates the state if a letter's status has increased.
   * The letter "status" increases by 1 in the following order, and the user is given points based on the jump between statuses:
   * 0 = unset (default state)
   * 1 = letter not in word
   * 2 = letter in wrong place
   * 3 = letter in correct place
   *
   * @param {LetterStatusObject} statusObject - The object containing the letter state of the letters from a guess
   * @param {string} user - The user who made the guess and whose score will be updated
   */
  const updateLetterStatus = (
    statusObject: LetterStatusObject,
    user: string
  ) => {
    let scoreChange = 0;

    Object.keys(statusObject).forEach((letter) => {
      if (letterStatus[letter] < statusObject[letter]) {
        // Only update if the status has increased in value
        const letterDifference = statusObject[letter] - letterStatus[letter];
        scoreChange += letterDifference;
        setLetterStatus((prevObject) => ({
          ...prevObject,
          [letter]: statusObject[letter],
        }));
      }
    });
    updateScore(user, scoreChange);
  };

  /**
   * Increase a user's score by a given amount
   *
   * @param {string} user - User whose score will change
   * @param {number} scoreChange - Interval to increase the score by
   */
  const updateScore = (user: string, scoreChange: number) => {
    const currentScore = userScores[user] || 0;
    const newScore = currentScore + scoreChange;
    setUserScores((prevObject) => ({
      ...prevObject,
      [user]: newScore,
    }));
  };

  /**
   * Reset the game board after a word is solved
   */
  const reset = () => {
    setAnswer((previousAnswer) => pickRandomAnswer(previousAnswer));
    setGuessArray([]);
    setChatArray([]);
    setLetterStatus(createLetterStatus());
    setLetterFoundArray(createLetterFoundArray());
    setIsWordFound(false);
    setTimeoutStatus({});
  };

  /**
   * Process a chat object containing a valid guess, updating the guess and chat arrays and checking if the word was solved.
   *
   * @param {Chat} newChat - The chat object containing the valid guess
   */
  const handleValidGuess = (newChat: Chat) => {
    const word = newChat.word.trim();

    setGuessArray((prevGuessArray) => [...prevGuessArray, word]);
    setChatArray((prevChatArray) => [...prevChatArray, newChat]);
    timeoutUser(newChat.user);

    if (word === answer) {
      //If it's the correct answer, prevent subsequent guesses and reset the game board
      setIsWordFound(true); // prevent subsequent guesses until the game has reset
      updateScore(newChat.user, WORD_LENGTH); // give bonus points for getting the answer
      scheduleTimeout(reset, BETWEEN_ROUND_DELAY);
    }
  };

  /**
   * Run checks on the new chat message and, if a valid guess, call handleValidGuess on it.
   *
   * @param {Chat} newChat - The chat that is being checked for validity
   */
  const handleChatEntry = (newChat: Chat) => {
    const { word, user } = newChat;

    if (
      !timeoutStatus[user] && // User is not timed out
      !isWordFound && // Word hasn't already been found this round
      word.length === WORD_LENGTH && // Word is the correct length
      !guessArray.includes(word) && // Word isn't already guessed
      VALID_GUESSES.has(word) // Word is in the valid word list
    ) {
      handleValidGuess(newChat);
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
          {chatArray.map((chatEntry, index) => (
            <WordBlock
              key={index}
              chat={chatEntry}
              timeoutLength={TIMEOUT_LENGTH}
              answer={answer}
              updateLetterStatus={updateLetterStatus}
              updateLetterFoundArray={updateLetterFoundArray}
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
