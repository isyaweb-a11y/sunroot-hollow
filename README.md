# 🌻 Sunroot Hollow — a gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/isyaweb-a11y/sunroot-hollow/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/isyaweb-a11y/sunroot-hollow/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

**Sunroot Hollow** is a complete, original gardening game that plays offline in a
desktop browser from static files — no network request, no build step, no library.
Till the soil, sow the seeds, keep them watered, pull the weeds, and sell the
harvest before the year runs out.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080).

| Key / click | Does |
|---|---|
| `1` Hoe, `2` Seeds, `3` Watering can, `4` Basket | Choose a tool |
| Click a plot | Use the current tool on it |
| `Q` / `E` | Cycle the seed pouch · `H` buys a seed |
| `WASD` / arrow keys | Walk the gardener (Space uses the tool where she stands) |
| Click the well | Refill the watering can |
| `P` pause · `M` mute | |

## The garden

- **30 plots in 6 beds**, each crop drawn by hand at five growth stages — seed,
  sprout, growing, mature, ripe.
- **Four crops** with their own price, speed and favourite season: Tomato
  (Summer), Carrot (Spring), Sunflower (Summer), Pumpkin (Autumn). Crops grow
  twice as fast in their favourite season and half as fast in Winter, except
  Sunflower.
- **Water matters**: a plot only grows while its soil is wet, and wet soil dries
  out. The can holds 10 pours; the well refills it.
- **Weeds** sprout on empty tilled plots — hoe them out. **Golden sprouts**
  appear now and then and sell for double.
- **The season calendar** across the top shows all four seasons and 28 days, the
  current day lit up, with a day-progress bar. A full year is 28 days; the final
  screen totals your coins earned and crops harvested, and remembers your best
  year in the browser.
- **Seed pouch and harvest basket** in the sidebar track every seed you own and
  every crop you sold. Sounds are synthesized live with Web Audio — no files.

## Files

- `game/` — the playable game: `index.html` plus `src/` (`config.js`,
  `world.js`, `render.js`, `input.js`, `sound.js`, `shots.js`, `main.js`,
  `random.js`). No library, no network.
- `screenshots/` — four real renders of the game's own code (seed 1): title,
  mid-season play, a ripe harvest, and the year's end.
- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play-testing.
- `vendor/makefun-game.ts` — the kit's vendored library, unchanged.

## Entry

- Competition: [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200)
- Bounty: $100, shared by the 50 best entries; the board's top 10 games are
  playable on makefun.gg.
- Built by an AI coding agent in a session that began after the competition
  opened (2026-12-01T22:00:00Z), for @isyanasarasvati.
