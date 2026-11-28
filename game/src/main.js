// Lullock's entry point: the loop, the canvas sizing, and the screenshot mode.
// A normal visit runs the loop; a visit with ?shot=start|play|end stages one scene and draws
// a single frame, so a screenshot is a real frame of the real game.

import { STEP } from './config.js';
import { createAudio, fadeOut, playChime, setDim } from './audio.js';
import { attachInput } from './input.js';
import { renderWorld } from './render.js';
import { stageShot } from './shots.js';
import { PHASE_BREATHE, createWorld, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const status = document.getElementById('status');
const world = createWorld();
const audio = createAudio();
const input = attachInput(canvas, world, audio);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

/** Fit the canvas to the window, keeping the drawing crisp on dense screens. */
function resize() {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * scale);
  canvas.height = Math.floor(window.innerHeight * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
}

/** How many rings have settled, so the loop can notice a new one and chime for it. */
function settledCount() {
  return world.rings.filter((ring) => ring.settled).length;
}

function announce() {
  const settled = settledCount();
  if (world.phase === PHASE_BREATHE) {
    status.textContent = 'The puzzle is done. Breathe in, breathe out, and rest.';
  } else if (settled > 0) {
    status.textContent = `${settled} of 3 rings settled. The sky grows dimmer and quieter.`;
  } else {
    status.textContent = 'Turn the rings until each crescent lantern rests under its star.';
  }
}

if (shotName !== null) {
  // Screenshot mode: one staged frame, then stop — no loop, no sound, no motion.
  resize();
  stageShot(shotName, world);
  renderWorld(context, world, window.innerWidth, window.innerHeight);
  window.__lullockReady = true;
} else {
  resize();
  window.addEventListener('resize', resize);
  let last = performance.now();
  let accumulator = 0;
  let chimed = 0;
  let faded = false;
  let lastAnnouncedPhase = world.phase;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    while (accumulator >= STEP) {
      input.updateKeys(STEP);
      stepWorld(world, STEP);
      accumulator -= STEP;
    }
    const settled = settledCount();
    if (settled > chimed) {
      playChime(audio, settled - 1);
      chimed = settled;
      announce();
    }
    setDim(audio, world.dim);
    if (world.phase === PHASE_BREATHE && !faded) {
      faded = true;
      fadeOut(audio);
      announce();
    }
    // The title screen's hint changes once the session begins; keep the announcement fresh.
    if (world.phase !== lastAnnouncedPhase) {
      lastAnnouncedPhase = world.phase;
      announce();
    }
    renderWorld(context, world, window.innerWidth, window.innerHeight);
    requestAnimationFrame(frame);
  }
  announce();
  requestAnimationFrame(frame);
}
