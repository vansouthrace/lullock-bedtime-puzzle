// The controls: drag a ring with the mouse (or a finger), or turn the chosen ring with the
// arrow keys and pick a ring with 1, 2, 3. Everything is slow on purpose — a dragged ring
// follows the pointer, never spins, and a released ring near its star settles itself.

import { DRAG_GAIN, GRAB_TOLERANCE, KEY_SPEED } from './config.js';
import { startAudio } from './audio.js';
import { PHASE_DONE, PHASE_PLAY, PHASE_TITLE, angleDifference, beginSession, resetWorld, turnRing } from './world.js';

/** Attach the controls to `canvas` for `world`; returns a small handle to release them. */
export function attachInput(canvas, world, audio) {
  const state = {
    dragging: -1,
    lastAngle: 0,
    keys: new Set(),
  };

  /** The pointer's angle around the play centre, in radians. */
  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const centreX = rect.width / 2;
    const centreY = rect.height * 0.46;
    return Math.atan2(event.clientY - rect.top - centreY, event.clientX - rect.left - centreX);
  }

  /** How far the pointer is from the play centre, in pixels. */
  function pointerRadius(event) {
    const rect = canvas.getBoundingClientRect();
    const centreX = rect.width / 2;
    const centreY = rect.height * 0.46;
    const dx = event.clientX - rect.left - centreX;
    const dy = event.clientY - rect.top - centreY;
    return Math.hypot(dx, dy);
  }

  /** Which ring, if any, the pointer is close enough to grab. */
  function ringAt(event) {
    const playRadius = Math.min(canvas.clientWidth, canvas.clientHeight) * 0.36;
    const radius = pointerRadius(event);
    let best = -1;
    let bestDistance = Infinity;
    for (let index = 0; index < world.rings.length; index += 1) {
      const ring = world.rings[index];
      if (ring.settled) continue;
      const distance = Math.abs(radius - playRadius * ring.radius);
      if (distance < GRAB_TOLERANCE && distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    }
    return best;
  }

  function onPointerDown(event) {
    startAudio(audio);
    if (world.phase === PHASE_TITLE) {
      beginSession(world);
      return;
    }
    if (world.phase === PHASE_DONE) {
      resetWorld(world);
      return;
    }
    if (world.phase !== PHASE_PLAY) return;
    const ring = ringAt(event);
    if (ring === -1) return;
    state.dragging = ring;
    state.lastAngle = pointerAngle(event);
    world.selected = ring;
    canvas.classList.add('dragging');
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (state.dragging === -1) return;
    const angle = pointerAngle(event);
    const delta = angleDifference(angle, state.lastAngle) * DRAG_GAIN;
    state.lastAngle = angle;
    turnRing(world, state.dragging, delta);
  }

  function onPointerUp(event) {
    if (state.dragging === -1) return;
    state.dragging = -1;
    canvas.classList.remove('dragging');
    if (event.pointerId !== undefined && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  }

  function onKeyDown(event) {
    startAudio(audio);
    if (event.key === 'r' || event.key === 'R') {
      if (world.phase === PHASE_DONE) resetWorld(world);
      return;
    }
    if (world.phase === PHASE_TITLE) {
      if (event.key === 'Enter' || event.key === ' ') beginSession(world);
      return;
    }
    if (world.phase !== PHASE_PLAY) return;
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      const index = Number(event.key) - 1;
      if (!world.rings[index].settled) world.selected = index;
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      state.keys.add(event.key);
      event.preventDefault();
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      for (let step = 1; step <= world.rings.length; step += 1) {
        const next = (world.selected + step) % world.rings.length;
        if (!world.rings[next].settled) {
          world.selected = next;
          break;
        }
      }
    }
  }

  function onKeyUp(event) {
    state.keys.delete(event.key);
  }

  /** Advance the keys' turning; call once per frame with the frame's seconds. */
  function updateKeys(dt) {
    if (world.phase !== PHASE_PLAY) return;
    let direction = 0;
    if (state.keys.has('ArrowLeft')) direction -= 1;
    if (state.keys.has('ArrowRight')) direction += 1;
    if (direction !== 0) turnRing(world, world.selected, direction * KEY_SPEED * dt);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return { updateKeys, state };
}
