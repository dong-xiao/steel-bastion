# Steel Bastion

A complete, dependency-free browser game that recreates the feel of the classic 8-bit top-down tank arcade: defend the eagle, break through brick and steel, collect power-ups and survive four escalating sectors of 20 hostiles each.

**▶ Play online:** https://dong-xiao.github.io/steel-bastion/

[![Steel Bastion](screenshots/title.png)](https://dong-xiao.github.io/steel-bastion/)

Everything is original procedural vector art and synthesized WebAudio — no Nintendo assets, sprites, or trademarks are used, and the game needs no network connection.

![Steel Bastion title screen](screenshots/title.png)

## Run it

Open `index.html` directly in any modern browser, or serve the folder:

```bash
cd tank-battle
python3 -m http.server 8765
# open http://localhost:8765
```

No build step, no dependencies, no install.

## Controls

| Player | Move | Fire |
|---|---|---|
| **1P** | Arrow keys | `Space` |
| **2P (co-op)** | `W A S D` | `F` |

- `Enter` — start 1-player from the selected sector / retry from the same starting sector
- `1` / `2` — start 1-player / 2-player co-op from the selected sector
- `←` / `→` (or `A` / `D`) on the title screen — choose the starting sector (01–04); you can also click/tap a sector card
- `P` or `Esc` — pause / resume
- `H` or the **Strategy** button — open/close the defensive strategy guide at any time (the action freezes while you read)
- `M` — sound on/off
- `T` or the **Title** button — quit to the title screen at any time (including pause / game over)
- On touch devices, use the on-screen D-pad and **FIRE** button (controls Player 1); tap sector cards, Start buttons and **Strategy** directly.
- Clicking the canvas on the title screen starts 1P from the selected sector (or selects a card when clicking one); on Game Over / Victory it retries from the same starting sector.

## What's in the box

- **4 handcrafted sectors**, 20 enemies each, with a **gradual difficulty ramp**: ★ Outer Brickworks (Easy) → Flooded Crossing (Normal) → Iron Foundry (Hard) → Frostline Ridge (Brutal) — **pick any starting sector on the title screen**. The selected map previews behind the menu, the run starts there, and continues through Sector 04; Game Over/Victory retry restarts from the same start (press `T` to return and pick another). Scene cards show each sector's number, difficulty, name and theme.
- **Enemy roster** — unlocked sector by sector:
  - Raider — basic tank (100 pts), from Sector 01
  - Dart — fast tank (200 pts), from Sector 01
  - Striker — rapid fire (300 pts), from Sector 02
  - Juggernaut — armour (400 pts), from Sector 02; starts at 2 HP and reaches 4 HP by Sector 04
- **Gradual pressure** — lower sectors are slower and easier; each sector increases enemy speed, shell speed, fire rate, chase aggression, armour health, active-enemy cap and composition. Within a sector, early spawns are basic/fast; power and armour classes enter later.
- **Lane assist** — pushing into a tight gap auto-slides the tank up to half a cell into line (nearest lane centre), so you no longer need pixel-perfect half-step adjustments. Corner assist applies only to player tanks.
- **Combo scoring** — chain kills within 3.2 seconds to earn ×2, ×3, ×4 and ×5 points, with DOUBLE KILL / TRIPLE KILL / QUAD KILL / RAMPAGE! callouts, HUD combo meter and a rising chirp. Dying or letting the timer run out resets the chain. Enemy base scores stay 100 / 200 / 300 / 400 before the multiplier.
- **Flashing bonus tanks** drop a rotating power-up — lower sectors give more gifts: **Sector 01: 7 · Sector 02: 5 · Sector 03: 4 · Sector 04: 3** (19 gifts across a full run from Sector 01). The rotation is Star → Shield → Grenade → Repair → Freeze → Fortify → Extra Tank.
- **Strategy guide**: a **STRATEGY** button (and `H`) opens an 8-card defense briefing — lane control, sidestepping, protecting the brick ring, target priority, terrain usage, gifts, holding position and co-op lane splits. The action freezes while the guide is open; close with the button, `H`, `Esc`, or clicking the backdrop.
- **Seven power-ups**
  - ★ **Star** — upgrade your cannon: faster shell, twin shots (LV2), steel-piercing max power (LV3)
  - **Shield** — 12 seconds of invincibility
  - **Grenade** — destroys every hostile on the field
  - **Freeze** — stops enemies cold for 8 seconds
  - **Fortify** — turns the eagle's brick wall to steel for 12 seconds
  - **Repair** — rebuilds every destroyed brick in the eagle's ring
  - **Extra Tank** — +1 life
- **Terrain matters**
  - **Brick** breaks in small chunks under fire.
  - **Steel** is indestructible — except by a max-level cannon.
  - **Water** blocks tanks but lets shells fly over.
  - **Forest** hides tanks and shells beneath the canopy.
  - **Ice** makes tanks slide a little.
- **Eagle base**: if a shell (yours or theirs) hits the eagle, the run ends — watch your line of fire around the bottom centre.
- **2-player local co-op** with separate scores, lives and cannon levels; co-op fields 3–6 active enemies depending on sector.
- **Forgiving default:** 4 starting tanks, 3.2s spawn shield, 12s Shield pickup, slower enemies/shells and generous spawn pacing.
- **Presentation**: animated water, pixel-style vector tanks, brick debris, explosions, screen shake, scanline bezel, title and stage-clear cards, persistent high score and sound preference.
- **Audio**: small WebAudio synth SFX for firing, impacts, explosions, power-ups and jingles; no music/asset files.
- **Touch & responsive layout**: mobile D-pad and FIRE button, adaptive cards, and a compact layout for small screens.
- **QA-friendly**: `window.__steelBastion` exposes `snapshot()`, `start(mode)`, `skipIntro()`, `winStage()`, `damageBase()`, plus deterministic checks for power-ups, walls and damage.

## Rules of the field

- Destroy all 20 hostile tanks to clear a sector. Clearing a sector grants every surviving player a +500 bonus.
- Clearing all four sectors wins the run; lose all tanks or let the eagle fall and it's GAME OVER — `Enter` or tap to run it back.
- The HUD tracks sector progress, score, remaining lives, cannon level, shield timers, hostiles left and active field effects.
- High score and mute preference persist in `localStorage`.

## Difficulty curve

Sector 01 is a deliberately gentle warm-up; the pressure builds across Sectors 02–04:

| Sector | Difficulty | Enemies (basic/fast/power/armor) | Enemy speed | Enemy shell speed | Fire-delay multiplier | Armor HP | Chase chance | Spawn interval | Active cap (1P / 2P) |
|---|---|---|---|---|---|---|---|---|---|
| 01 Outer Brickworks | Easy | 15 / 5 / 0 / 0 | ×0.72 | ×0.78 | ×2.10 (slowest fire) | — | 6% | 3.00s | 2 / 3 |
| 02 Flooded Crossing | Normal | 11 / 5 / 2 / 2 | ×0.82 | ×0.86 | ×1.80 | 2 | 11% | 2.60s | 3 / 4 |
| 03 Iron Foundry | Hard | 7 / 5 / 4 / 4 | ×0.90 | ×0.92 | ×1.55 | 3 | 16% | 2.25s | 3 / 5 |
| 04 Frostline Ridge | Brutal | 4 / 6 / 5 / 5 | ×0.98 | ×0.98 | ×1.30 (fastest fire) | 4 | 22% | 2.00s | 4 / 6 |

- Fire-delay multiplier scales each tank class's delay: higher = slower enemy shooting (Sector 01 basic shots come every ~3.0–4.9s; Sector 04 every ~1.9–3.1s).
- Enemy spawn order ramps too: each sector starts with basic tanks; power tanks unlock around 40% of the queue and armor tanks around 48%, with late spawns weighting toward the tougher classes (bonus flashing tanks still drop power-ups throughout).
- Gift drops by sector: 7 flashing tanks in Sector 01, 5 in Sector 02, 4 in Sector 03, 3 in Sector 04. Each drop advances the rotation Star → Shield → Grenade → Repair → Freeze → Fortify → Extra Tank, so Sector 01 hands out the full set.
- Base scores: basic 100, fast 200, power 300, armor 400 (armor pips above the tank show remaining HP: 2, 3 or 4). The kill-chain multiplier (×1–×5 within 3.2s) applies on top.

## Scene selection

On the title screen, four sector cards sit between the high-score badge and the Start buttons:

![Scene selector](screenshots/scene-select.png)

- **Click/tap** a card, or press **`←` / `→`** (or `A` / `D`), to pick Sector 01–04.
- The selected card is highlighted; the battlefield preview behind the menu and the HUD update immediately to that sector.
- Press **`1`**, **`2`**, `Enter`/`Space`, or click **1 PLAYER / 2 PLAYERS** to start from that sector. The run advances normally through the remaining sectors to Sector 04.
- `T` or the **TITLE** button saves your high score and returns to the picker with your previously chosen sector still selected.

## Strategy guide

Press **`H`** or click **STRATEGY** in the action bar. The guide is a native modal (`<dialog>`) that freezes the simulation while open and works on desktop and mobile.

![Strategy guide](screenshots/strategy.png)

The eight cards cover:

1. **Guard the center lane** — intercept above the brick ring; watch the base side lanes.
2. **Shoot, then sidestep** — never share a lane with an incoming shell; use corners to reload.
3. **Protect the brick ring** — grab Fortify before pushes; your own shells can kill the eagle too.
4. **Pick targets by threat** — Dart → Striker → Juggernaut (pips show HP) → Raider; chain kills within 3.2s for up to ×5 points.
5. **Use the terrain** — water stops tanks, forest hides, ice slides, max cannon breaks steel.
6. **Grab every gift** — 7/5/4/3 drops by sector, the seven-power-up rotation, and Repair rebuilding the eagle wall.
7. **Hold, don't chase** — slow tanks reward holding position; spawn shield lasts 3.2s; lane assist slides you into tight gaps automatically.
8. **Co-op lane split** — P1 left/center, P2 right/base wall.

## Screenshots

| | |
|---|---|
| ![Title](screenshots/title.png) | ![Gameplay](screenshots/gameplay.png) |
| Title screen and menu | Defending Sector 1 in 1-player mode |
| ![Two player](screenshots/two-player.png) | ![Sector 4](screenshots/sector-4.png) |
| 2-player co-op | Sector 4 — Frostline Ridge |
| ![Combo and Repair](screenshots/combo.png) | ![Strategy guide](screenshots/strategy.png) |
| Kill-chain callouts, HUD combo meter and the Repair gift | Strategy guide (7 power-ups) |

## Files

| File | Purpose |
|---|---|
| `index.html` | Page shell, HUD/button DOM, touch controls, field manual |
| `styles.css` | Arcade-cabinet styling, responsive/touch layout |
| `game.js` | Canvas renderer, fixed 60 Hz simulation loop, terrain, AI, combat, power-ups, audio |
| `favicon.svg` | Eagle-and-tank favicon |

## Pace

Tank and shell speeds are tuned for a slow, deliberate arcade rhythm (roughly half the initial speed), with extra-forgiving defaults for a modern high-refresh machine:

- **Simulation is fixed at 60 Hz** (`STEP = 1/60` accumulator in the frame loop). Rendering can run at 60/120/144/240 Hz, but the game advances at the same real-time pace on every computer — a faster machine or high-refresh display does not speed up tanks, shells, fire timers or spawns.
- **Player tank:** 60 px/s (was 114 px/s in the first build)
- **Player shells by star level:** 190 → 250 → 285 → 325 px/s (was 330 → 430 → 482 → 548 px/s)
- **Enemy base speeds:** Raider 42 · Dart 70 · Striker 50 · Juggernaut 40 px/s (before the sector `enemySpeed` multipliers)
- **Enemy base shell speeds:** 112 · 138 · 184 · 132 px/s (before the sector `enemyBulletSpeed` multipliers)
- **Forgiving defaults:** 4 starting tanks, 3.2s spawn invulnerability, 12s Shield pickup, 2–4 active enemies solo (3–6 co-op), slower spawn intervals and longer enemy fire delays.
- Sector 01: basic tanks ~30 px/s, shells ~87 px/s, firing every ~3.0–4.9s. Sector 04: fast tanks ~69 px/s, Striker shells ~180 px/s, basic tanks firing every ~1.9–3.1s.
- Player fire cooldowns remain 0.38s → 0.20s by star level, and bullet-cancel/power-up rules are unchanged.

To slow it further or speed it back up, adjust `speed` in `makePlayer()`, the `bulletSpeed` array in `playerStats()`, the `speed` / `bulletSpeed` fields in `ENEMY_TYPES`, the sector `tuning` values, or `STARTING_LIVES` / `SPAWN_SHIELD_SECONDS` / `HELMET_SECONDS` at the top of `game.js`.

## Tweaking difficulty

Most tuning lives in clearly named data/config blocks at the top of `game.js`:

- `LEVELS[i].tuning` — per-sector multipliers: `enemySpeed`, `enemyBulletSpeed`, `enemyFireDelay`, `armorHp`, `chaseChance`.
- `LEVELS[i].enemies` / `spawnInterval` / `maxActive1p` / `maxActive2p` — composition, active-enemy cap and spawn pacing per sector.
- `DEFAULT_TUNING` — fallback values when a sector omits a tuning field.
- `ENEMY_TYPES` — base speed, health, points, fire delay and shell speed per enemy class (then scaled by the sector tuning).
- Pace: `makePlayer()` speed, `playerStats()` bullet speeds, `ENEMY_TYPES` speeds/shell speeds (see above).
- `makeEnemyQueue()` — progressive within-sector spawn order and unlock thresholds (power at 40%, armor at 48%).
- `LEVELS[i].bonusIndexes` — which spawn positions are flashing gift tanks (Sector 01 has seven; Sector 04 has three).
- Lane assist: `laneAssist()` + `CORNER_ASSIST_STEP` in `game.js`; combo: `COMBO_WINDOW`, `COMBO_MAX` and `killEnemy()`.
- `playerStats()` — cannon speeds, shot limits and reload at each star level.
- `fortifyBase()`, `takePowerup()` — power-up durations.
