// Lullock's sound, all of it synthesized in the browser: a low two-note hum that slowly quiets
// as the sky dims, and one soft chime each time a ring settles. Nothing is loaded from a file,
// nothing startles, and nothing plays until the player first touches the game.

/** The hum's two root notes, low enough to feel like a room at night. */
const HUM_FREQUENCIES = [110, 164.81];
/** The chime's notes, one per ring, rising gently outward to inward. */
const CHIME_NOTES = [523.25, 587.33, 659.25];

/** The audio engine: created on the first gesture, silent until then. */
export function createAudio() {
  return {
    context: null,
    humGain: null,
    chimeGain: null,
    started: false,
  };
}

/** Build the audio graph, if the browser allows it. Call only from a user gesture. */
export function startAudio(audio) {
  if (audio.started) return;
  let context;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
  } catch {
    return;
  }
  audio.context = context;
  audio.started = true;

  // The hum: two soft triangle tones, a slow swell, and a low-pass so it stays warm.
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  audio.humGain = context.createGain();
  audio.humGain.gain.value = 0.0;
  audio.humGain.connect(filter);
  filter.connect(context.destination);
  for (const frequency of HUM_FREQUENCIES) {
    const voice = context.createOscillator();
    voice.type = 'triangle';
    voice.frequency.value = frequency;
    voice.connect(audio.humGain);
    voice.start();
  }
  const swell = context.createOscillator();
  swell.type = 'sine';
  swell.frequency.value = 0.07;
  const swellGain = context.createGain();
  swellGain.gain.value = 0.012;
  swell.connect(swellGain);
  swellGain.connect(audio.humGain.gain);
  swell.start();
  // The hum fades in over four slow seconds: it never starts with a sudden sound.
  audio.humGain.gain.linearRampToValueAtTime(0.05, context.currentTime + 4);

  audio.chimeGain = context.createGain();
  audio.chimeGain.gain.value = 0.16;
  audio.chimeGain.connect(context.destination);
}

/** The hum quiets as the sky dims: 1 at the bright opening, 0.25 at the dim end. */
export function setDim(audio, dim) {
  if (!audio.context || !audio.humGain) return;
  const level = 0.05 * (1 - 0.75 * dim);
  audio.humGain.gain.linearRampToValueAtTime(level, audio.context.currentTime + 1.5);
}

/** One soft chime when a ring settles: a sine note that fades over three slow seconds. */
export function playChime(audio, ringIndex) {
  if (!audio.context || !audio.chimeGain) return;
  const context = audio.context;
  const voice = context.createOscillator();
  voice.type = 'sine';
  voice.frequency.value = CHIME_NOTES[ringIndex % CHIME_NOTES.length];
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.5, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
  voice.connect(gain);
  gain.connect(audio.chimeGain);
  voice.start(now);
  voice.stop(now + 3.2);
}

/** Fade everything out when the session closes, so the end is silence. */
export function fadeOut(audio) {
  if (!audio.context || !audio.humGain) return;
  audio.humGain.gain.linearRampToValueAtTime(0.0, audio.context.currentTime + 3);
}
