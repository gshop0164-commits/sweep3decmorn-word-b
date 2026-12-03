// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh race, steered by a simple autopilot that spells each word out tile
// by tile, so the frame is what a short race really looks like and the same seed always
// gives the same frame. The play scene stops mid-word with two letters already picked;
// the end scene runs the clock out after solving a few words.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SOLVES = 3;
const END_SECONDS = 60;

/** Spell the race's current word out, tile by tile, then submit it. */
function solveCurrentWord(race) {
  const word = race.state.current.word;
  for (const letter of word) race.pickLetter(letter);
  race.submitGuess();
}

/** Play the race forward until `solves` words are solved, then pick two letters of the next. */
function stagePlay(race, solves) {
  race.reset();
  for (let i = 0; i < solves; i += 1) solveCurrentWord(race);
  const word = race.state.current.word;
  race.pickLetter(word[0]);
  race.pickLetter(word[1]);
  // A few seconds off the clock so the timer bar reads mid-race.
  for (let i = 0; i < 12 / STEP; i += 1) race.tick(STEP);
  return { screen: SCREEN_PLAY, best: race.state.score };
}

/**
 * Set `race` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, race) {
  if (name !== 'play' && name !== 'end') {
    race.reset();
    // Title screen: show the race at rest, a fresh word dealt behind the how-to panel.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) race.tick(STEP);
    race.state.phase = 'title';
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') return stagePlay(race, PLAY_SOLVES);
  // End scene: solve a few words, then let the clock run out.
  race.reset();
  for (let i = 0; i < PLAY_SOLVES; i += 1) solveCurrentWord(race);
  for (let i = 0; i < END_SECONDS / STEP; i += 1) {
    if (race.tick(STEP) !== 0) break;
  }
  return { screen: SCREEN_OVER, best: race.state.score };
}
