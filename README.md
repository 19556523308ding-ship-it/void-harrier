# VOID HARRIER

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/19556523308ding-ship-it/void-harrier/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/19556523308ding-ship-it/void-harrier/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original top-down arcade shooter that plays offline in a desktop browser from its own files. You are the Harrier, a lone dart-ship in the void: blast the geometric swarm, graze the void for combo, and hold the line as the waves come faster. One rule to learn, a hundred waves to master.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network, no assets — the game is plain HTML, CSS and canvas JavaScript under `game/`, and its sounds are synthesized with WebAudio.

## How to fly

| | |
| --- | --- |
| Move | WASD / arrow keys |
| Aim | Mouse |
| Fire | Hold click, or hold Space |
| Pause / mute | P / M |
| Restart | R (instant, from anywhere) |

## The swarm

| Enemy | Points | Behaviour |
| --- | --- | --- |
| Mote | 50 | Drifts down, wobbles |
| Weaver | 100 | Sine-drifts sideways |
| Splitter | 150 | Bursts into two motes when killed |
| Bulwark | 300 | Slow, armoured, from wave 4 |

## Scoring — risk pays

- Kills build a combo (up to x8) that decays after 3 seconds without a kill.
- **Graze**: skim an enemy without touching it for +25 and combo — fly close on purpose.
- Pickups drop from kills: **R** Overcharge (rapid fire, 8s), **A** Aegis (absorbs one hit), **C** Core (+500).
- An enemy that slips past the bottom line breaks your combo. Three ships; a hit costs one life and the combo.
