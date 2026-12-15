# Wordle on Twitch

A Wordle-style word game for Twitch streams. Add it to OBS as a browser source, and your chat guesses the word together, earning points for every letter they find.

## Setup

Add your channel's page as a browser source in your streaming application (OBS, Streamlabs, etc.):

```
https://wordle-on-twitch.vercel.app/<your-twitch-username>
```

Replace `<your-twitch-username>` with your channel name, e.g. `https://wordle-on-twitch.vercel.app/mychannel`.

Recommended size is 1920x1080, and then resize the browser source to fit your layout.

Note that the game is not synchronized across instances, so the only meaningful way to play is for the streamer to use a browser source or share their screen to play. Giving the URL to people in chat will not show them the same game as the streamer.

## How to play

Chatters guess by typing a 5-letter word in chat. Only valid English words count, and each word can only be guessed once per round. After guessing, a chatter has to wait 3 seconds before their next guess counts.

When someone solves the word, a new round starts automatically a few seconds later. Scores carry over between rounds until the page is reloaded.

## Scoring

- 1 point for guessing a new letter that is not in the word.
- 2 points for finding a new letter that is in the word but in the wrong place. (Yellow)
- 3 points for guessing a new letter in the right place. (Green)
- 1 point for finding the right place for a yellow letter (Yellow → Green)
- Otherwise, no points for letters that were already guessed by someone.
- 5 bonus points for solving the word.

## Credits

Words List: https://github.com/Kinkelin/WordleCompetition/tree/main

Sound Effects:

[Whoosh](https://freesound.org/people/DJT4NN3R/sounds/449992/)

[Point change](https://freesound.org/people/plasterbrain/sounds/608431/)

[Card Move In/Out](https://freesound.org/people/filmfan87/sounds/108395/)

[Win Sound Effect](https://freesound.org/people/grunz/sounds/109663/)
