# Lullock — the bedtime puzzle that dims you to sleep

![make.fun bounty](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)
![make.fun rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/vansouthrace/lullock-bedtime-puzzle/rank.svg)
![make.fun reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/vansouthrace/lullock-bedtime-puzzle/reward.svg)

An entry for the [Lullock bounty on make.fun](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).

Lullock is a slow bedtime puzzle for one tired adult who wants to switch off. One session,
one puzzle: three rings turn around a quiet moon, each carrying a small crescent lantern.
Turn a ring until its lantern rests under its marker star and the ring settles with a soft
chime. Every settled ring dims the sky a little further and quiets the low hum a little more.
When all three rings are home, the puzzle is done and a short breathing cue closes the
session — four slow breaths in and out — then goodnight.

There is no score, no timer, no fail state and no fast action. Nothing rushes, flashes or
startles. The whole point is the wind down.

## How to play

- **Drag a ring** with the mouse to turn it, or use **← →** to turn the chosen ring.
- Press **1**, **2** or **3** (or **Tab**) to choose a ring.
- Line each crescent lantern up under its star at the top of its ring. A ring close to its
  star settles itself.
- Click, or press **Enter**, to begin; press **R** after the breathing cue to begin again.
- Sound starts on your first click or key press: a low hum that quiets as the sky dims, and
  one soft chime per settled ring.

## Run it

No install, no build step, no network. Serve `game/` with any static server and open
`index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

The game is one page and one canvas. Every sound is synthesized in the browser with the
Web Audio API — there are no audio, image or font files to load, so the whole session works
fully offline.

## Screenshots

The three screenshots in `screenshots/` are real renders of the game's own code in a
headless browser, staged by `game/src/shots.js`:

1. `1-start.jpg` — the title screen, rings out of line, sky at its brightest.
2. `2-play.jpg` — two rings settled, the third a breath from its star, sky two thirds dim.
3. `3-end.jpg` — the closing breathing cue at the dim end of the session.

## Structure

- `game/index.html` — the page: one canvas, no external assets.
- `game/src/config.js` — palette, rings, dim steps and breathing timings.
- `game/src/world.js` — the puzzle state: rings, dim, phases, breathing.
- `game/src/render.js` — the drawing: sky, stars, moon, rings, breathing cue.
- `game/src/input.js` — mouse drag and keyboard controls.
- `game/src/audio.js` — the hum and the chimes, synthesized in the browser.
- `game/src/shots.js` — the three staged screenshot scenes.
- `game/src/main.js` — the loop and the screenshot mode.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json`.
- `screenshots/` — real renders of the game: the title, a session two rings in, and the
  breathing cue.

## License

MIT — see [LICENSE](LICENSE).
