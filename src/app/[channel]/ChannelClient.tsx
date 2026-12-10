"use client";

import { useState, useEffect, useEffectEvent } from "react";
import Link from "next/link";
import tmi, { Client } from "tmi.js";
import styles from "../page.module.scss";
import Game from "@/app/components/Game";

const CONNECTION_RETRY_INTERVAL = 500;
const MAX_CONNECTION_TRIES = 5;

type ConnectionStatus = "connecting" | "connected" | "failed";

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

type ChannelClientProps = {
  channel: string; // Already validated and lower case
};

const ChannelClient = ({ channel }: ChannelClientProps) => {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [client, setClient] = useState<Client | null>(null); // Only set once connected
  const [attempt, setAttempt] = useState(0); // Increased to retry the connection

  const onConnected = useEffectEvent((connectedClient: Client) => {
    setClient(connectedClient);
    setStatus("connected");
  });

  const onConnectionFailed = useEffectEvent((failedClient: Client) => {
    failedClient.disconnect().catch(() => {}); // Stop tmi.js from retrying in the background
    setStatus("failed");
  });

  const retry = () => {
    setStatus("connecting");
    setAttempt((previousAttempt) => previousAttempt + 1);
  };

  /**
   * Connect to the channel, and disconnect when it changes, on retry, or when the page unmounts
   */
  useEffect(() => {
    const newClient = new tmi.Client({
      channels: [channel],
    });

    // Failures are reported by the polling below, so the promise's own error isn't needed
    newClient.connect().catch(() => {});
    const stopPolling = startConnectionPolling(
      newClient,
      () => onConnected(newClient),
      () => onConnectionFailed(newClient)
    );

    return () => {
      stopPolling();
      newClient.disconnect().catch(() => {}); // Rejects if already disconnected
    };
  }, [channel, attempt]);

  return (
    <main className={styles.main}>
      {status === "connected" ? (
        <Game client={client} />
      ) : status === "connecting" ? (
        <span>Connecting to {channel}...</span>
      ) : (
        <div className={styles.error}>
          <p>
            Couldn&apos;t connect to the Twitch channel &quot;{channel}&quot;.
            Check the name is spelled correctly and try again.
          </p>
          <div className={styles.errorActions}>
            <button className={styles.button} onClick={retry}>
              Try again
            </button>
            <Link className={styles.link} href="/">
              Choose a different channel
            </Link>
          </div>
        </div>
      )}
    </main>
  );
};

export default ChannelClient;
