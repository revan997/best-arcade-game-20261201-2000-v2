# NOVA HARVEST

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/revan997/best-arcade-game-20261201-2000-v2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/revan997/best-arcade-game-20261201-2000-v2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon arcade space shooter. Pilot your ship, blast the void shards, catch the falling stars, chain combos up to x8, and graze near-misses for bonus points. Waves escalate; three lives; instant restart.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No network needed — the game is plain static files under `game/`.

## Controls

- **Move:** mouse or arrow keys / WASD
- **Fire:** automatic
- **Dash:** Shift or right-click (brief speed burst + invulnerability)
- **Pause:** P or Esc
- **Start / restart:** Space or click

## Scoring

- Destroy a shard: 10 / 25 / 60 points by type, multiplied by your combo
- Catch a star: 10 points × combo; each star caught within 2 s raises the combo (max x8)
- Graze: an enemy that passes close without hitting pays +15
- Taking a hit resets the combo to x1

## Layout

- `game/` — the game: `index.html` + ES modules under `game/src/` (one clear job each: `config`, `random`, `input`, `world`, `render`, `shots`, `audio`, `main`)
- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 4 screenshots (cover first): title, gameplay, action, game over
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — local static server for play-testing

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
