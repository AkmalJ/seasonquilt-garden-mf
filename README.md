# SEASONQUILT — One Garden, Four Seasons

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/AkmalJ/seasonquilt-garden-mf/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/AkmalJ/seasonquilt-garden-mf/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A gardening game with a twist you can see in a single frozen frame: the garden
is a quilt permanently split into **four season quadrants at once** — SPRING
(pink petals), SUMMER (golden sun-sparkles), AUTUMN (falling leaves) and
WINTER (snow) — all growing side by side for a whole 28-day season.

Entry for the make.fun bounty
[Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200).

## How to play

Run `node serve.ts`, then open http://localhost:8080 in a desktop browser.
Click the title screen to start.

- **Beds & growth stages** — 32 beds (8 × 4) across the four quadrants, with
  crops visibly at seed, sprout, growing and ripe stages side by side.
- **Watering can in hand** — pick the WATER tool and the gardener holds the
  big can; click a bed to pour (droplets + splash rings, soil moisture +55).
- **Seed & harvest inventory** — the left SEED POUCH tracks seed counts and
  prices per crop; the right HARVEST BASKET tracks everything you pick.
- **Season calendar** — the 28-day strip under the HUD
  (SPR 1–7 · SUM 8–14 · AUT 15–21 · WIN 22–28) always shows today.

### The loop

1. **PLANT** — click a seed in the pouch, then click an empty bed. Each crop
   (Tomato, Berry, Pumpkin, Frostmelon) thrives in one home quadrant: it
   grows faster there and sells for +50%.
2. **WATER** — keep soil moisture up; dry crops stop growing. The water tank
   refills a little each dawn.
3. **NEXT DAY** — watered crops grow one stage, soil dries, a pest may move
   in (click it to shoo it for +5 score). A slow auto-timer also advances
   days if you just watch the garden.
4. **HARVEST** — click READY crops for coins and basket stock, then click
   READY orders to deliver them for bonus coins.
5. **Day 28** closes the season with the FESTIVAL results screen: final
   score, coins, harvests, orders delivered and your best crop — then
   PLAY AGAIN starts a fresh quilt.

### Controls

- Mouse: tools, seeds, beds, orders, NEXT DAY button
- Keys `1`–`4`: Plant / Water / Harvest / Clear tools
- `Q`: cycle seed · `N` or `Space`: next day · `P`: pause · `M`: mute sound

## Layout of the source

- `game/index.html` — the page and canvas
- `game/src/config.js` — canvas size, fixed layout zones, seasons, tools
- `game/src/plants.js` — the four crops, growth stages, prices, home seasons
- `game/src/world.js` — game state, day loop, orders, pests, scoring
- `game/src/render.js` — all canvas drawing (HUD, calendar, quilt, panels)
- `game/src/input.js` — mouse zones and keyboard shortcuts
- `game/src/audio.js` — WebAudio synth sound effects (no audio files)
- `game/src/shots.js` — deterministic staged scenes behind `?shot=N`
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server for `game/`

Everything is original: art is drawn in code, sounds are synthesized, and
the game loads no network resources — it plays fully offline from `game/`.
