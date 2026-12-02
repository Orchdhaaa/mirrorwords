// Seeded randomness and rack dealing. Every rack is dealt from a seed so a
// screenshot scene (or a replay) always shows the same tiles.
import { LETTER_WEIGHTS, PAIRS_PER_RACK, RACK_SIZE } from './config.js';

/** mulberry32: a tiny deterministic PRNG. `seed` is any 32-bit integer. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LETTER_TABLE = [];
for (const [letter, weight] of Object.entries(LETTER_WEIGHTS)) {
  for (let i = 0; i < weight; i += 1) LETTER_TABLE.push(letter);
}

/** Pick one letter from the weighted table using `rand`. */
export function pickLetter(rand) {
  return LETTER_TABLE[Math.floor(rand() * LETTER_TABLE.length)];
}

/**
 * Deal a rack of RACK_SIZE tiles: PAIRS_PER_RACK matching pairs plus one
 * single tile, shuffled. Because the rack always holds four pairs, a
 * palindrome of up to 9 letters is always in reach.
 */
export function dealRack(rand) {
  const tiles = [];
  for (let i = 0; i < PAIRS_PER_RACK; i += 1) {
    const letter = pickLetter(rand);
    tiles.push(letter, letter);
  }
  tiles.push(pickLetter(rand));
  for (let i = tiles.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

/** A fresh single tile, used when the player swaps a tile out. */
export function drawTile(rand) {
  return pickLetter(rand);
}
