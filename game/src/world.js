// The puzzle's state: three slow rings around a quiet moon, the dim that follows each settled
// ring, and the breathing cue that closes a session. No score, no timer, no fail state — the
// world only ever moves toward darker and quieter.

import { BREATH, DIM_RATE, RINGS, SETTLE_TOLERANCE, SNAP_RATE, STEP } from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_DONE = 'done';

/** The smallest angle between two headings, in (-PI, PI]. */
export function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** A fresh session: the rings out of line, the sky at its brightest, the moon waiting. */
export function createWorld() {
  return {
    phase: PHASE_TITLE,
    rings: RINGS.map((ring) => ({
      name: ring.name,
      radius: ring.radius,
      glyphs: ring.glyphs,
      colour: ring.colour,
      angle: ring.start,
      target: ring.target,
      settled: false,
      settling: false,
    })),
    selected: 0,
    /** 0 is the bright opening, 1 is the dim end; it only ever rises, one third per settled ring. */
    dim: 0,
    dimTarget: 0,
    /** Breath progress, 0 to 1 across the whole closing cue. */
    breath: 0,
    elapsed: 0,
  };
}

/** Start the session from the title screen. */
export function beginSession(world) {
  if (world.phase === PHASE_TITLE) world.phase = PHASE_PLAY;
}

/** Turn the selected ring by `delta` radians (keys), or a named ring (drag). */
export function turnRing(world, index, delta) {
  const ring = world.rings[index];
  if (!ring || ring.settled || world.phase !== PHASE_PLAY) return;
  ring.angle += delta;
}

/** A ring has been let go close to its target: ease it home and lock it. */
function settleRing(world, ring) {
  ring.settling = true;
  const settled = world.rings.filter((r) => r.settled).length;
  // The dim target counts this ring too: the sky darkens as the ring glides home, not after.
  world.dimTarget = Math.min(1, (settled + 1) / world.rings.length);
}

/** One fixed step of the simulation. */
export function stepWorld(world, dt) {
  world.elapsed += dt;
  // The dim follows its target slowly, never in a jump.
  if (world.dim < world.dimTarget) {
    world.dim = Math.min(world.dimTarget, world.dim + DIM_RATE * dt);
  }
  for (const ring of world.rings) {
    if (ring.settled) continue;
    if (ring.settling) {
      const diff = angleDifference(ring.target, ring.angle);
      ring.angle += diff * Math.min(1, SNAP_RATE * dt);
      if (Math.abs(angleDifference(ring.target, ring.angle)) < 0.004) {
        ring.angle = ring.target;
        ring.settled = true;
        ring.settling = false;
        if (world.rings.every((r) => r.settled)) {
          world.phase = PHASE_BREATHE;
          world.breath = 0;
        }
      }
    } else if (Math.abs(angleDifference(ring.target, ring.angle)) < SETTLE_TOLERANCE) {
      settleRing(world, ring);
    }
  }
  if (world.phase === PHASE_BREATHE) {
    world.breath = Math.min(1, world.breath + dt / (BREATH.count * (BREATH.inSeconds + BREATH.outSeconds)));
    if (world.breath >= 1) world.phase = PHASE_DONE;
  }
}

/** The current breath: 'in' or 'out', and how far through it, 0 to 1. */
export function breathState(world) {
  const cycle = BREATH.inSeconds + BREATH.outSeconds;
  const t = (world.breath * BREATH.count * cycle) % cycle;
  if (t < BREATH.inSeconds) return { kind: 'in', progress: t / BREATH.inSeconds };
  return { kind: 'out', progress: (t - BREATH.inSeconds) / BREATH.outSeconds };
}

/** Which breath of the closing cue the player is on, 1-based. */
export function breathNumber(world) {
  return Math.min(BREATH.count, Math.floor(world.breath * BREATH.count) + 1);
}

/** Start again from the beginning: fresh rings, bright sky, no memory of the last session. */
export function resetWorld(world) {
  const fresh = createWorld();
  fresh.phase = PHASE_PLAY;
  Object.assign(world, fresh);
}

export { STEP };
