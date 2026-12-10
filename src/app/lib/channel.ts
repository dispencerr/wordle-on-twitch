/**
 * Twitch usernames are made of letters, digits and underscores, up to 25 characters.
 * Checked before connecting so paths like /wp-admin or /favicon.ico never reach Twitch.
 */
const CHANNEL_NAME_PATTERN = /^[a-z0-9_]{1,25}$/;

/**
 * Put a channel name in the form used in URLs: trimmed and lower case
 *
 * @param {string} name - The channel name as entered
 * @returns {string} - The normalized channel name
 */
export const normalizeChannelName = (name: string): string =>
  name.trim().toLowerCase();

/**
 * Whether a (normalized) channel name could be a Twitch username
 *
 * @param {string} name - The normalized channel name
 * @returns {boolean} - True if the name is valid
 */
export const isValidChannelName = (name: string): boolean =>
  CHANNEL_NAME_PATTERN.test(name);
