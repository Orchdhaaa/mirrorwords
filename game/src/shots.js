// Screenshot scenes behind ?shot=start|play|perfect|end. Each one sets the
// game to a fixed, deterministic state — a real position reached through the
// game's own rules, with a fixed rack — so the same URL always renders the
// same frame. No autopilot, no randomness: the scenes are hand-built boards.
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE,
  newGame, startRound,
} from './state.js';

/** A rack hand-built for a scene: pairs plus singles, in display order. */
function rackOf(letters) {
  return [...letters];
}

/**
 * Set `state` to the named scene and return the screen to show.
 * - start: the title / how-to-play screen.
 * - play: round 2 in progress, LEVEL half-built on the mirror (L, E placed,
 *   V in the centre), 34 seconds left, one swap used.
 * - perfect: round 5, the full 9-letter ROTAVATOR on the mirror, just before
 *   submit — the perfect-mirror moment.
 * - end: game over after five rounds, final score and the palindrome history.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    startRound(state, 2);
    state.forbidden = 'K';
    state.placed = ['L', 'E'];
    state.centre = 'V';
    state.rack = rackOf(['A', 'R', 'O', 'T', 'C', 'K']);
    state.secondsLeft = 34;
    state.swapsLeft = 2;
    state.score = 120;
    state.message = 'LEVEL is on the mirror — ready to submit.';
    state.screen = SCREEN_PLAY;
    return state;
  }
  if (name === 'perfect') {
    startRound(state, 5);
    state.rack = rackOf([]);
    state.forbidden = null;
    state.placed = ['R', 'O', 'T', 'A'];
    state.centre = 'V';
    state.secondsLeft = 41;
    state.swapsLeft = 3;
    state.score = 480;
    state.message = 'ROTAVATOR — a perfect 9-letter mirror, worth double!';
    state.screen = SCREEN_PLAY;
    return state;
  }
  if (name === 'end') {
    const over = newGame(state.seed);
    over.screen = SCREEN_OVER;
    over.score = 950;
    over.best = 950;
    over.cracks = 1;
    over.history = [
      { round: 1, word: 'MADAM', length: 5, points: 130, valueSum: 8, secondsLeft: 20, perfect: false },
      { round: 2, word: 'LEVEL', length: 5, points: 135, valueSum: 11, secondsLeft: 15, perfect: false },
      { round: 3, word: 'KAYAK', length: 5, points: 135, valueSum: 13, secondsLeft: 10, perfect: false },
      { round: 4, word: 'RACECAR', length: 7, points: 160, valueSum: 8, secondsLeft: 25, perfect: false },
      { round: 5, word: 'ROTAVATOR', length: 9, points: 390, valueSum: 13, secondsLeft: 20, perfect: true },
    ];
    over.lastRound = over.history[4];
    Object.assign(state, over);
    return state;
  }
  // Any other name (including 'start') is the title screen.
  const title = newGame(state.seed);
  title.best = 0;
  Object.assign(state, title);
  state.screen = SCREEN_TITLE;
  return state;
}

/** Shot scenes never tick the clock. */
export function isShotMode() {
  return new URLSearchParams(window.location.search).has('shot');
}
