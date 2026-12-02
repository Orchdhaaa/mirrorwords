// Input: mouse and keyboard for the game. After every render, `bind` wires
// the buttons on the fresh DOM; keyboard input is bound once.
import { PERFECT_LENGTH, ROUNDS } from './config.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND_CLEAR, SCREEN_TITLE,
  canSubmit, loseCrack, newGame, nextRound, placeTile, startRound,
  submitWord, swapTile, takeBack, targetFor,
} from './state.js';
import { render } from './render.js';
import { sfx, toggleMute } from './sound.js';

export function bind(state, onStateChange) {
  const $ = (id) => document.getElementById(id);
  const refresh = () => { render(state); bind(state, onStateChange); onStateChange(); };

  const startBtn = $('start-btn');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      startRound(state, 1);
      sfx.submit();
      refresh();
    });
  }

  const againBtn = $('again-btn');
  if (againBtn) {
    againBtn.addEventListener('click', () => {
      const best = state.best;
      const fresh = newGame((state.seed + 1) >>> 0);
      fresh.best = best;
      Object.assign(state, fresh);
      render(state);
      bind(state, onStateChange);
      onStateChange();
    });
  }

  const nextBtn = $('next-btn');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      nextRound(state);
      sfx.submit();
      refresh();
    });
  }

  const finishBtn = $('finish-btn');
  if (finishBtn) {
    finishBtn.addEventListener('click', () => {
      state.screen = SCREEN_OVER;
      refresh();
    });
  }

  if (state.screen !== SCREEN_PLAY) return;

  // Rack tiles: click to place (centre when armed) or to swap (swap armed).
  document.querySelectorAll('.tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      const index = Number(tile.dataset.rack);
      if (state.swapArmed) {
        if (swapTile(state, index)) {
          state.swapArmed = false;
          state.message = 'Tile swapped. A fresh letter takes its place.';
          sfx.back();
        } else {
          state.message = 'No swaps left this round.';
          sfx.denied();
        }
        refresh();
        return;
      }
      const target = state.centreArmed ? 'centre' : 'left';
      if (placeTile(state, index, target)) {
        if (target === 'centre') sfx.centre();
        else sfx.place();
      } else {
        state.message = 'That tile cannot go there.';
        sfx.denied();
      }
      refresh();
    });
  });

  const centreSlot = $('centre-slot');
  if (centreSlot) {
    centreSlot.addEventListener('click', () => {
      if (state.centre !== null) {
        // Take the centre tile back into the rack.
        state.rack.push(state.centre);
        state.centre = null;
        sfx.back();
        refresh();
        return;
      }
      state.centreArmed = !state.centreArmed;
      state.swapArmed = false;
      refresh();
    });
  }

  const centreBtn = $('centre-btn');
  if (centreBtn) {
    centreBtn.addEventListener('click', () => {
      state.centreArmed = !state.centreArmed;
      state.swapArmed = false;
      refresh();
    });
  }

  const swapBtn = $('swap-btn');
  if (swapBtn) {
    swapBtn.addEventListener('click', () => {
      if (state.swapsLeft <= 0) {
        state.message = 'No swaps left this round.';
        sfx.denied();
        refresh();
        return;
      }
      state.swapArmed = !state.swapArmed;
      state.centreArmed = false;
      refresh();
    });
  }

  const backBtn = $('back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (takeBack(state)) sfx.back();
      else sfx.denied();
      refresh();
    });
  }

  const submitBtn = $('submit-btn');
  if (submitBtn) {
    submitBtn.addEventListener('click', () => {
      doSubmit(state, refresh);
    });
  }

  const skipBtn = $('skip-btn');
  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      loseCrack(state, 'round skipped');
      sfx.crack();
      refresh();
    });
  }
}

function doSubmit(state, refresh) {
  if (!canSubmit(state)) {
    state.message = `Not long enough yet — this round needs ${targetFor(state.round)} letters.`;
    sfx.denied();
    refresh();
    return;
  }
  const wasPerfect = state.placed.length * 2 + (state.centre ? 1 : 0) >= PERFECT_LENGTH;
  submitWord(state);
  if (wasPerfect) sfx.perfect();
  else sfx.submit();
  refresh();
}

/** Keyboard controls, bound once for the whole session. */
export function bindKeyboard(state, onStateChange) {
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'm' || key === 'M') {
      toggleMute();
      return;
    }
    if (state.screen === SCREEN_TITLE && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      startRound(state, 1);
      render(state);
      bind(state, onStateChange);
      onStateChange();
      return;
    }
    if (state.screen === SCREEN_ROUND_CLEAR && key === 'Enter') {
      if (state.round >= ROUNDS) {
        state.screen = SCREEN_OVER;
      } else {
        nextRound(state);
      }
      render(state);
      bind(state, onStateChange);
      onStateChange();
      return;
    }
    if (state.screen === SCREEN_OVER && key === 'Enter') {
      const best = state.best;
      const fresh = newGame((state.seed + 1) >>> 0);
      fresh.best = best;
      Object.assign(state, fresh);
      render(state);
      bind(state, onStateChange);
      onStateChange();
      return;
    }
    if (state.screen !== SCREEN_PLAY) return;
    const refresh = () => { render(state); bind(state, onStateChange); onStateChange(); };
    if (key === 'Enter') {
      doSubmit(state, refresh);
      return;
    }
    if (key === 'Backspace') {
      event.preventDefault();
      if (takeBack(state)) sfx.back();
      else sfx.denied();
      refresh();
      return;
    }
    if (key === 'c' || key === 'C') {
      state.centreArmed = !state.centreArmed;
      state.swapArmed = false;
      refresh();
      return;
    }
    if (key === 'x' || key === 'X') {
      if (state.swapsLeft <= 0) {
        state.message = 'No swaps left this round.';
        sfx.denied();
        refresh();
        return;
      }
      state.swapArmed = !state.swapArmed;
      state.centreArmed = false;
      refresh();
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      const letter = key.toUpperCase();
      const index = state.rack.findIndex((t) => t === letter && (state.forbidden === null || t !== state.forbidden));
      if (index === -1) {
        if (state.swapArmed) return;
        state.message = state.rack.includes(letter) ? `${letter} is forbidden this round.` : `No ${letter} in your rack.`;
        sfx.denied();
        refresh();
        return;
      }
      if (state.swapArmed) {
        if (swapTile(state, index)) {
          state.swapArmed = false;
          state.message = 'Tile swapped. A fresh letter takes its place.';
          sfx.back();
        } else {
          state.message = 'No swaps left this round.';
          sfx.denied();
        }
        refresh();
        return;
      }
      const target = state.centreArmed ? 'centre' : 'left';
      if (placeTile(state, index, target)) {
        if (target === 'centre') sfx.centre();
        else sfx.place();
      } else {
        state.message = 'That tile cannot go there.';
        sfx.denied();
      }
      refresh();
    }
  });
}
