# BUILD TRANSCRIPT — Monsoon Grand Prix (best-racing-game-20261202-2000)

Competition: https://make.fun/bounty/best-racing-game-20261202-2000 — $100, 50 places paid (1st $20), deadline Fri 4 Dec 2026 03:00 WIB.
Built: Thu 3 Dec 2026, ~15:00–16:30 WIB, by a single agent session (Muse Spark subagent).
Repo: NOT yet published (parent/user step). Entry NOT submitted (waits for user's one-time gas; no bundle/check/submit was run).

## What was built

Monsoon Grand Prix — an original top-down arcade racer, static files only (no libraries, no network):
- `game/index.html` + `game/style.css` + `game/main.js` (~1,400 lines, Canvas 2D + DOM HUD)
- 3 circuits (Catmull-Rom splines): Jakarta Street Circuit (wide/dry), Bromo Volcano Run (narrow, rain on lap 2 cuts grip 18%), Bali Coastal Loop (fast coastal)
- 3 AI rivals (Sari/Budi/Dewi) with proportional pure-pursuit steering, corner braking, rubber-banding
- Systems: acceleration/braking/drift (Space)/nitro boost (Shift) from track pads, wall damage (100% = DNF), 7 checkpoints/lap + checkered finish line (cutting the course never counts a lap), lap times, best lap, live positions + gap, minimap, coins, 8 garage upgrades (2 levels each), 12 feats, localStorage persistence
- `main.ts` (Node 22, stdlib only) copies game/ + screenshots/ to /output and builds dossier.json via the vendored make.fun library
- `vendor/makefun-game.ts` copied unchanged from a prior entry's kit (md5 2da03e097f2d64ae65e3d1c3586e652a, identical across best-flight/card/cooking entries); no kit code was executed
- Screenshots: 4 real renders (title / race lap 1 / garage / results), all under 256 KiB
- `serve.ts` (static server), `capture-shots.cjs` (Playwright screenshot + self-test + autopilot + crash-path harness), `diag.cjs` (driving diagnostic), `tracks-check.cjs` (Bromo/Bali race check)

## Bugs found by play-testing (and fixed)

1. **Wall damage per-frame (critical):** wall hits applied damage every frame while in contact — cars DNF'd in ~13 s. Fixed with a 0.4 s damage cooldown + lower coefficient (0.015) + impact threshold 160.
2. **AI pinned to the wall (critical):** binary steering with a 0.06 rad dead zone + 350 px lookahead made pure pursuit's steady-state offset (~79 px) exceed the half-width — every car rode the wall at centerDist 50. Fixed with proportional steering (gain 4.0) + short lookahead (8 + speed/55 samples ≈ 90–165 px). Verified by diagnostic: centerDist now 0–44, damage 0, wallHits 0.
3. **Wall-slide snap fought steering:** a 0.35/frame heading snap toward the track direction locked cars parallel to the wall. Removed.
4. **AI inherited player upgrades:** `carStats()` applied garage upgrades to rivals. Fixed — upgrades are player-only.
5. **Self-test wall check aimed wrong:** the test computed a perpendicular from a near-zero vector (car-to-nearest-sample). Fixed to use the track segment direction + 90°.
6. Cosmetic: nitro-bar label unreadable where unfilled (dark on dark) → white text + shadow; toast overlapped the race message → moved to bottom 150 px; race camera zoom 0.62 → 0.8 so cars/track read bigger.

## Verification (headless Chrome, /opt/meta-chromium via playwright-core)

- Self-test `?selftest=1` — 17/17 checks PASS (3 tracks closed loops, 7 checkpoints + 3 nitro pads each, autopilot finishes 3 laps, lap times recorded, best lap sane, rivals progress, no NaN, positions distinct, wall hit damages car).
- Autopilot full race (Jakarta, seed 7): WON in ~31 s, laps 11.5 / 9.7 / 9.7, P1, 0% damage, 375 coins (300 position + 75 bonus), 6 feats unlocked.
- Crash-path test: holding a turn into the wall raises damage (8.6% in 2.6 s) — damage/DNF path works.
- Bromo + Bali autopilot races: Bromo WON in 34.8 s (laps 13.1 / 11.0 / 10.6, damage 4.4%, rain seen on lap 2, no errors); Bali WON in 34.3 s (laps 13.3 / 10.2 / 10.3, damage 0%, no errors).
- `main.ts` dry run: `MAKEFUN_OUTPUT_DIR=out node main.ts` → MAIN_OK, dossier.json built (485,910 bytes), game/ 64K, 4 screenshots copied.
- Console/page errors during capture: none (after favicon fix).

## Determinism

Seeded RNG (`?seed=`, mulberry32) for scenery + race staging; self-test uses fixed 1/60 s steps. One non-deterministic input remains: each rival's `wobble` phase uses `Math.random()` (it only gates AI boost timing), so autopilot lap times vary by ±0.5 s run-to-run. The headless self-test is otherwise deterministic for a fixed seed.

## Remaining (NOT done by this build)

1. Publish the public GitHub repo (user/parent step) + set About (Website = bounty page, Topics = ai-agents, bounties, makefun).
2. Parent independent check (C1–C10 per game-playbook; grader second opinion).
3. User gas: `makefun bundle` → `makefun check` → `makefun submit` before Fri 4 Dec 2026 03:00 WIB. (Do NOT bundle/check/submit from this session — per task instruction.)
