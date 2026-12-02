// Mirrorwords configuration: one place for every number the game runs on.
// Rounds, targets, timer, scoring and the letter rack shape live here so a
// balance change never has to touch game logic.
export const GAME_NAME = 'MIRRORWORDS';
export const TAGLINE = 'Build palindromes. The mirror does the other half.';

export const ROUNDS = 5;
export const ROUND_SECONDS = 60;
export const RACK_SIZE = 9;
export const PAIRS_PER_RACK = 4;
export const MAX_SWAPS_PER_ROUND = 3;
export const SWAP_COST = 10;
export const START_CRACKS = 3;

// Target palindrome length for each round (round 1 .. 5).
export const TARGETS = [3, 5, 5, 7, 9];

// Points: each letter in the finished palindrome is worth 10, plus 5 per
// tile-value point (rare letters are worth more; the centre tile counts
// double, it is the pivot the whole word turns on), plus 2 per second left
// on the clock. A full 9-letter mirror doubles the round.
export const POINTS_PER_LETTER = 10;
export const POINTS_PER_VALUE = 5;
export const POINTS_PER_SECOND_LEFT = 2;
export const PERFECT_LENGTH = 9;
export const PERFECT_MULTIPLIER = 2;

// Tile values: common letters are cheap, rare letters pay. The value is
// printed on each tile, so the player can see what a placement is worth.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 5, K: 4,
  L: 2, M: 3, N: 2, O: 1, P: 3, Q: 5, R: 2, S: 2, T: 1, U: 2, V: 4,
  W: 4, X: 5, Y: 4, Z: 5,
};

// Letter weights for dealing pairs: common letters show up more often, so
// racks usually spell something a player recognises.
export const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 3, D: 4, E: 12, F: 2, G: 3, H: 6, I: 9, J: 1, K: 1,
  L: 5, M: 3, N: 7, O: 8, P: 2, Q: 1, R: 7, S: 7, T: 9, U: 3, V: 2,
  W: 2, X: 1, Y: 2, Z: 1,
};

// Rounds 1-4 crack one pair of the rack with a forbidden letter. Round 5 is
// the final mirror: no forbidden letter, so a 9-letter palindrome is possible.
export const FORBIDDEN_ROUNDS = [true, true, true, true, false];

export const EXAMPLE_PALINDROMES = ['LEVEL', 'RACECAR', 'ROTAVATOR', 'MADAM', 'KAYAK'];
