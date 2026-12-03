// The renderer: it paints the race state into the page's DOM, one screen at a time
// (title, play, paused, over). Tiles are real buttons so they can be clicked; the guess
// is a row of slots; the chain of solved words runs along the bottom of the play screen.

import { multiplierForStreak } from './scramble.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A short line that tells the player what the chain rule is doing right now. */
function chainLine(state) {
  if (state.chain.length === 0) return 'First word: any word. Solve it to start your chain!';
  const last = state.chain[state.chain.length - 1];
  const next = last.slice(-1).toUpperCase();
  return `Chain: ${state.chain.map((w) => w.toUpperCase()).join(' → ')} — next word starts with ${next}`;
}

export function createRenderer() {
  const titleScreen = document.getElementById('screen-title');
  const playScreen = document.getElementById('screen-play');
  const overScreen = document.getElementById('screen-over');
  const timeValue = document.getElementById('time-value');
  const timeBar = document.getElementById('time-bar');
  const scoreValue = document.getElementById('score-value');
  const streakValue = document.getElementById('streak-value');
  const multValue = document.getElementById('mult-value');
  const bestValue = document.getElementById('best-value');
  const chainLineEl = document.getElementById('chain-line');
  const hintEl = document.getElementById('word-hint');
  const tilesEl = document.getElementById('tiles');
  const guessEl = document.getElementById('guess');
  const messageEl = document.getElementById('message');
  const solvedEl = document.getElementById('solved-list');
  const overScore = document.getElementById('over-score');
  const overStats = document.getElementById('over-stats');
  const overChain = document.getElementById('over-chain');
  const overBest = document.getElementById('over-best');
  const titleBest = document.getElementById('title-best');
  const pausedEl = document.getElementById('paused');

  /** Rebuild the tile buttons and guess slots for the current word. */
  function drawWord(state, onTile) {
    const current = state.current;
    tilesEl.replaceChildren();
    guessEl.replaceChildren();
    if (!current) return;
    for (const tile of current.tiles) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `tile${tile.used ? ' used' : ''}`;
      button.textContent = tile.letter.toUpperCase();
      button.disabled = tile.used;
      button.addEventListener('click', () => onTile(tile.index));
      tilesEl.appendChild(button);
    }
    for (let i = 0; i < current.word.length; i += 1) {
      const slot = document.createElement('span');
      slot.className = 'slot';
      const picked = current.guess[i];
      slot.textContent = picked === undefined ? '' : current.tiles[picked].letter.toUpperCase();
      guessEl.appendChild(slot);
    }
    hintEl.textContent = `${current.word.length}-letter word — starts with ${current.word[0].toUpperCase()}`;
  }

  function drawSolved(state) {
    solvedEl.replaceChildren();
    for (const word of state.chain) {
      const chip = document.createElement('span');
      chip.className = 'solved-chip';
      chip.textContent = word.toUpperCase();
      solvedEl.appendChild(chip);
    }
  }

  function draw(state, screen, best, onTile) {
    titleScreen.hidden = screen !== SCREEN_TITLE;
    playScreen.hidden = screen !== SCREEN_PLAY && screen !== SCREEN_PAUSED;
    overScreen.hidden = screen !== SCREEN_OVER;
    pausedEl.hidden = screen !== SCREEN_PAUSED;

    if (screen === SCREEN_TITLE) {
      titleBest.textContent = best > 0 ? `Best score: ${best}` : 'No race run yet — be the first!';
      return;
    }
    if (screen === SCREEN_OVER) {
      overScore.textContent = `${state.score} points`;
      overStats.textContent = `${state.solved} solved · best streak ${state.bestStreak} · ${state.wrong} wrong · ${state.skips} skipped`;
      overChain.textContent = state.chain.length === 0
        ? 'No chain this time.'
        : `Your chain: ${state.chain.map((w) => w.toUpperCase()).join(' → ')}`;
      overBest.textContent = best > 0 ? `Best score: ${best}` : '';
      return;
    }

    timeValue.textContent = `${Math.ceil(state.timeLeft)}s`;
    timeBar.style.width = `${(state.timeLeft / 60) * 100}%`;
    timeBar.classList.toggle('low', state.timeLeft <= 10);
    scoreValue.textContent = String(state.score);
    streakValue.textContent = `🔥 ${state.streak}`;
    multValue.textContent = `x${multiplierForStreak(state.streak + 1)} next`;
    bestValue.textContent = `Best ${best}`;
    chainLineEl.textContent = chainLine(state);
    messageEl.textContent = state.message;
    drawWord(state, onTile);
    drawSolved(state);
  }

  return { draw };
}
