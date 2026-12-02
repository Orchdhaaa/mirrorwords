// Game state: the state machine (title -> playing -> round-clear / game-over)
// and everything a round needs. Rendering reads this, never the other way.
import {
  FORBIDDEN_ROUNDS, LETTER_VALUES, MAX_SWAPS_PER_ROUND, PERFECT_LENGTH, PERFECT_MULTIPLIER,
  POINTS_PER_LETTER, POINTS_PER_SECOND_LEFT, POINTS_PER_VALUE, ROUNDS, ROUND_SECONDS,
  START_CRACKS, SWAP_COST, TARGETS,
} from './config.js';
import { dealRack, drawTile, mulberry32 } from './random.js';
import { mirrorLength, mirrorWord, roundScore } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_CLEAR = 'round-clear';
export const SCREEN_OVER = 'over';

export function newGame(seed) {
  return {
    seed,
    screen: SCREEN_TITLE,
    round: 1,
    score: 0,
    cracks: START_CRACKS,
    best: 0,
    rack: [],
    placed: [],
    centre: null,
    forbidden: null,
    swapsLeft: MAX_SWAPS_PER_ROUND,
    secondsLeft: ROUND_SECONDS,
    centreArmed: false,
    swapArmed: false,
    message: '',
    // History of finished rounds, shown on the end screen.
    history: [],
    lastRound: null,
  };
}

/** Set up `round` (1-based): deal a rack, pick a forbidden letter, reset the clock. */
export function startRound(state, round) {
  const rand = mulberry32(state.seed + round * 7919);
  const rack = dealRack(rand);
  let forbidden = null;
  if (FORBIDDEN_ROUNDS[round - 1]) {
    // Crack one of the rack's own pairs, so two tiles in this rack are dead.
    const pairs = [...new Set(rack)];
    forbidden = pairs[Math.floor(rand() * pairs.length)];
  }
  state.round = round;
  state.rack = rack;
  state.placed = [];
  state.centre = null;
  state.forbidden = forbidden;
  state.swapsLeft = MAX_SWAPS_PER_ROUND;
  state.secondsLeft = ROUND_SECONDS;
  state.centreArmed = false;
  state.swapArmed = false;
  state.message = forbidden
    ? `The mirror cracked on ${forbidden} — those tiles are dead this round.`
    : 'Final mirror: no cracks. A 9-letter word is in reach.';
  state.screen = SCREEN_PLAY;
  return state;
}

/** For each rack tile, true when the tile is forbidden (dead) this round. */
export function deadTiles(state) {
  return state.rack.map((letter) => state.forbidden !== null && letter === state.forbidden);
}

/**
 * Place one rack tile on the board. `target` is 'left' or 'centre': a tile
 * aimed at the left half goes to the next free left slot, or to the centre
 * when the left half is already full. A tile aimed at the centre fails when
 * the centre is taken. Returns false when the tile cannot be placed.
 */
export function placeTile(state, rackIndex, target = 'left') {
  const letter = state.rack[rackIndex];
  if (letter === undefined) return false;
  if (state.forbidden !== null && letter === state.forbidden) return false;
  if (target === 'centre') {
    if (state.centre !== null) return false;
  } else if (state.placed.length >= 4 && state.centre !== null) {
    return false;
  }
  state.rack.splice(rackIndex, 1);
  if (target === 'centre' || state.placed.length >= 4) state.centre = letter;
  else state.placed.push(letter);
  state.centreArmed = false;
  state.message = '';
  return true;
}

/** Take the last placed tile (or the centre) back into the rack. */
export function takeBack(state) {
  if (state.centre !== null) {
    state.rack.push(state.centre);
    state.centre = null;
    return true;
  }
  const letter = state.placed.pop();
  if (letter === undefined) return false;
  state.rack.push(letter);
  return true;
}

/** Swap one rack tile for a fresh random tile. Costs points, limited per round. */
export function swapTile(state, rackIndex) {
  if (state.swapsLeft <= 0) return false;
  if (state.rack[rackIndex] === undefined) return false;
  const rand = mulberry32((state.seed + state.round * 7919 + (MAX_SWAPS_PER_ROUND - state.swapsLeft) * 131) >>> 0);
  state.rack[rackIndex] = drawTile(rand);
  state.swapsLeft -= 1;
  state.score = Math.max(0, state.score - SWAP_COST);
  return true;
}

/** The word currently on the board, and whether it meets this round's target. */
export function currentWord(state) {
  return mirrorWord(state.placed, state.centre);
}

export function currentLength(state) {
  return mirrorLength(state.placed, state.centre);
}

export function canSubmit(state) {
  return currentLength(state) >= TARGETS[state.round - 1];
}

/** Submit the word on the board. Scores the round and advances the state. */
export function submitWord(state) {
  if (!canSubmit(state)) return false;
  const word = currentWord(state);
  const length = currentLength(state);
  // Tile values: the left tiles at face value, the centre tile double — it
  // is the pivot the whole word turns on.
  const valueSum = state.placed.reduce((sum, letter) => sum + (LETTER_VALUES[letter] ?? 1), 0)
    + (state.centre ? 2 * (LETTER_VALUES[state.centre] ?? 1) : 0);
  const points = roundScore(
    length, state.secondsLeft, valueSum,
    POINTS_PER_LETTER, POINTS_PER_VALUE, POINTS_PER_SECOND_LEFT,
    PERFECT_LENGTH, PERFECT_MULTIPLIER,
  );
  state.score += points;
  const entry = {
    round: state.round, word, length, points, valueSum,
    secondsLeft: Math.floor(state.secondsLeft),
    perfect: length >= PERFECT_LENGTH,
  };
  state.history.push(entry);
  state.lastRound = entry;
  if (state.round >= ROUNDS) {
    state.best = Math.max(state.best, state.score);
    state.screen = SCREEN_OVER;
  } else {
    state.screen = SCREEN_ROUND_CLEAR;
  }
  return true;
}

/** Lose a crack (timeout or skipped round) and move on, or end the game. */
export function loseCrack(state, reason) {
  state.cracks -= 1;
  state.history.push({ round: state.round, word: null, length: 0, points: 0, perfect: false, lost: reason });
  state.lastRound = { round: state.round, word: null, length: 0, points: 0, perfect: false, lost: reason };
  if (state.cracks <= 0) {
    state.best = Math.max(state.best, state.score);
    state.screen = SCREEN_OVER;
  } else if (state.round >= ROUNDS) {
    state.best = Math.max(state.best, state.score);
    state.screen = SCREEN_OVER;
  } else {
    state.screen = SCREEN_ROUND_CLEAR;
  }
  return state;
}

/** Move from a cleared round into the next one. */
export function nextRound(state) {
  return startRound(state, state.round + 1);
}

export function targetFor(round) {
  return TARGETS[round - 1];
}
