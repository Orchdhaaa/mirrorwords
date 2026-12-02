// Palindrome logic: pure functions, no DOM. The mirror rule is the whole
// game: whatever the player places on the left, the mirror reflects on the
// right, so the finished word is a palindrome by construction.

/**
 * The word on the board: left tiles, then the centre tile (if any), then the
 * left tiles mirrored back. `placed` is an array of letters, `centre` a
 * letter or null.
 */
export function mirrorWord(placed, centre) {
  const left = placed.join('');
  const right = [...placed].reverse().join('');
  return left + (centre ?? '') + right;
}

/** Length of the word the board currently shows. */
export function mirrorLength(placed, centre) {
  return placed.length * 2 + (centre ? 1 : 0);
}

/** True when `word` reads the same forwards and backwards. */
export function isPalindrome(word) {
  return word.length > 0 && word === [...word].reverse().join('');
}

/** How many pairs of `letter` sit unused in the rack. */
export function countPairs(rack, letter) {
  return Math.floor(rack.filter((t) => t === letter).length / 2);
}

/**
 * Score for a finished round: length points, tile-value points (the centre
 * tile already counts double inside `valueSum`), and a time bonus, doubled
 * when the player built a full 9-letter mirror.
 */
export function roundScore(length, secondsLeft, valueSum, pointsPerLetter, pointsPerValue, pointsPerSecond, perfectLength, perfectMultiplier) {
  const base = length * pointsPerLetter + valueSum * pointsPerValue + Math.max(0, Math.floor(secondsLeft)) * pointsPerSecond;
  return length >= perfectLength ? base * perfectMultiplier : base;
}
