// Keyboard and pointer input. Typing a letter picks a tile holding it, Backspace takes
// the last tile back, Enter submits the guess, Space re-scrambles the tiles, S skips the
// word, and P or Escape pauses. One-shot presses (submit, shuffle, skip, pause, confirm)
// are queued as bit flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_SUBMIT = 2;
export const ACTION_SHUFFLE = 4;
export const ACTION_SKIP = 8;
export const ACTION_PAUSE = 16;
export const ACTION_BACKSPACE = 32;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput() {
  let actions = 0;
  let typedLetter = '';

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Backspace') {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
    } else if (event.code === 'KeyS') {
      if (!event.repeat) actions |= ACTION_SKIP;
    } else if (event.code === 'Space') {
      // Space shuffles while playing and confirms on the title and end screens.
      if (!event.repeat) actions |= ACTION_SHUFFLE | ACTION_CONFIRM;
    } else if (event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_SUBMIT | ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (/^Key[A-Z]$/.test(event.code)) {
      if (!event.repeat) typedLetter = event.code.slice(3).toLowerCase();
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    typedLetter = '';
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The letter typed since the last call, or '' when none was typed. */
    takeLetter() {
      const letter = typedLetter;
      typedLetter = '';
      return letter;
    },
  };
}
