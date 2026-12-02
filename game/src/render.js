// Rendering: turns game state into DOM. One render per state change; the
// countdown updates only the timer bar, so animations never restart.
import { LETTER_VALUES, PERFECT_LENGTH, ROUND_SECONDS, ROUNDS, SWAP_COST } from './config.js';
import { SCREEN_PLAY, SCREEN_ROUND_CLEAR, SCREEN_TITLE, currentLength, currentWord, deadTiles, targetFor } from './state.js';

function esc(letter) {
  return letter.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

function crackHearts(cracks) {
  let out = '';
  for (let i = 0; i < 3; i += 1) out += `<span class="heart ${i < cracks ? 'full' : 'lost'}">♥</span>`;
  return out;
}

function renderTitle(state) {
  return `
  <section class="screen title-screen">
    <div class="logo">MIRROR<span class="logo-gold">WORDS</span></div>
    <p class="tagline">Build palindromes. The mirror does the other half.</p>
    <div class="howto panel">
      <h2>How to play</h2>
      <ol>
        <li><b>The twist:</b> you only build the left half of a word. The golden mirror reflects it, so <b>every word you build is a palindrome</b> by construction — LEVEL, RACECAR, ROTAVATOR.</li>
        <li><b>Click a tile</b> (or press its letter key) to place it on the left. <b>Centre</b> (or key <kbd>C</kbd>) puts the next tile in the middle diamond — the mirror needs it for odd-length words.</li>
        <li>Reach the <b>target length</b> for the round, then press <b>Enter</b> to submit. Longer palindromes score more; a full 9-letter mirror doubles the round.</li>
        <li><b>Tiles carry values</b> — rare letters pay more, and the <b>centre tile counts double</b>. Pick your best five, not just any five: the score is letters ×10, plus tile values ×5, plus 2 per second left.</li>
        <li>Each round cracks one letter: tiles of the <b>forbidden letter</b> are dead. <b>Swap</b> (key <kbd>X</kbd>) trades a tile for a fresh one, −${SWAP_COST} pts, 3 per round.</li>
        <li>You have <b>60 seconds</b> a round and <b>3 cracks</b> (lives). Run out of time or skip a round and a crack breaks. 5 rounds — clear them all to win.</li>
      </ol>
      <p class="controls-line"><b>Controls:</b> mouse click · letter keys place · <kbd>C</kbd> centre · <kbd>Backspace</kbd> take back · <kbd>X</kbd> swap · <kbd>Enter</kbd> submit · <kbd>M</kbd> sound</p>
    </div>
    <button id="start-btn" class="big-btn">▶ Start game</button>
    ${state.best > 0 ? `<p class="best-line">Best score this session: <b>${state.best}</b></p>` : ''}
    <p class="foot-note">Any palindrome counts — even a silly one. No dictionary, no wrong answers, only the mirror.</p>
  </section>`;
}

function boardHtml(state) {
  const left = [];
  for (let i = 0; i < 4; i += 1) {
    left.push(`<div class="slot left-slot ${state.placed[i] ? 'filled' : ''}">${state.placed[i] ? esc(state.placed[i]) : ''}</div>`);
  }
  const centre = `<div id="centre-slot" class="slot centre-slot ${state.centre ? 'filled' : ''} ${state.centreArmed ? 'armed' : ''}" title="Centre tile — click to arm centre placement"><span>${state.centre ? esc(state.centre) : '◆'}</span></div>`;
  const right = [];
  for (let i = 3; i >= 0; i -= 1) {
    right.push(`<div class="slot mirror-slot ${state.placed[i] ? 'filled' : ''}">${state.placed[i] ? esc(state.placed[i]) : ''}</div>`);
  }
  return `<div class="board">${left.join('')}${centre}${right.join('')}</div>
  <div class="mirror-line"><span>◀ your half</span><span class="mirror-label">✦ THE MIRROR ✦</span><span>reflection ▶</span></div>`;
}

function renderPlay(state) {
  const word = currentWord(state);
  const length = currentLength(state);
  const target = targetFor(state.round);
  const dead = deadTiles(state);
  const tiles = state.rack.map((letter, i) => {
    const isDead = dead[i];
    const cls = isDead ? 'tile dead' : 'tile';
    const value = LETTER_VALUES[letter] ?? 1;
    return `<button class="${cls}" data-rack="${i}" ${isDead ? 'disabled' : ''} title="${isDead ? `${letter} is forbidden this round` : `Place ${letter} (worth ${value})`}">${esc(letter)}<span class="tile-value">${value}</span></button>`;
  }).join('');
  const pct = Math.max(0, Math.round((state.secondsLeft / ROUND_SECONDS) * 100));
  const lowTime = state.secondsLeft <= 10 ? ' low' : '';
  return `
  <section class="screen play-screen">
    <header class="hud">
      <div class="hud-item">Round <b>${state.round}/${ROUNDS}</b></div>
      <div class="hud-item">Target <b>${target} letters</b></div>
      <div class="hud-item">Score <b>${state.score}</b></div>
      <div class="hud-item cracks">${crackHearts(state.cracks)}</div>
    </header>
    <div class="timer-wrap"><div id="timer-bar" class="timer-bar${lowTime}" style="width:${pct}%"></div><span id="timer-text" class="timer-text">${Math.ceil(state.secondsLeft)}s</span></div>
    <div class="word-preview ${length >= target ? 'ready' : ''}">${word ? word.split('').map(esc).join('') : '<span class="dim">your palindrome appears here…</span>'}</div>
    <div class="length-line">${length} / ${target} letters ${length >= target ? '— ready! Press Enter to submit.' : ''}${length >= PERFECT_LENGTH ? ' — PERFECT MIRROR ×2!' : ''}</div>
    ${boardHtml(state)}
    <div class="rack-label">Your rack — click a tile to place it${state.centreArmed ? ' in the CENTRE' : ''}${state.swapArmed ? ' — SWAP armed: click a tile to trade it' : ''}</div>
    <div class="rack">${tiles}</div>
    <div class="actions">
      <button id="centre-btn" class="btn ${state.centreArmed ? 'armed' : ''}">◆ Centre (C)</button>
      <button id="swap-btn" class="btn ${state.swapArmed ? 'armed' : ''}">⇄ Swap (${state.swapsLeft} left, −${SWAP_COST})</button>
      <button id="back-btn" class="btn">↩ Take back</button>
      <button id="submit-btn" class="btn primary" ${length >= target ? '' : 'disabled'}>✓ Submit (Enter)</button>
      <button id="skip-btn" class="btn danger">Skip round (−1 ♥)</button>
    </div>
    <p class="message">${state.message ? esc(state.message) : '&nbsp;'}</p>
    <p class="rules-strip">The mirror reflects your left half — every word is a palindrome. Forbidden letter this round: <b>${state.forbidden ?? 'none'}</b>. Odd lengths need a centre tile.</p>
  </section>`;
}

function renderRoundClear(state) {
  const last = state.lastRound;
  if (!last) return renderTitle(state);
  const cleared = last.word !== null;
  const isLast = state.round >= ROUNDS;
  return `
  <section class="screen clear-screen">
    <h2>${cleared ? '✦ Mirror complete! ✦' : '💔 The mirror cracked'}</h2>
    ${cleared
      ? `<div class="big-word">${last.word.split('').map(esc).join('')}</div>
         <p class="score-line">+${last.points} points ${last.perfect ? '— PERFECT MIRROR ×2!' : ''}</p>
         <p class="score-breakdown">${last.length} letters ×10 + tile values ${last.valueSum ?? 0} ×5 + ${last.secondsLeft ?? 0}s left ×2${last.perfect ? ', doubled' : ''}</p>`
      : `<p class="score-line">Round ${last.round} lost: ${last.lost ?? 'time ran out'}. One crack broken.</p>`}
    <p class="score-total">Score: <b>${state.score}</b> · Cracks left: ${crackHearts(state.cracks)}</p>
    ${isLast
      ? '<p>That was the last round.</p><button id="finish-btn" class="big-btn">See final score</button>'
      : `<button id="next-btn" class="big-btn">▶ Round ${state.round + 1} — target ${targetFor(state.round + 1)} letters</button>`}
  </section>`;
}

function renderOver(state) {
  const rows = state.history.map((h) => {
    if (h.word) return `<tr><td>Round ${h.round}</td><td class="word-cell">${h.word.split('').map(esc).join('')}</td><td>${h.length} letters</td><td>+${h.points}</td></tr>`;
    return `<tr class="lost-row"><td>Round ${h.round}</td><td>—</td><td>lost (${esc(h.lost ?? '')})</td><td>0</td></tr>`;
  }).join('');
  const won = state.cracks > 0 && state.history.filter((h) => h.word).length === ROUNDS;
  return `
  <section class="screen over-screen">
    <h2>${won ? '🏆 You mastered the mirror!' : 'Game over'}</h2>
    <p class="final-score">Final score: <b>${state.score}</b></p>
    <p>${won ? 'All five mirrors complete. The palace of palindromes salutes you.' : state.cracks <= 0 ? 'All three cracks broke. The mirror is dark.' : 'The last round is done.'}</p>
    <table class="history"><thead><tr><th>Round</th><th>Palindrome</th><th>Length</th><th>Points</th></tr></thead><tbody>${rows}</tbody></table>
    <button id="again-btn" class="big-btn">↻ Play again</button>
    <p class="foot-note">Tip for next time: save a pair for the centre, and swap a dead letter early — a 9-letter mirror doubles the round.</p>
  </section>`;
}

/** Render the whole screen for the current state. */
export function render(state) {
  const app = document.getElementById('app');
  if (state.screen === SCREEN_TITLE) app.innerHTML = renderTitle(state);
  else if (state.screen === SCREEN_PLAY) app.innerHTML = renderPlay(state);
  else if (state.screen === SCREEN_ROUND_CLEAR) app.innerHTML = renderRoundClear(state);
  else app.innerHTML = renderOver(state);
  document.title = `Mirrorwords — ${state.screen === SCREEN_PLAY ? `Round ${state.round}` : 'a palindrome mirror game'}`;
}

/** Update only the countdown bar and text, without a full re-render. */
export function updateTimer(state) {
  const bar = document.getElementById('timer-bar');
  const text = document.getElementById('timer-text');
  if (!bar || !text) return;
  const pct = Math.max(0, Math.round((state.secondsLeft / ROUND_SECONDS) * 100));
  bar.style.width = `${pct}%`;
  bar.classList.toggle('low', state.secondsLeft <= 10);
  text.textContent = `${Math.ceil(state.secondsLeft)}s`;
}
