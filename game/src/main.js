// Boot and the one loop: input is read every frame, the clock advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The race moves between four screens: title, play, paused and over.
//
// ?seed=N fixes the dealt words. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createRace, EVENT_OVER, EVENT_SOLVED, EVENT_WRONG } from './scramble.js';
import {
  ACTION_BACKSPACE,
  ACTION_CONFIRM,
  ACTION_PAUSE,
  ACTION_SHUFFLE,
  ACTION_SKIP,
  ACTION_SUBMIT,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const status = document.getElementById('status');
const race = createRace(createRandom(seed));
const renderer = createRenderer();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, race);
  let painted = 0;
  function paint() {
    renderer.draw(race.state, scene.screen, scene.best, () => {});
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each solve.
  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    race.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Race started. 60 seconds. Unscramble the word!');
  }

  function endRace() {
    screen = SCREEN_OVER;
    if (race.state.score > best) {
      best = race.state.score;
      saveBest(best);
    }
    announce(`Time! Score ${race.state.score}. Best ${best}.`);
  }

  function onTile(tileIndex) {
    if (screen === SCREEN_PLAY) race.pickTile(tileIndex);
  }

  function handleActions() {
    const actions = input.takeActions();
    const letter = input.takeLetter();
    if (letter && screen === SCREEN_PLAY) race.pickLetter(letter);
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startRace();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    // Playing.
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_SUBMIT) {
      const events = race.submitGuess();
      if (events & EVENT_SOLVED) announce(race.state.message);
      else if (events & EVENT_WRONG) announce(race.state.message);
      else announce(race.state.message);
    } else if (actions & ACTION_SHUFFLE) {
      race.shuffleTiles();
      announce(race.state.message);
    } else if (actions & ACTION_SKIP) {
      race.skipWord();
      announce(race.state.message);
    } else if (actions & ACTION_BACKSPACE) {
      race.unpickLast();
    }
  }

  function step() {
    const events = race.tick(STEP);
    if (events & EVENT_OVER) endRace();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(race.state, screen, best, onTile);
  }

  // Leaving the tab pauses a running race rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // The buttons under the tiles: shuffle, clear, skip and submit.
  document.getElementById('btn-shuffle').addEventListener('click', () => {
    if (screen === SCREEN_PLAY) race.shuffleTiles();
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    if (screen === SCREEN_PLAY) race.clearGuess();
  });
  document.getElementById('btn-skip').addEventListener('click', () => {
    if (screen === SCREEN_PLAY) race.skipWord();
  });
  document.getElementById('btn-submit').addEventListener('click', () => {
    if (screen === SCREEN_PLAY) race.submitGuess();
  });
  document.getElementById('btn-start').addEventListener('click', startRace);
  document.getElementById('btn-again').addEventListener('click', startRace);
  document.getElementById('btn-title').addEventListener('click', () => {
    screen = SCREEN_TITLE;
    announce('Scramble Sprint. Press Space or click Start to race.');
  });

  announce('Scramble Sprint. Press Space or click Start to race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
