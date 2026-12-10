"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.scss";
import Game from "@/app/components/Game";
import StartingScreen from "@/app/components/StartingScreen";
import { isValidChannelName, normalizeChannelName } from "@/app/lib/channel";

export default function HomeClient() {
  const router = useRouter();
  const [isPlayingOffline, setIsPlayingOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Go to the channel's page, which connects to it
   *
   * @param {string} channelInput - The channel name as entered
   */
  const connectToChannel = (channelInput: string): void => {
    const channel = normalizeChannelName(channelInput);

    if (!isValidChannelName(channel)) {
      setError(
        "Twitch channel names can only contain letters, numbers and underscores."
      );
      return;
    }

    setError(null);
    router.push(`/${channel}`);
  };

  const playOffline = (): void => {
    setIsPlayingOffline(true);
  };

  return (
    <main className={styles.main}>
      {isPlayingOffline ? (
        <Game client={null} />
      ) : (
        <>
          <StartingScreen
            connectToChannel={connectToChannel}
            playOffline={playOffline}
          />
          {error && <p className={styles.error}>{error}</p>}
          <a
            className={styles.link}
            href="https://github.com/dispencerr/wordle-on-twitch"
          >
            Instructions & Source Code
          </a>
        </>
      )}
    </main>
  );
}
