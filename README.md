# Monsoon Grand Prix — 3 circuits, 3 rivals, rain, nitro, drift & a garage that remembers

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Tiannuryadins/makefun-best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Tiannuryadins/makefun-best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

An original top-down arcade racer for the [Make the best racing game](https://make.fun/bounty/best-racing-game-20261202-2000) bounty on make.fun.

## The game

You are the yellow car in the **Monsoon Grand Prix**, racing 3 AI rivals — Sari, Budi, Dewi — across 3 Indonesian circuits in a 3-lap race. Win a circuit to unlock the next; win all three for the Triple Crown.

- **01 · Jakarta Street Circuit** — wide city streets past Monas and the old town. Fast, forgiving, the place to learn the car.
- **02 · Bromo Volcano Run** — narrow ash roads around the volcano. Rain rolls in on lap 2, grip drops, and the brave win.
- **03 · Bali Coastal Loop** — fast cliffside sweepers with sea spray. The quickest circuit — and the least forgiving.

## The systems (all visible in the screenshots)

- **Real racing model** — acceleration, braking/reverse, speed-sensitive steering, drift (Space) that trades speed for angle and builds your drift total, and off-track drag when you leave the asphalt. The HUD shows speed in km/h, lap, race time, lap time, best lap, live position and the gap to the car ahead.
- **Laps that mean something** — 7 checkpoints per lap plus the checkered finish line: cut the course and the lap is not counted. Lap times, best lap and a full results breakdown with every lap.
- **3 AI rivals with rubber-banding** — they follow the racing line at different skill levels, brake for corners, boost on straights, and stay in the fight: fall behind and they ease off, pull away and they push harder.
- **Nitro** — glowing pads on the track refill the tank; Shift spends it for a 320 px/s² kick. Boost 3 times in a race for the Nitro King feat.
- **Damage** — wall hits cost damage (100% = DNF, car destroyed). Damage over 70% caps your top speed. Repairs cost coins in the garage.
- **Weather that fights back** — Bromo's lap-2 rain visibly falls and cuts grip by 18%; Bali runs under a sea breeze.
- **8 garage upgrades** — turbo engine, race tires, nitro tank, roll cage, 2 levels each, bought with race coins. Upgrades apply to every circuit; damage repairs cost coins too.
- **12 feats** — First Lap, First Win, Clean Lap, Nitro King, Drift Master, Photo Finish (win by <1 s), Rain Dancer (win Bromo in the rain), Coastal King, Triple Crown, Speed Demon (320 km/h), Comeback Kid (win from 4th on the final lap), Iron Car (finish under 10% damage).
- **Minimap + positions** — a live minimap shows all four cars on the circuit outline, and the HUD position badge updates every frame.

## Controls

**↑ / W** accelerate · **↓ / S** brake/reverse · **← → / A D** steer · **SPACE** drift · **SHIFT** nitro · **P** pause · **R** restart · **M** mute · **Enter** start/continue · **G** garage. Mouse clicks the buttons (track cards, upgrades, results).

## Play

Static files only — no network, no libraries, no copied art. Serve `game/` (e.g. `node serve.ts`) and open `http://localhost:8080`, or open `game/index.html` directly in a desktop browser.

## Verification (all headless-Chrome, real gameplay)

- Self-test (`?selftest=1`): 17 checks — all 3 tracks closed loops with 7 checkpoints + 3 nitro pads, autopilot finishes 3 laps (lap times 11.8 / 10.4 / 10.1), rivals progress, positions distinct, wall hit damages the car. **PASS.**
- Autopilot play-test: full 3-lap Jakarta race won in ~31 s (laps 11.5 / 9.7 / 9.7), P1, 0% damage, 375 coins earned.
- Bromo + Bali autopilot races complete cleanly; Bromo rain triggers on lap 2.
- Crash-path test: holding a turn into the wall raises damage (8.6% in 2.6 s) — the damage/DNF path works.
