"use client";

import { useState, useEffect, useEffectEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./page.module.scss";
import Game from "@/app/components/Game";
import StartingScreen from "@/app/components/StartingScreen";
import tmi, { Client } from "tmi.js";

const CONNECTION_RETRY_INTERVAL = 500;
const MAX_CONNECTION_TRIES = 5;

/**
 * Poll until the client has joined its channel, giving up after MAX_CONNECTION_TRIES
 *
 * @param {Client} client - The client to check
 * @param {() => void} onConnected - Called once the client has joined the channel
 * @param {() => void} onFailed - Called if the client never joins the channel
 * @returns {() => void} - Function that stops polling
 */
const startConnectionPolling = (
  client: Client,
  onConnected: () => void,
  onFailed: () => void
): (() => void) => {
  let connectionTries = 0;

  const interval = setInterval(() => {
    if (client.getChannels().length > 0) {
      clearInterval(interval);
      onConnected();
    } else if (connectionTries >= MAX_CONNECTION_TRIES) {
      clearInterval(interval);
      onFailed();
    } else {
      connectionTries++;
    }
  }, CONNECTION_RETRY_INTERVAL);

  return () => clearInterval(interval);
};

export default function HomeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Start connecting straight away if the URL already names a channel
  const [channel, setChannel] = useState<string | null>(
    () => searchParams.get("channel")?.toLowerCase() || null
  );
  const [client, setClient] = useState<Client | null>(null); // Only set once connected
  const [isConnected, setIsConnected] = useState(false);
  const isConnecting = Boolean(channel) && !isConnected;

  const playOffline = (): void => {
    setIsConnected(true);
  };

  /**
   * Show the game and put the channel in the URL so the page can be reloaded or shared
   */
  const onConnected = useEffectEvent((connectedClient: Client) => {
    setClient(connectedClient);
    setIsConnected(true);

    const params = new URLSearchParams(searchParams.toString());
    params.set("channel", connectedClient.getChannels()[0].slice(1));
    router.replace(`?${params.toString()}`);
  });

  /**
   * Go back to the starting screen and remove the channel from the URL
   */
  const onConnectionFailed = useEffectEvent(() => {
    alert("Connection failed");
    setChannel(null);

    const params = new URLSearchParams(searchParams.toString());
    params.delete("channel");
    const newUrl = params.toString() ? `?${params}` : "/";
    router.replace(newUrl);
  });

  /**
   * Connect to the chosen channel, and disconnect when it changes or the page unmounts
   */
  useEffect(() => {
    if (!channel) return;

    const newClient = new tmi.Client({
      channels: [channel],
    });

    newClient.connect();
    const stopPolling = startConnectionPolling(
      newClient,
      () => onConnected(newClient),
      () => onConnectionFailed()
    );

    return () => {
      stopPolling();
      newClient.disconnect();
    };
  }, [channel]);

  return (
    <main className={styles.main}>
      {isConnected ? (
        <Game client={client} />
      ) : isConnecting ? (
        <span>Connecting...</span>
      ) : (
        <>
          <StartingScreen
            connectToChannel={setChannel}
            playOffline={playOffline}
          />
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
