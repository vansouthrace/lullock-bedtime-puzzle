// The screenshot scenes behind ?shot=start|play|end. Each one stages the real world into the
// state a short session really reaches — the title screen, a session two rings in with the
// third nearly home and the sky half-dimmed, and the closing breathing cue — so every
// screenshot is a frame the game itself draws, never a mock-up.

import { PHASE_BREATHE, PHASE_PLAY, PHASE_TITLE } from './world.js';

/**
 * Stage `world` into the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.phase = PHASE_PLAY;
    // Two rings settled, the sky two thirds dimmed; the third ring a breath from its star.
    world.rings[0].angle = world.rings[0].target;
    world.rings[0].settled = true;
    world.rings[1].angle = world.rings[1].target;
    world.rings[1].settled = true;
    world.rings[2].angle = world.rings[2].target + 0.22;
    world.rings[2].settling = false;
    world.selected = 2;
    world.dim = 2 / 3;
    world.dimTarget = 2 / 3;
    world.elapsed = 96;
    return { screen: PHASE_PLAY };
  }
  if (name === 'end') {
    world.phase = PHASE_BREATHE;
    // Every ring settled, the sky at its dimmest, the breathing cue one breath in: the circle
    // is mid-grow, so the shot shows the cue doing its work rather than sitting still.
    for (const ring of world.rings) {
      ring.angle = ring.target;
      ring.settled = true;
    }
    world.dim = 1;
    world.dimTarget = 1;
    world.breath = 0.16;
    world.elapsed = 210;
    return { screen: PHASE_BREATHE };
  }
  // The start: the title screen, the rings out of line, the sky at its brightest.
  world.phase = PHASE_TITLE;
  world.elapsed = 12;
  return { screen: PHASE_TITLE };
}
