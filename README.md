# Sola Sprint

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/wxy051209-gif/sola-sprint/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/wxy051209-gif/sola-sprint/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Make.fun entry for the **best kart racer** competition. [View the live bounty page](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

Race seven rivals across two playable circuits built on one 120 Hz kart engine: the sunlit coastal arcades of **Porto Sole (Solar Bauhaus)** and the elevated night viaduct of **Sector 09 (Midnight Telemetry)**. Each Grand Prix is three laps of a 1.06 km circuit.

Open [game/index.html](game/index.html) in desktop Chrome with WebGL enabled, and pick **Solar** or **Midnight** directly on the main menu (or press `1` / `2`). The game also runs from any static server rooted at `game/`. All assets and scripts ship with it. No build, installation or internet connection is required.

## Racing tips

- Press the accelerator on the final count of 1 for a launch boost.
- Hold Space as you steer into a bend. Countersteer to control the slide. Release on yellow/cyan for a boost, or charge through to orange/acid-lime for a longer burst.
- Aim for the inner shortcut aprons and boost pads. A clean inside line shortens your lap.
- Drive through an item crate to fill your single item slot. Each crate refreshes per kart every lap. Use the item with `Shift` before collecting another.

| Pickup (Solar / Midnight) | Effect |
| --- | --- |
| Prism Boost / Overclock | Accelerate for just over two seconds. |
| Glaze Shield / Phase Shield | Block one hazard within ten seconds. |
| Sand Trap / EMP Pylon | Drop a hazard that spins and slows the next rival to hit it. |
| Mag Pull / Signal Lock | Accelerate towards the next kart. The burst is shorter in the lead. |

## Controls

| Key | Action |
| --- | --- |
| `W` / `A` / `S` / `D` or Arrow keys | Accelerate, brake, steer (Left/Right also switches theme on main menu) |
| `1` / `2` | Select Solar or Midnight theme on main menu |
| `Space` | Drift (release to boost) |
| `Shift` | Use item |
| `Esc` | Pause / resume |
| `M` | Mute / unmute audio |
| `Enter` | Start race |
| Mouse | Click UI buttons and theme selector |

## Local checks

With Node.js 22.18 or newer, run these from the project root.

```sh
node tools/race-test.cjs
node tools/check.mjs
```

Set `KIT_DIR` to the unpacked competition kit to compare the dossier library byte for byte. To inspect the exact local output in an empty directory, run `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Game design and credits

The 120 Hz simulation tracks distance along a closed spline, lateral position and heading. The AI shares the player's driving and collision rules. Its catch-up adjustment changes target pace by at most 7%. On slower devices the renderer reduces resolution and switches to baked scenery lighting.

The **Solar** and **Midnight** themes share the exact same physics, AI, item, and result flow while switching track geometry, lighting, stealth/roadster karts, wet-road reflections, procedural scenery, audio ambience, and HUD skins. All eight theme SVG badges and the Solar soundtrack ship locally; Web Audio synthesizes the engine, tyre noise, Midnight telemetry pulse, and race cues. The static renderer uses [Three.js r160](game/vendor/three.LICENSE.txt). The competition kit supplies `vendor/makefun-game.ts`.

## License

MIT © Orion Wang
