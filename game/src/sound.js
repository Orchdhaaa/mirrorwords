// Sound: tiny synthesized beeps through WebAudio, no audio files, no network.
// The context is created on the first user gesture; M toggles mute.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx === null) {
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      ctx = AC ? new AC() : null;
    } catch {
      ctx = null;
    }
  }
  if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

/** Play one short tone. `freq` in Hz, `ms` duration, `type` oscillator shape. */
export function beep(freq, ms = 90, type = 'sine', volume = 0.06) {
  if (muted) return;
  const audio = ensureCtx();
  if (audio === null) return;
  try {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + ms / 1000);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000);
  } catch {
    // Sound is decoration; never let it break the game.
  }
}

export const sfx = {
  place() { beep(520, 70, 'sine'); },
  centre() { beep(660, 70, 'sine'); },
  back() { beep(330, 70, 'sine'); },
  denied() { beep(160, 140, 'square', 0.04); },
  submit() { beep(523, 90, 'sine'); setTimeout(() => beep(784, 140, 'sine'), 90); },
  perfect() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 120, 'sine'), i * 90)); },
  crack() { beep(220, 200, 'sawtooth', 0.05); setTimeout(() => beep(147, 260, 'sawtooth', 0.05), 120); },
};
