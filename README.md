# Sproutbound Seasons — a four-season gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ty-kepo/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ty-kepo/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An entry for the make.fun bounty [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200).

Twenty-four beds, six crops, four seasons of fourteen days. Hoe the
soil, sow your seed, and keep every bed watered — each night grows
what you tended and dries what you forgot. Fast Sunleaf Lettuce pays
in two days; the Star Pumpkin takes seven and only loves autumn.
Water and soil carry between days, prices wander daily, and the
season calendar is always on screen, so the real game is choosing
what to plant now for the season that is coming.

## How to play

Serve the game locally, then open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files.

| Input | Action |
| --- | --- |
| W A S D / arrow keys | Walk the garden |
| Click a bed | Walk there and use the selected tool |
| E / Space | Use the selected tool on the nearest bed |
| 1–5 | Pick a tool: hoe, seeds, watering can, basket, scythe |
| Q / Tab | Next seed in the pouch |
| Click the well | Refill the watering can |
| N / End Day button | End the day: night grows what was watered |
| M | Sound on/off |

## The rules in ten seconds

- **Beds** start wild. Hoe them, plant seed, and watch the blue
  moisture bar: a crop only grows on nights its soil is wet enough,
  and two dry nights wither it. The green bar is growth — ripe crops
  glow gold and wait for the basket.
- **Six crops on six schedules**: Sunleaf (2 days), Ember Carrot (3),
  Moonberry (4, and the bush fruits again), Gold Melon (6), Frost
  Kale (4, cold-loving), Star Pumpkin (7). In-season crops grow at
  full speed; off-season they crawl, and winter nearly stops all but
  the kale.
- **The watering can** holds six charges; the well refills it free.
  Rain waters every bed, golden sun speeds growth, and tomorrow's
  sky is always forecast — plan tonight's watering around it.
- **Soil remembers**: harvesting tires a bed, fallow tilled soil
  recovers, and moisture carries over, so a bed watered late needs
  less tomorrow.
- **The market** reprices every crop daily (▲▼ on the board), and
  each season puts one crop in demand at +30%. Sell into strength,
  hold through a dip, and finish the rolling quests for bonus coins.
- **Energy** limits each day's work; ending the day brings a clean
  summary — what ripened, what withered, tomorrow's weather — and
  dawn refills you. Lifetime earnings climb the ranks from Sprout to
  Seasonkeeper.

## Layout

- `game/` — the playable game: `index.html`, `style.css`, and one
  module per job under `game/src/` (config, random, garden, economy,
  world, audio, input, render, shots, main).
- `main.ts` — hands the entry in: copies `game/` and `screenshots/`
  to the output and writes `dossier.json` with the vendored make.fun
  library.
- `screenshots/` — four real frames of the game: a spring garden at
  every growth stage with the can mid-pour, a summer harvest, an
  autumn pumpkin patch, and the day's summary.
- `serve.ts` — a tiny local static server for play-testing.

All art is drawn in code, all sound is synthesized with WebAudio, and
the game makes no network request.
