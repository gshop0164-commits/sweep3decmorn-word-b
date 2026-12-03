[![Scramble Sprint](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gshop0164-commits/sweep3decmorn-word-b/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gshop0164-commits/sweep3decmorn-word-b/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Scramble Sprint — chained anagram race

A 60-second anagram race with a twist: every word chains into the next. Unscramble
the tiles into a real word, and the next word always starts with the **last letter** of
the word you just solved.

## How to play

- **Unscramble the tiles** into a real word — click tiles or just type the letters.
- **Enter** submits. Solve a word within 8 seconds for a **speed bonus** (+25).
- **The chain:** the next word always starts with the last letter of the word you just solved.
- **Streaks multiply:** 3 in a row doubles points, 6 in a row triples them.
- **Space** shuffles the tiles, **S** skips a word (streak resets), **Backspace** undoes a tile, **P** pauses.
- Longer words appear as your streak grows, so the race gets harder the better you play.

## Run it

Serve `game/` with any static server and open `index.html` — no install, no network:

```sh
node serve.ts
# then open http://localhost:8080
```

`?seed=N` fixes the dealt words; `?shot=start|play|end&seed=N` stages a screenshot scene.

## Layout

- `game/index.html` — the page: title screen with how-to-play, race HUD, end screen.
- `game/src/style.css` — the board's look: dark arcade board, big cream letter tiles.
- `game/src/main.js` — boot and the one loop: input, fixed-step clock, screens.
- `game/src/scramble.js` — the race state machine: dealing, chaining, scoring, streaks.
- `game/src/words.js` — the word bank, grouped by first letter so chains never stall.
- `game/src/render.js` — paints the race state into the DOM.
- `game/src/input.js` — keyboard and tile input.
- `game/src/random.js` — seeded random (mulberry32) and shuffling.
- `game/src/shots.js` — the screenshot scenes behind `?shot=`.
- `main.ts` — hands `game/` and `screenshots/` in as the entry's dossier.
- `screenshots/` — 3 screenshots of the game itself (title, mid-race, end).

## License

MIT — see [LICENSE](LICENSE).
