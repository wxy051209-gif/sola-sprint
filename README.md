# Sola Sprint

[![make.fun · best-kart-racer-game-20261222-1600](https://github.com/wxy051209-gif/sola-sprint/badge/best-kart-racer-game-20261222-1600.svg)](https://github.com/wxy051209-gif/sola-sprint/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://github.com/wxy051209-gif/sola-sprint/badge/best-kart-racer-game-20261222-1600/wxy051209-gif/sola-sprint/rank.svg)](https://github.com/wxy051209-gif/sola-sprint/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://github.com/wxy051209-gif/sola-sprint/badge/best-kart-racer-game-20261222-1600/wxy051209-gif/sola-sprint/reward.svg)](https://github.com/wxy051209-gif/sola-sprint/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Make.fun entry for the **best kart racer** competition. [View the live bounty page](https://github.com/wxy051209-gif/sola-sprint/bounty/best-kart-racer-game-20261222-1600).

Race seven rivals through the white arcades and lighthouse bends of Porto Sole. Each Grand Prix is three laps of a 1.06 km coastal circuit.

Open [game/index.html](game/index.html) in desktop Chrome with WebGL enabled. The game also runs from any static server rooted at `game/`. All assets and scripts ship with it. No build, installation or internet connection is required.

## Racing tips

- Press the accelerator on the final count of 1 for a launch boost.
- Hold Space as you steer into a bend. Countersteer to control the slide. Release on yellow for a boost, or charge through to orange for a longer burst.
- Aim for the gold-striped inner aprons and orange chevron pads. A clean inside line shortens your lap.
- Drive through a turquoise box to fill your single item slot. Use the item before collecting another.

| Pickup | Effect |
| --- | --- |
| Prism Boost | Accelerate for just over two seconds. |
| Glaze Shield | Block one sand trap within ten seconds. |
| Sand Trap | Drop a hazard that spins and slows the next rival to hit it. |
| Mag Pull | Accelerate towards the next kart. The burst is shorter in the lead. |

## Controls

| Key | Action |
| --- | --- |
| `W` / `A` / `S` / `D` or Arrow keys | Accelerate, brake, steer |
| `Space` | Drift (release to boost) |
| `Shift` | Use item |
| `Esc` | Pause / resume |
| `M` | Mute / unmute audio |
| `Enter` | Start race |
| Mouse | Click UI buttons |

## Local checks

With Node.js 22.18 or newer, run these from the project root.

```sh
node tools/race-test.cjs
node tools/check.mjs
```

Set `KIT_DIR` to the unpacked competition kit to compare the dossier library byte for byte. To inspect the exact local output in an empty directory, run `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Game design and credits

The 120 Hz simulation tracks distance along a closed spline, lateral position and heading. The AI shares the player's driving and collision rules. Its catch-up adjustment changes target pace by at most 7%. On slower devices the renderer reduces resolution and switches to baked scenery lighting.

The Solar theme defines the track, livery, architecture placement, lighting and interface palette. The scenery, vehicles and effects use procedural geometry. The four Solar badges and looping soundtrack are local assets. Web Audio synthesizes the engine, tyre noise and race cues. The static renderer uses [Three.js r160](game/vendor/three.LICENSE.txt). The competition kit supplies `vendor/makefun-game.ts`.

## License

MIT © Orion Wang
