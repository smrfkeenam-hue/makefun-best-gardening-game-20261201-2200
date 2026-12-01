[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/smrfkeenam-hue/makefun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/smrfkeenam-hue/makefun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# MOSSVALE — a garden that grows with the seasons

A cozy gardening game for the [best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty on make.fun. Plant seeds, water the soil, harvest the crops — and earn 1200 coins before the Harvest Festival on day 28.

## How to play

- **Plant:** pick a seed packet in the sidebar, then click an empty plot.
- **Water:** take the watering can (key 2) and click a plot. Crops only grow on wet soil, and wet soil grows them a quarter faster.
- **Harvest:** click a READY crop to pick it into your basket, then SELL it.
- **Seasons matter:** tomatoes love summer, pumpkins love autumn, lettuce loves spring and autumn. Winter slows everything down — tomatoes and pumpkins stop growing entirely.
- **Soil remembers:** every harvest leaves the soil richer, so the next crop in that plot grows faster.
- **Weather:** rain waters everything for free; sunny days dry the soil fast.
- **Goal:** earn 1200 coins by the end of day 28 to win the Harvest Festival.

Keys: `1` hand, `2` watering can, `3` shovel, `E` end day, `S` sell, `P` pause, `Space` confirm, `R` restart at the festival.

## The crops

| Crop | Days | Seed | Sells | Loves |
| --- | --- | --- | --- | --- |
| Radish | 2 | 3c | 8c | any season |
| Lettuce | 3 | 5c | 14c | spring, autumn |
| Tomato | 5 | 9c | 26c | summer |
| Pumpkin | 7 | 14c | 45c | autumn |
| Blueberry | 6 | 12c | 38c | summer, autumn — fruits twice |

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network: `game/` is plain static files (canvas, ES modules).

## Layout

- `main.ts` — the hand-in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` — the page.
- `game/src/config.js` — every tuning number, crop, season and colour.
- `game/src/world.js` — the garden rules: plots, water, soil, seasons, coins.
- `game/src/render.js` — everything the player sees, painted on canvas.
- `game/src/layout.js` — every rect the renderer draws and the input hit-tests.
- `game/src/input.js` — mouse and keys.
- `game/src/sounds.js` — tiny WebAudio blips, no audio files.
- `game/src/shots.js` — the deterministic screenshot scenes.
- `game/src/random.js` — the seeded random number generator.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
