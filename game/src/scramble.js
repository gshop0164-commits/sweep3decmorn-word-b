// The race itself, with no DOM in it: a state machine the renderer paints and the input
// drives. One race is 60 seconds of chained anagrams. Each word is dealt scrambled; the
// next word must start with the last letter of the word just solved, so solved words link
// into a chain. Solving fast earns a speed bonus, and a streak multiplies the points.
import {
  LENGTH_BY_STREAK,
  POINTS_PER_LETTER,
  RACE_SECONDS,
  SPEED_BONUS,
  SPEED_WINDOW_SECONDS,
  STREAK_DOUBLE,
  STREAK_TRIPLE,
} from './config.js';
import { WORDS_BY_FIRST_LETTER } from './words.js';
import { shuffled } from './random.js';

export const EVENT_SOLVED = 1;
export const EVENT_WRONG = 2;
export const EVENT_OVER = 4;

/** The word length the race deals at this streak: short first, longer as the streak grows. */
export function lengthForStreak(streak) {
  let length = LENGTH_BY_STREAK[0].length;
  for (const rule of LENGTH_BY_STREAK) {
    if (streak >= rule.minStreak) length = rule.length;
  }
  return length;
}

/** The multiplier a streak earns: x1, then x2 at three in a row, x3 at six. */
export function multiplierForStreak(streak) {
  if (streak >= STREAK_TRIPLE) return 3;
  if (streak >= STREAK_DOUBLE) return 2;
  return 1;
}

export function createRace(random) {
  const state = {
    phase: 'title',
    timeLeft: RACE_SECONDS,
    elapsed: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    wrong: 0,
    skips: 0,
    chain: [],
    usedWords: new Set(),
    current: null,
    message: '',
    lastGain: 0,
    lastWord: '',
  };

  /** Deal a word of `length` letters starting with `firstLetter` (any letter when omitted). */
  function dealWord(length, firstLetter) {
    const letters = firstLetter ? [firstLetter] : Object.keys(WORDS_BY_FIRST_LETTER);
    const pool = [];
    for (const letter of letters) {
      for (const word of WORDS_BY_FIRST_LETTER[letter] ?? []) {
        if (word.length === length && !state.usedWords.has(word)) pool.push(word);
      }
    }
    if (pool.length === 0) {
      // No fresh word of that length for that letter: fall back to any fresh word of the
      // length, then to any fresh word at all, so the chain never stalls.
      for (const letter of Object.keys(WORDS_BY_FIRST_LETTER)) {
        for (const word of WORDS_BY_FIRST_LETTER[letter]) {
          if (word.length === length && !state.usedWords.has(word)) pool.push(word);
        }
      }
    }
    if (pool.length === 0) {
      for (const letter of Object.keys(WORDS_BY_FIRST_LETTER)) {
        for (const word of WORDS_BY_FIRST_LETTER[letter]) {
          if (!state.usedWords.has(word)) pool.push(word);
        }
      }
    }
    const word = pool[Math.floor(random() * pool.length)];
    state.usedWords.add(word);
    return word;
  }

  /** The scrambled tiles of `word`, shuffled until they differ from the word itself. */
  function scrambleTiles(word) {
    let tiles = shuffled(word.split(''), random);
    let guard = 0;
    while (tiles.join('') === word && guard < 8) {
      tiles = shuffled(word.split(''), random);
      guard += 1;
    }
    return tiles.map((letter, index) => ({ letter, index, used: false }));
  }

  function dealNext() {
    const chainLetter = state.chain.length === 0
      ? undefined
      : state.chain[state.chain.length - 1].slice(-1);
    const word = dealWord(lengthForStreak(state.streak), chainLetter);
    state.current = {
      word,
      tiles: scrambleTiles(word),
      guess: [],
      appearedAt: state.elapsed,
    };
  }

  function reset() {
    state.phase = 'play';
    state.timeLeft = RACE_SECONDS;
    state.elapsed = 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.solved = 0;
    state.wrong = 0;
    state.skips = 0;
    state.chain = [];
    state.usedWords = new Set();
    state.message = 'Unscramble the word! Click tiles or type.';
    state.lastGain = 0;
    state.lastWord = '';
    dealNext();
  }

  /** The guess the player has built so far, as a word. */
  function guessWord() {
    if (!state.current) return '';
    return state.current.guess.map((tileIndex) => state.current.tiles[tileIndex].letter).join('');
  }

  /** Pick the tile at `tileIndex` into the guess; returns false when it cannot be picked. */
  function pickTile(tileIndex) {
    const current = state.current;
    if (!current || state.phase !== 'play') return false;
    const tile = current.tiles[tileIndex];
    if (!tile || tile.used || current.guess.length >= current.word.length) return false;
    tile.used = true;
    current.guess.push(tileIndex);
    return true;
  }

  /** Pick the first unused tile holding `letter` (what typing a letter does). */
  function pickLetter(letter) {
    const current = state.current;
    if (!current) return false;
    const tile = current.tiles.find((t) => t.letter === letter && !t.used);
    return tile ? pickTile(tile.index) : false;
  }

  /** Take the last picked tile back out of the guess. */
  function unpickLast() {
    const current = state.current;
    if (!current || current.guess.length === 0) return false;
    const tileIndex = current.guess.pop();
    current.tiles[tileIndex].used = false;
    return true;
  }

  /** Clear the whole guess, freeing every tile. */
  function clearGuess() {
    const current = state.current;
    if (!current) return;
    for (const tileIndex of current.guess) current.tiles[tileIndex].used = false;
    current.guess = [];
  }

  /** Re-scramble the tiles of the current word, keeping the guess cleared. */
  function shuffleTiles() {
    const current = state.current;
    if (!current || state.phase !== 'play') return false;
    clearGuess();
    current.tiles = scrambleTiles(current.word);
    state.message = 'Shuffled! A fresh look at the same word.';
    return true;
  }

  /** Skip the current word: the streak breaks and a fresh word is dealt. */
  function skipWord() {
    if (!state.current || state.phase !== 'play') return false;
    state.streak = 0;
    state.skips += 1;
    state.message = `Skipped "${state.current.word.toUpperCase()}". Streak reset.`;
    state.lastWord = state.current.word;
    dealNext();
    return true;
  }

  /** Submit the guess. Returns an EVENT_* flag. */
  function submitGuess() {
    const current = state.current;
    if (!current || state.phase !== 'play') return 0;
    if (current.guess.length !== current.word.length) {
      state.message = `The word has ${current.word.length} letters — keep going!`;
      return 0;
    }
    if (guessWord() === current.word) {
      const solveSeconds = state.elapsed - current.appearedAt;
      const fast = solveSeconds <= SPEED_WINDOW_SECONDS;
      const mult = multiplierForStreak(state.streak + 1);
      const gain = (current.word.length * POINTS_PER_LETTER + (fast ? SPEED_BONUS : 0)) * mult;
      state.score += gain;
      state.lastGain = gain;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.solved += 1;
      state.chain.push(current.word);
      state.lastWord = current.word;
      const nextLetter = current.word.slice(-1).toUpperCase();
      state.message = fast
        ? `+${gain}! "${current.word.toUpperCase()}" in ${solveSeconds.toFixed(1)}s — SPEED BONUS! Next word starts with ${nextLetter}.`
        : `+${gain}! "${current.word.toUpperCase()}" solved. Next word starts with ${nextLetter}.`;
      dealNext();
      return EVENT_SOLVED;
    }
    state.streak = 0;
    state.wrong += 1;
    state.message = `"${guessWord().toUpperCase()}" is not the word. Streak reset — try again!`;
    clearGuess();
    return EVENT_WRONG;
  }

  /** Advance the clock by `dt` seconds. Returns EVENT_OVER when the race ends. */
  function tick(dt) {
    if (state.phase !== 'play') return 0;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, RACE_SECONDS - state.elapsed);
    if (state.elapsed >= RACE_SECONDS) {
      state.phase = 'over';
      state.message = state.solved === 0
        ? 'Time! No words solved this race — try again.'
        : `Time! ${state.solved} word${state.solved === 1 ? '' : 's'} solved.`;
      return EVENT_OVER;
    }
    return 0;
  }

  return {
    state,
    reset,
    dealNext,
    guessWord,
    pickTile,
    pickLetter,
    unpickLast,
    clearGuess,
    shuffleTiles,
    skipWord,
    submitGuess,
    tick,
  };
}
