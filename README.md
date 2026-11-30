# Emberfall Vale

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Rieee-delrey/survival-game-20261130/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Rieee-delrey/survival-game-20261130/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A complete, original top-down 2D survival game for the [make.fun best survival game bounty](https://make.fun/c/best-survival-game-20261130-2200). You are a forager in a quiet vale: gather wood, stone, berries and fiber by day, craft a campfire, torch, spear, log walls, a shelter, bandages and cooked meals, and survive the wolves that hunt after dark and the boars that charge by daylight. Hunger drains all the time and faster at night; warmth drains at night unless you are near fire, torch or shelter; at zero hunger or zero warmth your health drains instead. Every dawn survived scores 100 — last 5 nights and a rescue boat comes at dawn of day 6.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open http://localhost:8080. No build step, no network requests, no external assets — everything is canvas-drawn and every sound is synthesized with WebAudio.

- **WASD / arrows** — move
- **E** (hold) or **click a resource** — chop trees, mine rocks, pick berries, pull fiber
- **C** — crafting panel (1–8 to craft): Campfire, Torch, Spear, Log Wall, Shelter, Bandage, Cook Berries, Cook Meat
- **B** — build a log wall in front of you
- **Q** — eat berries (or cooked berries)
- **Click** — strike with the spear
- **P** — pause, **M** — mute, **R** — try again after game over

## The loop

Daylight is for gathering and building; dusk is the warning; night belongs to the wolves, and the boars own the day — no hour is safe. A lit campfire holds wolves at the edge of its light, a torch pushes the dark back a little farther, a spear answers a wolf or boar that gets through, and a wall stops one cold. A shelter keeps you warm through the night and slowly mends you. Cooking berries or boar meat at a campfire turns a snack into a meal. Choices spend one resource to save another: wood for fire or walls, berries for hunger now or a cooked meal later, fiber for a torch, a shelter, or a bandage.

## Structure

One job per file, named for what it does, under `game/src/`:

| File | Job |
| --- | --- |
| `config.js` | tuned numbers, palette, recipes |
| `random.js` | seeded random |
| `world.js` | the vale: state, resources, structures |
| `daynight.js` | clock, light, weather |
| `player.js` | movement, hunger, warmth, health, eating |
| `gather.js` | chopping, mining, picking |
| `craft.js` | recipes: campfire, torch, spear, wall, shelter, bandage, cooking |
| `threat.js` | wolves and boars: spawning, circling fire, charging, biting, dying |
| `render.js` | canvas art, lighting, HUD, crafting panel |
| `input.js` | keyboard + mouse |
| `audio.js` | WebAudio synth sounds |
| `shots.js` | the four screenshot scenes |
| `main.js` | boot and the one loop |

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
