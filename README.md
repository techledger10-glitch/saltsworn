# Saltsworn

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/techledger10-glitch/saltsworn/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

An age-of-sail trading and fighting game for a desktop browser. You have a sloop, a hold and a chart
of twenty islands. The wind decides how fast you go, the ports decide what your cargo is worth, and
the red sails decide whether you get there.

`game/index.html` opens in Chrome and plays offline from its own files: no build step, no network,
no library.

## Playing

- **W / S** raise and lower the sails, **A / D** put the helm over.
- **Q / E** fire the port or starboard broadside; the dotted arc shows the reach and the spread.
- **SPACE** ties up at a harbour within reach, and puts back to sea.
- In harbour: **1-5** buy ten of a good, **SHIFT + 1-5** sell ten, **H** hire a hand, **R** repair.

Sailing close to the wind is slow; a broad reach or a run is fast. A hull that runs aground loses her
way. Privateers close to broadside range, keep their beam on you and fire; a prize pays 90 gold.

## Layout

    game/index.html        the page: one canvas and the module that boots it
    game/src/config.js     every tuning number, colour and hull class
    game/src/main.js       the clock, the helm, the harbour ledger, the frame
    game/src/ship.js       sailing physics, crew, cargo, damage
    game/src/wind.js       the wind's drift, gusts and points of sail
    game/src/world.js      the archipelago, its ports and its shallows
    game/src/trade.js      prices, buying, selling, hiring, repairs
    game/src/combat.js     broadsides, round shot, splashes, smoke
    game/src/enemies.js    what a privateer does with no captain aboard
    game/src/render.js     the sea, the chart, the coasts, the hulls, the guns
    game/src/hud.js        hull, hold, wind rose, chart and the harbour ledger
    game/src/input.js      the keys, in one place
    game/src/shots.js      the posed scenes behind the screenshots
    main.ts                hands the entry in: copies game/ and screenshots/, writes dossier.json

## Screenshots

`screenshots/` holds four renders of the game's own code, taken with `?shot=<name>&seed=7`:

1. the cover: under sail on a charted sea, a sail on the horizon, the guns' arc on the water
2. a broadside, with smoke and the fall of shot
3. a harbour ledger, trading spice
4. the night watch, a lantern in the dark

## Running it locally

    node serve.ts            # serves game/ on http://localhost:8080
    MAKEFUN_OUTPUT_DIR=out node main.ts   # builds out/game, out/screenshots, out/dossier.json

MIT licensed.
