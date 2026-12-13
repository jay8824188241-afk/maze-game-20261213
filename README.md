# maze-game-20261213

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/jay8824188241-afk/maze-game-20261213/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/jay8824188241-afk/maze-game-20261213/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

## Lantern Labyrinth — The Sunken Garden

A moonlit hedge-maze game. You are the lantern keeper, lost in a sunken garden after dark: the hedges are tall, the stone paths are pale, and somewhere across the garden the Golden Gate glows. Carry your lantern through the maze, ink the explorer's map as you walk, gather the moon gems hidden in the dead ends, and slip out through the gate against the clock.

**How it plays**

- **A maze you can see** — leafy hedge walls, worn stone paths, garden flowers and fireflies, all drawn in canvas with no image assets. Fog dims the unexplored garden while your lantern throws a warm pool of light around you.
- **A way out worth finding** — the Golden Gate's beacon shines through the fog from anywhere in the garden, so you always know roughly where freedom lies; getting there is the puzzle.
- **A map that fills as you go** — the parchment explorer's map inks in every path you tread and the hedges beside it; dark ground is still unknown. The HUD counts your explored percentage live.
- **A run that is timed and counted** — clock, steps, moon gems and explored % are always on screen. Finish for a star rating based on time, gems and hints, then descend to a larger garden.
- **Three garden depths** — Sprout (21×15), Grove (27×19) and Thicket (33×23), growing further each level. Every maze is grown from a seed with braided loops, so wrong turns reward wandering instead of punishing it.
- **Moon gems and hints** — gems hide in the deepest dead ends; three hints per run sparkle the true route for a few seconds at a +10s cost.

**Controls** — WASD or arrow keys to walk (hold to keep walking), click any path and the keeper strolls there along the shortest route, `H` spends a hint. Synthesized garden sounds (steps, gem chimes, a small fanfare) can be toggled; no audio files.

The game is static files under `game/` with no build step and no network requests: serve it with `node serve.ts` and open http://localhost:8080, or open `game/index.html` through any static server. `main.ts` hands the entry in, copying `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writing `dossier.json`.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=d1n6bjq8&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
