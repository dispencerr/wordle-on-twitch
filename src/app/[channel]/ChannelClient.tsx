"use client";

import { useState, useEffect, useEffectEvent } from "react";
import Link from "next/link";
import tmi, { Client } from "tmi.js";
import styles from "../page.module.scss";
import Game from "@/app/components/Game";

const CONNECTION_TIMEOUT = 3000; // How long to wait for the channel to be joined, in milliseconds

type ConnectionStatus = "connecting" | "connected" | "failed";

/**
 * Wait for the client to join its channel, giving up after CONNECTION_TIMEOUT
 *
 * @param {Client} client - The client to watch
 * @param {() => void} onConnected - Called as soon as the client has joined the channel
 * @param {() => void} onFailed - Called if the client hasn't joined in time
 * @returns {() => void} - Function that stops waiting
 */
const waitForJoin = (
  client: Client,
  onConnected: () => void,
  onFailed: () => void
): (() => void) => {
  const stopWaiting = () => {
    clearTimeout(timeout);
    client.removeListener("join", onJoin);
  };

  // tmi.js emits "join" for every user who joins; self is true when it's this client
  const onJoin = (_channel: string, _username: string, self: boolean) => {
    if (!self) return;
    stopWaiting();
    onConnected();
  };

  const timeout = setTimeout(() => {
    stopWaiting();
    onFailed();
  }, CONNECTION_TIMEOUT);

  client.on("join", onJoin);

  return stopWaiting;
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
    failedClient.disconnect().catch(() => { }); // Stop tmi.js from retrying in the background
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

    // Listen before connecting so the join can't be missed
    const stopWaiting = waitForJoin(
      newClient,
      () => onConnected(newClient),
      () => onConnectionFailed(newClient)
    );

    // Failures are reported by waitForJoin's timeout, so the promise's own error isn't needed
    newClient.connect().catch(() => { });

    return () => {
      stopWaiting();
      newClient.disconnect().catch(() => { }); // Rejects if already disconnected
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
