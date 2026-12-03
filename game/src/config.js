// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer lays the DOM out inside it, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Seconds on the clock when a race starts. */
export const RACE_SECONDS = 60;

/** A word solved within this many seconds of appearing earns the speed bonus. */
export const SPEED_WINDOW_SECONDS = 8;
export const SPEED_BONUS = 25;

/** Points per letter of a solved word, before the streak multiplier. */
export const POINTS_PER_LETTER = 10;

/** Streak needed for each multiplier step: x2 at 3, x3 at 6. */
export const STREAK_DOUBLE = 3;
export const STREAK_TRIPLE = 6;

/** Word length the race deals as the streak grows: short words first, longer ones later. */
export const LENGTH_BY_STREAK = [
  { minStreak: 0, length: 4 },
  { minStreak: 2, length: 5 },
  { minStreak: 4, length: 6 },
  { minStreak: 6, length: 7 },
];

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PALETTE = {
  backdrop: '#141126',
  panel: '#221d3d',
  panelEdge: '#3a3166',
  tile: '#f5e9c8',
  tileText: '#241d3d',
  tileUsed: '#4c4370',
  guess: '#7ee081',
  accent: '#ffb703',
  danger: '#ef476f',
  text: '#f4f1ff',
  muted: '#a89fd0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'scramble-sprint.best';
