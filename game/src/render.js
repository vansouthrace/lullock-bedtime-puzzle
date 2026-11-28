// The drawing: one canvas, one quiet night. The sky, the stars, the moon and the three rings
// are all drawn from the world's state, so a screenshot of any state is exactly what a player
// sees — brighter at the opening, dimmer with every settled ring, darkest at the breathing cue.

import { MIN_GLOW, SKY } from './config.js';
import { PHASE_BREATHE, PHASE_DONE, PHASE_PLAY, PHASE_TITLE, breathNumber, breathState } from './world.js';

/** A tiny seeded random, so the stars are the same sky every session. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mix two hex colours by t, 0 for the first, 1 for the second. */
function mixColour(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

/** Fade a hex colour toward transparent by alpha, 0 to 1. */
function fadeColour(hex, alpha) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** The night's stars, fixed by seed so the sky never rearranges itself. */
function makeStars(width, height, count) {
  const random = mulberry32(20261129);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * width,
      y: random() * height * 0.9,
      radius: 0.6 + random() * 1.4,
      phase: random() * Math.PI * 2,
      speed: 0.15 + random() * 0.35,
    });
  }
  return stars;
}

let starsCache = null;
let starsKey = '';

/** Draw the whole scene for `world` onto `context`, sized `width` by `height`. */
export function renderWorld(context, world, width, height) {
  const dim = world.dim;
  const centreX = width / 2;
  const centreY = height * 0.46;
  const playRadius = Math.min(width, height) * 0.36;

  // The sky: a slow gradient that darkens with the session.
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, mixColour(SKY.topStart, SKY.topEnd, dim));
  sky.addColorStop(1, mixColour(SKY.bottomStart, SKY.bottomEnd, dim));
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  // The stars, twinkling slowly and fading as the night deepens.
  const key = `${width}x${height}`;
  if (starsKey !== key) {
    starsCache = makeStars(width, height, 130);
    starsKey = key;
  }
  const starAlpha = 0.9 * (1 - 0.65 * dim);
  for (const star of starsCache) {
    const twinkle = 0.7 + 0.3 * Math.sin(world.elapsed * star.speed + star.phase);
    context.globalAlpha = starAlpha * twinkle;
    context.fillStyle = '#dfe6ff';
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;

  // The moon at the centre, its glow dimming with the sky. Once the puzzle is done, the moon
  // steps aside: the breathing cue gets the dark sky to itself.
  if (world.phase === PHASE_TITLE || world.phase === PHASE_PLAY) {
    const moonRadius = playRadius * 0.2;
    const moonGlow = context.createRadialGradient(centreX, centreY, moonRadius * 0.2, centreX, centreY, moonRadius * 3.2);
    moonGlow.addColorStop(0, fadeColour('#f6ead0', 0.28 * (1 - 0.6 * dim)));
    moonGlow.addColorStop(1, fadeColour('#f6ead0', 0));
    context.fillStyle = moonGlow;
    context.fillRect(centreX - moonRadius * 3.2, centreY - moonRadius * 3.2, moonRadius * 6.4, moonRadius * 6.4);
    context.fillStyle = fadeColour('#f2e3c2', 1 - 0.45 * dim);
    context.beginPath();
    context.arc(centreX, centreY, moonRadius, 0, Math.PI * 2);
    context.fill();
    // Two soft craters, so the moon is a moon and not a lamp.
    context.fillStyle = fadeColour('#d9c49a', 0.5 * (1 - 0.4 * dim));
    context.beginPath();
    context.arc(centreX - moonRadius * 0.35, centreY - moonRadius * 0.2, moonRadius * 0.18, 0, Math.PI * 2);
    context.arc(centreX + moonRadius * 0.3, centreY + moonRadius * 0.3, moonRadius * 0.13, 0, Math.PI * 2);
    context.fill();
  }

  if (world.phase === PHASE_BREATHE || world.phase === PHASE_DONE) {
    drawBreath(context, world, width, height, dim);
  } else {
    drawRings(context, world, centreX, centreY, playRadius, dim);
  }
  drawText(context, world, width, height, dim);
}

/** The three rings, their glyphs, and the small marker star each lantern must rest under. */
function drawRings(context, world, centreX, centreY, playRadius, dim) {
  for (let index = 0; index < world.rings.length; index += 1) {
    const ring = world.rings[index];
    const radius = playRadius * ring.radius;
    const selected = world.phase === PHASE_PLAY && world.selected === index && !ring.settled;
    const baseAlpha = (ring.settled ? 0.85 : 0.6) * (1 - 0.45 * dim) + (ring.settled ? MIN_GLOW * 0.4 : 0);
    // The ring's circle.
    context.strokeStyle = fadeColour(ring.colour, Math.min(1, baseAlpha));
    context.lineWidth = selected ? 3 : 1.5;
    context.beginPath();
    context.arc(centreX, centreY, radius, 0, Math.PI * 2);
    context.stroke();
    // The marker star at the top: where the lantern glyph belongs.
    drawMarkerStar(context, centreX, centreY - radius, ring.colour, ring.settled ? 1 : 0.55 * (1 - 0.4 * dim));
    // The glyphs around the ring; glyph 0 is the lantern, brighter and larger.
    const spacing = (Math.PI * 2) / ring.glyphs;
    for (let g = 0; g < ring.glyphs; g += 1) {
      const angle = ring.angle - Math.PI / 2 + g * spacing;
      const x = centreX + Math.cos(angle) * radius;
      const y = centreY + Math.sin(angle) * radius;
      const isLantern = g === 0;
      const glow = ring.settled || isLantern ? 1 : 0.75;
      context.fillStyle = fadeColour(ring.colour, Math.min(1, baseAlpha * glow));
      if (isLantern) {
        drawLantern(context, x, y, 9);
      } else {
        context.beginPath();
        context.arc(x, y, 3.5, 0, Math.PI * 2);
        context.fill();
      }
    }
    // A settled ring joins its glyphs with faint lines: the constellation it completed,
    // still visible as the sky darkens.
    if (ring.settled) {
      const spacing = (Math.PI * 2) / ring.glyphs;
      context.strokeStyle = fadeColour(ring.colour, 0.3);
      context.lineWidth = 1;
      context.beginPath();
      for (let g = 0; g <= ring.glyphs; g += 1) {
        const angle = ring.angle - Math.PI / 2 + (g % ring.glyphs) * spacing;
        const x = centreX + Math.cos(angle) * radius;
        const y = centreY + Math.sin(angle) * radius;
        if (g === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
    if (selected) {
      context.strokeStyle = fadeColour('#ffffff', 0.25);
      context.setLineDash([4, 10]);
      context.lineWidth = 1;
      context.beginPath();
      context.arc(centreX, centreY, radius + 16, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
    }
  }
}

/** A small four-point star, the marker each lantern rests under. */
function drawMarkerStar(context, x, y, colour, alpha) {
  context.fillStyle = fadeColour(colour, alpha);
  context.beginPath();
  context.moveTo(x, y - 8);
  context.quadraticCurveTo(x, y, x + 8, y);
  context.quadraticCurveTo(x, y, x, y + 8);
  context.quadraticCurveTo(x, y, x - 8, y);
  context.quadraticCurveTo(x, y, x, y - 8);
  context.fill();
}

/** The lantern glyph: a small crescent moon, the one star that matters on each ring. */
function drawLantern(context, x, y, size) {
  context.beginPath();
  context.arc(x, y, size, -Math.PI * 0.35, Math.PI * 0.9);
  context.arc(x + size * 0.45, y - size * 0.2, size * 0.8, Math.PI * 0.85, -Math.PI * 0.3, true);
  context.closePath();
  context.fill();
}

/** The breathing cue: one soft circle, growing as you breathe in, shrinking as you breathe out. */
function drawBreath(context, world, width, height, dim) {
  const centreX = width / 2;
  const centreY = height * 0.44;
  const breath = breathState(world);
  const ease = breath.kind === 'in'
    ? 0.5 - 0.5 * Math.cos(Math.PI * breath.progress)
    : 0.5 + 0.5 * Math.cos(Math.PI * breath.progress);
  const radius = Math.min(width, height) * (0.1 + 0.09 * ease);
  const glow = context.createRadialGradient(centreX, centreY, radius * 0.3, centreX, centreY, radius * 2.2);
  glow.addColorStop(0, fadeColour('#c9b8ff', 0.22));
  glow.addColorStop(1, fadeColour('#c9b8ff', 0));
  context.fillStyle = glow;
  context.fillRect(centreX - radius * 2.2, centreY - radius * 2.2, radius * 4.4, radius * 4.4);
  context.strokeStyle = fadeColour('#d9ccff', 0.85);
  context.lineWidth = 2;
  context.beginPath();
  context.arc(centreX, centreY, radius, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = fadeColour('#efe8ff', 0.9);
  context.beginPath();
  context.arc(centreX, centreY, radius * 0.16, 0, Math.PI * 2);
  context.fill();
  void dim;
}

/** Every word on screen, sized to the window, in the same calm voice. */
function drawText(context, world, width, height, dim) {
  const textAlpha = 1 - 0.35 * dim;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  if (world.phase === PHASE_TITLE) {
    context.fillStyle = fadeColour('#f2ead8', 0.95);
    context.font = `300 ${Math.round(Math.min(width, height) * 0.085)}px Georgia, serif`;
    context.fillText('Lullock', width / 2, height * 0.16);
    context.fillStyle = fadeColour('#c9c2e8', 0.85);
    context.font = `italic ${Math.round(Math.min(width, height) * 0.028)}px Georgia, serif`;
    context.fillText('the bedtime puzzle that dims you to sleep', width / 2, height * 0.16 + Math.min(width, height) * 0.065);
    context.fillStyle = fadeColour('#e8e2f5', textAlpha);
    context.font = `${Math.round(Math.min(width, height) * 0.026)}px Georgia, serif`;
    context.fillText('Drag a ring to turn it · ← → turn the chosen ring · 1 2 3 choose a ring', width / 2, height * 0.86);
    context.fillText('Line each crescent lantern up under its star. No hurry — the sky dims itself.', width / 2, height * 0.86 + Math.min(width, height) * 0.04);
    context.fillStyle = fadeColour('#c9b8ff', 0.9);
    context.fillText('click anywhere to begin', width / 2, height * 0.86 + Math.min(width, height) * 0.09);
  } else if (world.phase === PHASE_PLAY) {
    const settled = world.rings.filter((r) => r.settled).length;
    context.fillStyle = fadeColour('#e8e2f5', textAlpha);
    context.font = `${Math.round(Math.min(width, height) * 0.024)}px Georgia, serif`;
    if (settled === 0) {
      context.fillText('turn the rings until each crescent rests under its star', width / 2, height * 0.9);
    } else if (settled < world.rings.length) {
      context.fillText('softer now — keep turning, gently', width / 2, height * 0.9);
    }
  } else if (world.phase === PHASE_BREATHE) {
    const breath = breathState(world);
    context.fillStyle = fadeColour('#f2ead8', 0.95);
    context.font = `300 ${Math.round(Math.min(width, height) * 0.045)}px Georgia, serif`;
    context.fillText(breath.kind === 'in' ? 'breathe in…' : 'breathe out…', width / 2, height * 0.72);
    context.fillStyle = fadeColour('#c9c2e8', 0.8);
    context.font = `${Math.round(Math.min(width, height) * 0.024)}px Georgia, serif`;
    context.fillText(`breath ${breathNumber(world)} of 4 · the puzzle is done, the night is yours`, width / 2, height * 0.78);
  } else if (world.phase === PHASE_DONE) {
    context.fillStyle = fadeColour('#f2ead8', 0.95);
    context.font = `300 ${Math.round(Math.min(width, height) * 0.05)}px Georgia, serif`;
    context.fillText('Goodnight.', width / 2, height * 0.72);
    context.fillStyle = fadeColour('#c9c2e8', 0.8);
    context.font = `${Math.round(Math.min(width, height) * 0.024)}px Georgia, serif`;
    context.fillText('the sky is quiet now — press R or click to begin again', width / 2, height * 0.79);
  }
}
