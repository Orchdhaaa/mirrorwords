// Mirrorwords bootstrap: build the state, render it, wire input, and run the
// round clock. A `?shot=<name>` URL stages a fixed screenshot scene instead
// of starting a live game, and the clock never ticks in that mode.
import { ROUND_SECONDS } from './config.js';
import { loseCrack, newGame } from './state.js';
import { render, updateTimer } from './render.js';
import { bind, bindKeyboard } from './input.js';
import { isShotMode, stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam !== 0
  ? seedParam >>> 0
  : (Date.now() % 2147483647) >>> 0;

const state = newGame(seed);

if (params.has('shot')) {
  stageShot(params.get('shot') ?? 'start', state);
} else {
  state.screen = 'title';
}

render(state);
bind(state, () => {});
bindKeyboard(state, () => {});

// The round clock: one tick a second while a round is being played. On
// timeout the round is lost and a crack breaks.
let lastTick = Date.now();
setInterval(() => {
  if (isShotMode()) return;
  if (state.screen !== 'play') {
    lastTick = Date.now();
    return;
  }
  const now = Date.now();
  const elapsed = Math.floor((now - lastTick) / 1000);
  if (elapsed <= 0) return;
  lastTick = now;
  state.secondsLeft = Math.max(0, state.secondsLeft - elapsed);
  updateTimer(state);
  if (state.secondsLeft <= 0) {
    loseCrack(state, 'time ran out');
    render(state);
    bind(state, () => {});
  }
}, 250);

// Keep the seed visible for debugging: ?seed=N replays the same racks.
export { ROUND_SECONDS };
