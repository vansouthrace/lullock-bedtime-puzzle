// Lullock's constants: the palette, the three night rings, the dim steps and the breathing cue.
// One clear job: every number the rest of the game agrees on lives here, so tuning the calm
// never means hunting through the drawing or the puzzle code.

/** The sky's colours, from the brighter opening to the dim end of a session. */
export const SKY = {
  topStart: '#1b2450',
  bottomStart: '#0b1026',
  topEnd: '#05060f',
  bottomEnd: '#02030a',
};

/** The three rings, outer to inner: radius share of the play circle, glyph count, start and target angles. */
export const RINGS = [
  { name: 'moth', radius: 0.94, glyphs: 7, start: 0.9, target: 0.0, colour: '#c9b8ff' },
  { name: 'owl', radius: 0.7, glyphs: 5, start: -1.4, target: 0.0, colour: '#a8d8c8' },
  { name: 'fox', radius: 0.46, glyphs: 3, start: 2.1, target: 0.0, colour: '#f2c9a0' },
];

/** How close, in radians, a ring must be to its target before it settles on its own. */
export const SETTLE_TOLERANCE = 0.06;
/** How fast a dragged ring turns, in radians per radian of pointer travel around the centre. */
export const DRAG_GAIN = 1.0;
/** How fast the arrow keys turn the selected ring, radians per second. */
export const KEY_SPEED = 0.55;
/** How quickly the scene dims toward its next step, per second (slow on purpose). */
export const DIM_RATE = 0.35;
/** How quickly a settling ring eases the last little way home, per second. */
export const SNAP_RATE = 1.4;
/** The faintest the settled rings ever glow, so a finished sky still reads in the dark. */
export const MIN_GLOW = 0.25;
/** How far a pointer may be from a ring's circle, in pixels, and still grab that ring. */
export const GRAB_TOLERANCE = 34;

/** The breathing cue: seconds for one slow breath in, one slow breath out, and how many breaths close a session. */
export const BREATH = {
  inSeconds: 5,
  outSeconds: 5,
  count: 4,
};

/** The fixed-step size the simulation advances in, seconds. */
export const STEP = 1 / 60;
