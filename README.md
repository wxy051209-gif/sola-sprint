# Sola Sprint

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/wxy051209-gif/sola-sprint/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/wxy051209-gif/sola-sprint/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Make.fun entry for the **best kart racer** competition. [View the live bounty page](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

Race seven rivals across three playable art-directed circuits built on one 120 Hz kart engine: the sunlit coastal arcades of **Porto Sole (Solar Bauhaus)**, the elevated night viaduct of **Sector 09 (Midnight Telemetry)**, and the 1970s countryside rally loop of **Colline 74 (Riso Grand Prix)**. Each Grand Prix is three laps of a 1.06 km circuit.

Open [game/index.html](game/index.html) in desktop Chrome with WebGL enabled, and pick **Solar**, **Midnight**, or **Riso '74** (`1` / `2` / `3`), choose **AI Difficulty** (`Easy / Normal / Hard / Hell` via `Q` / `E`, default `Normal`), and toggle **1P Solo** or **2P Split-Screen** (`Tab`) directly on the main menu. The game also runs from any static server rooted at `game/`. All assets and scripts ship with it. No build, installation or internet connection is required.

## Racing tips

- Press the accelerator on the final count of 1 for a launch boost.
- Hold Space (P1) or Right Shift / Numpad 0 (P2) as you steer into a bend. Countersteer to control the slide. Release on yellow/cyan for a boost, or charge through to orange/acid-lime/vermilion for a longer burst.
- Aim for the inner shortcut aprons and boost pads. A clean inside line shortens your lap.
- Drive through an item crate to fill your single item slot. Crate rows dynamically randomize and rotate their zone and lane formation across races and laps to keep every lap fresh. An overhead floating badge appears above every kart holding an item (both players and AI) so you can read threats at a glance. Each crate refreshes per kart every lap.

| Pickup (Solar / Midnight / Riso '74) | Effect |
| --- | --- |
| Prism Boost / Overclock / Overprint Turbo | Accelerate for just over two seconds. |
| Glaze Shield / Phase Shield / Spring Bumper | Block one hazard within ten seconds. |
| Sand Trap / EMP Pylon / Ink Splash | Drop a hazard that spins and slows the next rival to hit it. |
| Mag Pull / Signal Lock / Draft Tow | Accelerate towards the next kart. The burst is shorter in the lead. |

## Controls

| Key | Action |
| --- | --- |
| `W` / `A` / `S` / `D` (or Arrows in 1P) | Player 1 (Left in 2P) accelerate, brake, steer (Left/Right also cycles themes on main menu) |
| `Space` / `Left Shift` | Player 1 drift boost / use item |
| `↑` / `←` / `↓` / `→` | Player 2 (Right in 2P) accelerate, brake, steer |
| `Right Shift` or `Numpad 0` / `Enter` or `/` | Player 2 drift boost / use item (`Numpad Enter`, `Numpad /`, `.` also supported) |
| `1` / `2` / `3` | Select Solar, Midnight, or Riso '74 scene on main menu (live BGM switch) |
| `Q` / `E` | Select AI difficulty (`Easy`, `Normal`, `Hard`, `Hell`) on main menu |
| `Tab` | Toggle `1P Solo` / `2P Split-Screen` (Left/Right) on main menu |
| `-` / `+` or toolbar slider | Adjust music & sound volume (`0%–100%`, persisted locally) |
| `Esc` / `M` / `Enter` | Pause / mute audio / start race on menu |
| Mouse | Click UI buttons, scene cards, difficulty tiers, 1P/2P toggle, and volume slider |

## Local checks

With Node.js 22.18 or newer, run these from the project root.

```sh
node tools/race-test.cjs
node tools/check.mjs
```

Set `KIT_DIR` to the unpacked competition kit to compare the dossier library byte for byte. To inspect the exact local output in an empty directory, run `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Game design and credits

The 120 Hz simulation tracks distance along a closed spline, lateral position and heading. The AI shares the player's driving and collision rules. Four AI difficulty tiers (**Easy**, **Normal**, **Hard**, **Hell**) adjust rival pace, rubber-banding ceiling, and item cadence while preserving identical player handling physics. Local **2P Split-Screen** runs both cameras on a single WebGL context using scissored viewports. On slower devices the renderer reduces resolution and switches to baked scenery lighting.

The **Solar**, **Midnight**, and **Riso '74** themes share the exact same physics, AI, item, and result flow while switching track geometry, lighting, roadster/stealth/cigar karts, ink outlines, wet-road reflections, paper grain/halftone print overlays, overhead floating item badges (player & AI), dynamic boost speed lines, procedural scenery, and HUD skins (including a mechanical analog tachometer in Riso '74). All twelve theme SVG badges and the Solar soundtrack ship locally; Web Audio synthesizes the engine, tyre noise, per-item pickup/use/hit/block SFX, kart bump & wall scrape SFX, drift charge & lap fanfares, and three distinct scene BGMs (Solar marimba/handclap/brass accent over `bgm-solar.mp3`, Midnight dark synth bass/string pad/electronic kick, and Riso '74 1970s funk bass/big-band horn riffs/drum kit) that switch live on the main menu. The static renderer uses [Three.js r160](game/vendor/three.LICENSE.txt). The competition kit supplies `vendor/makefun-game.ts`.

## License

MIT © Orion Wang
