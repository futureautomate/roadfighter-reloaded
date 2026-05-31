# Road Fighter: Reloaded — Game Design Document

> Working title. A modern reimagining of Konami's *Road Fighter* (1984) fused with the
> weaponized-vehicle combat of the *Death Race* films. Top-down 2D, runs in the browser.

**Status:** Phases 0–4 done. Playable end-to-end: driving + mystery 4-weapon combat + erratic-rammer / shooter / mini-boss enemies + stages with countdown / finish line / per-stage difficulty + 3 cycling themes (Outskirts / Desert / City) + chiptune music + victory jingle. Next: Phase 5 polish.
**Engine:** Phaser 3 + Vite (JavaScript, WebGL/Canvas)
**Target platform:** Desktop browser first; mobile touch added later (Phase 6). Single-player.

---

## 1. Elevator Pitch

You're a driver in an outlawed cross-country death race. Survive a gauntlet of scrolling
highways: dodge civilian traffic, outrun aggressive rival racers, and use mounted weapons
and defensive gear to blast or evade your way to the finish line — all while your fuel
ticks down. It's the tight, twitchy lane-weaving of the NES classic, layered with a
*Death Race*-style combat system and meaningful run-to-run progression.

**Core fantasy:** *"Outdrive everyone. Out-gun the ones you can't outdrive."*

---

## 2. Core Gameplay Loop

```
        ┌─────────────────────────────────────────────┐
        │  Drive up the scrolling road (steer L/R)     │
        │            ↓                                  │
        │  Dodge traffic & hazards  ─┐                  │
        │            ↓               │ collide → damage │
        │  Grab pickups (fuel,       │ fuel = 0 → out   │
        │  weapons, repair, shield)  │                  │
        │            ↓               │                  │
        │  Fight/evade enemy racers ─┘                  │
        │            ↓                                  │
        │  Reach checkpoint → speed & difficulty rise   │
        │            ↓                                  │
        │  Beat stage boss → next stage / upgrade       │
        └─────────────────────────────────────────────┘
```

Moment-to-moment the player is always doing three things at once: **steering** (avoid),
**managing resources** (fuel + weapon energy), and **choosing engagements** (fight vs flee).

---

## 3. References & Tone

| Source | What we take from it |
|---|---|
| **Road Fighter (1984)** | Vertical scrolling road, lane-weaving, fuel-as-timer, traffic cars, slick/oil patches, "touch the colored car to refuel" idea, speed sense, simple readable shapes. |
| **Death Race (2008 film)** | Weaponized cars, road-mounted **activation panels** that arm offense/defense, oil slicks, smoke screens, machine guns, napalm, the armored boss truck ("Dreadnought"), brutal arena tone. |

Tone: gritty but arcadey and fast. Not gory — explosions and sparks, not blood. Think
"Saturday-morning post-apocalypse."

---

## 4. Art Direction — "Better Than the Original"

The 1984 original was ~8-bit NES: flat colors, blocky cars, a thin road. We level it up
while keeping it **readable at speed** (the #1 rule for a fast top-down racer).

**Recommended look: clean modern "HD pixel / vector top-down."**

- **Perspective:** Strict top-down (bird's eye), slight faux-3D shading on cars so they
  read as having height. Same camera the source assets are drawn for.
- **Resolution target:** 800×600 logical canvas (current) — scales to fit the window. Can be widened later if we want more peripheral road / HUD space.
- **Palette:** Saturated but grounded — asphalt greys, hazard yellows/oranges, neon accent
  colors per car so enemies are instantly identifiable (Road Fighter's color-coding, modernized).
- **Upgrades over original:**
  - Soft shadows under every car + subtle ground tint → depth.
  - Animated road: lane lines, cracks, skid marks, debris scrolling by → speed feel.
  - Particle effects: exhaust smoke, tire sparks on contact, explosions, oil sheen, muzzle flash.
  - Screen shake + speed-line vignette at high velocity / on impact.
  - Day/night and weather variants per stage (desert → city → storm → tunnel).
- **UI:** Clean flat HUD with chunky readable fonts; speedometer, fuel gauge, health/armor
  bar, weapon + ammo indicator, distance-to-checkpoint.

> **Decision point for you:** we can go **pixel-art** (16-bit SNES vibe, charming, the itch.io
> tilesets fit this) or **smooth vector/HD** (the Kenney + Unlucky Studio car packs are this).
> I recommend **HD/vector** because the free car packs we found are already in that style and
> look a clear step above the NES original with zero art work from us. We'll confirm before building.

---

## 5. Game World & Structure

The game is divided into **Stages** (themed zones), each split into **segments** ending at a
**checkpoint**, and capped by a **boss encounter**.

| Stage | Theme | New mechanic introduced | Hazard |
|---|---|---|---|
| 1 — Outskirts | Daytime highway | Basics: steer, dodge, fuel | Light traffic |
| 2 — Desert Run | Open desert | Oil slicks, first weapon pickups | Sand patches (slide) |
| 3 — City Gridlock | Urban, dusk | Aggressive rammer enemies | Dense traffic, narrow lanes |
| 4 — Storm Highway | Rain/night | Reduced grip + visibility | Puddles (hydroplane), fog |
| 5 — The Gauntlet | Industrial | Shooter enemies, mines | Narrowing road, barriers |
| 6 — Final Run | Bridge/coast | All mechanics combined | Everything |

Each stage ends with a **boss**: an armored vehicle (mini-boss rammer trucks; final boss =
the **Dreadnought**, a heavily armed tank-truck that must be worn down while it attacks).

**Endless Mode** (post-launch): one infinite procedurally-escalating road for high scores.

> **Implemented so far (end of Phase 4):** stages run **infinitely** with **3 themes
> cycling** — Stage 1 = Outskirts, 2 = Desert Run, 3 = City Gridlock, 4 = Outskirts again,
> and so on. Every **3rd** stage (City) ends with a **mini-boss** that scales +25% per
> appearance. Storm Highway / Gauntlet / Final Run from the 6-stage plan above remain as
> design intent for when we add distinct themed art and the Dreadnought final boss.

---

## 6. The Player Car & Controls

**Controls (keyboard + touch):**

| Action | Keyboard | Touch (planned) |
|---|---|---|
| Steer left/right | ← / → or A / D | Tilt / on-screen pad |
| Pause / resume | ESC | Pause button |
| Quit to menu *(while paused)* | Q | Tap "Quit" |
| Start / retry | SPACE or click | Tap |
| Fire weapon *(planned, Phase 2)* | SPACE / J | Fire button |
| Deploy defense *(planned)* | SHIFT / K | Defense button |
| Switch weapon *(planned)* | TAB | Tap weapon icon |

- **Forward speed is FIXED** — there is no throttle or brake. Staying true to the original
  Road Fighter, the player only controls lateral steering (with smooth lateral momentum).
  This is a locked decision — see §17.
- The road's **base scroll speed increases per stage automatically** — raising score potential
  and shortening reaction windows over time, without giving the player a real-time speed dial.
- Car has **Health/Armor** *(combat layer, planned Phase 2)* and **Fuel** (the original's
  timer). Either hitting zero ends the run.

---

## 7. Combat System — the *Death Race* Layer

This is the headline addition over the original. The player car has **two weapon slots**:
one **offense**, one **defense**, swappable via pickups. Weapons consume **Energy** (a
regenerating bar) or limited **ammo** depending on type, so the player can't just spam.

### 7a. Offensive Weapons (attack types)

| Weapon | Behavior | Energy/Ammo | Counter / use |
|---|---|---|---|
| **Machine Gun** | Forward stream of bullets | Ammo, fast fire | Default offense; chip down cars ahead |
| **Missiles** | Lock-on, homes to nearest enemy | Low ammo, high damage | Burst down tough enemies |
| **Oil Slick** | Drops a slick *behind* you | Energy | Make pursuers spin out |
| **Smoke Screen** | Cloud behind you, blinds/slows chasers | Energy | Shake aggressive rammers |
| **Caltrops / Mines** | Drops spikes/mines behind | Limited | Area denial, blow up tailgaters |
| **Ram Spikes** | Front bumper melee — damage on contact | Passive/charge | Punish enemies you can't shake |
| **Flame Burst** | Short forward cone (napalm nod) | High energy | Crowd in front of you |

### 7b. Defensive Gear (defense types)

| Defense | Behavior | Cost |
|---|---|---|
| **Armor Plating** | Adds temporary extra health layer | Pickup, depletes with hits |
| **Energy Shield** | Brief total invulnerability bubble | Energy, short duration, cooldown |
| **Nitro Boost** | Burst of speed to escape / ram through | Energy / limited charges |
| **EMP Pulse** | Stuns nearby enemies & disables their guns briefly | High energy |
| **Repair Kit** | Restores health over a few seconds | Pickup, consumable |
| **Deflector** | Reduces incoming projectile damage for a window | Energy |

### 7c. Pickups & "Activation Panels" (Death Race homage)

Items appear two ways:
1. **Floating crates** in lanes you drive over — instant grab.
2. **Glowing road panels** (Death Race style): driving over a **🗡 offense panel** arms/refills
   your current offensive weapon; a **🛡 defense panel** arms defense. Encourages line choice.

Other pickups: **⛽ Fuel can**, **🔧 Repair**, **★ Score multiplier**, **⚡ Energy cell**.

---

## 8. Enemy & Hazard Catalog

**Enemy vehicles:**

| Enemy | Behavior | Threat |
|---|---|---|
| **Civilian traffic** | Drives straight, predictable | Collision obstacle (original RF style) |
| **Erratic driver** | Swerves between lanes | Harder to dodge |
| **Rammer** | Actively steers into you | Melee pressure |
| **Shooter** | Keeps distance, fires at you | Ranged, forces evasion/return fire |
| **Bomber** | Drops mines/oil ahead of you | Zone control |
| **Mini-boss truck** | Big, armored, blocks the road | End-of-segment wall |
| **Dreadnought (final boss)** | Multi-phase armored tank-truck, multiple weapons | Stage 6 climax |

**Environmental hazards:** oil slicks, ice/sand/water patches (reduced grip), debris,
barriers/cones, narrowing road, potholes, fog/rain (visibility), oncoming wrong-way cars (late stages).

---

## 9. Difficulty Progression — How It Grows

Difficulty scales on **multiple independent dials** so it ramps smoothly, not as a wall:

1. **Speed** — base scroll speed increases each checkpoint → shorter reaction windows.
2. **Traffic density** — more cars, tighter gaps, more lanes occupied.
3. **Enemy mix** — early = passive traffic; later = rammers → shooters → bombers blended in.
4. **Hazard frequency** — oil/ice/narrowing introduced and stacked over stages.
5. **Fuel pressure** — fuel pickups become rarer / fuel drain rate steps up in later (higher-speed) stages.
6. **Boss complexity** — more attack patterns and phases per stage.
7. **Aggression AI** — enemies coordinate (e.g., a rammer pushes you toward a shooter's line).

A **DifficultyManager** holds a single scalar "intensity" value driven by distance/time, and
each spawn/speed/hazard system reads from it via a tunable curve. This makes the whole curve
adjustable from one config file (`src/config/stages.js`).

**Pacing rule:** every hard segment is followed by a brief breather (fewer enemies, a fuel
crate) so tension has rhythm. Bosses are spikes; checkpoints are exhales.

---

## 10. Fuel & Scoring

- **Fuel** = the original's soul. A constantly draining bar; refill via ⛽ pickups (and,
  as a nod to RF, optionally by "tagging" certain marked cars). The drain rate may step up
  in later, higher-speed stages — since the player can't directly modulate speed, this is a
  level-design knob (per stage), not a real-time mechanic.
- **Score** sources: distance traveled, near-misses (dodge close = bonus), enemies destroyed,
  pickups, checkpoint bonuses, and a **combo multiplier** for chained near-misses/kills without
  taking a hit. High score table stored locally.

---

## 11. Meta-Progression (between runs)

To give the game legs beyond a single run (optional but high value):

- **Garage / Upgrades:** spend earned currency on car stats — max health, fuel tank,
  energy regen, weapon damage, traction.
- **Unlockable cars:** different base stats (glass-cannon racer, tanky bruiser, balanced).
- **Weapon unlocks:** new offense/defense options enter the pickup pool as you progress.

> Scope note: this is **Phase 4+**. The first playable doesn't need it.

---

## 12. Game Modes

- **Campaign** — the 6 stages + bosses (primary).
- **Endless** — infinite escalating road, score chase (post-launch).
- **Boss Rush** — back-to-back bosses (stretch).

---

## 13. HUD / UI

On-screen during play: speedometer, fuel gauge, health/armor bar, energy bar, current
offense + defense icons with ammo, score + multiplier, distance-to-checkpoint, minimap of
upcoming hazards (stretch). Menus: Main Menu, Garage, Stage Select, Pause, Game Over (with
score breakdown + retry).

---

## 14. Audio

Engine loop (pitch rises with speed), tire screech, impacts/crashes, weapon fire, explosions,
pickup chimes, UI clicks, low-fuel warning beep, boss alarm. Driving synthwave/rock music
loop per stage. All sourced CC0 (see `ASSETS.md`).

---

## 15. Technical Architecture

**Stack:** Phaser 3 + Vite (dev server + bundler). Pure JS, no framework needed.

**Scene flow:**
```
Boot → Preload (load assets, progress bar) → MainMenu → Game (+ HUD overlay) → GameOver
                                                  ↑__________________________________|
```

**Folder structure** (current state; *italic* items are planned for later phases):
```
roadfighter/
├── docs/                       # GDD + asset sourcing
├── public/
│   └── assets/cars/            # game-ready car PNGs loaded at runtime (served by Vite)
├── src/
│   ├── main.js                 # Phaser config + scene registration
│   ├── scenes/                 # Boot, Preload, MainMenu, Game, HUD, GameOver
│   ├── entities/               # PlayerCar, EnemyCar  (*Projectile, Pickup* planned)
│   ├── systems/                # *WeaponSystem, SpawnSystem, DifficultyManager, FuelSystem*
│   ├── config/                 # gameConfig.js  (*weapons.js, enemies.js, stages.js* planned)
│   └── utils/                  # *math, pooling, helpers*
├── assets/                     # raw asset library, not served directly
│   └── sprites/cars/_source/   # downloaded CC0 pack (Unlucky Studio top-down vehicles)
├── index.html                  # Vite entry
├── vite.config.js
├── package.json
└── win-ca-bundle.pem           # local TLS workaround for npm install (gitignored)
```

**Key design principle: data-driven.** Weapons, enemies, and stage curves live in `config/`
as plain data objects, so we tune balance and difficulty without touching game logic.

---

## 16. Development Roadmap (proposed)

| Phase | Deliverable | Status |
|---|---|---|
| **0. Setup** | Vite + Phaser project, scene flow, one car on a scrolling road | ✅ Done |
| **1. Core driving** | Steering (with lateral momentum), traffic spawning, collisions, fuel + pickups, score, game-over, pause/quit, real CC0 car art, textured road & scrolling grass shoulders | ✅ Done |
| **2. Combat** | Health/armor bar, damage-based crash with invuln window, rammer enemy (random-swerve erratic driver), mystery weapon-crate pickups (GUN/RPG/LASER/SPREAD — random, name hidden), shield-crate pickup (timed aura, absorbs damage AND vaporises the colliding car), explosions, 4 basic SFX from CC0 OpenGameArt pack | ✅ Done |
| **3. Content** | Shooter enemy (purple, fires red bullets), repair-kit pickup (+40 HP), tiered scoring (shooter 120 / rammer 200 vs civilian 60), scrolling tree/bush scenery on shoulders | ✅ Done |
| **4. Progression** | Stage system with finite distance + checkered finish line; nostalgic START/GOAL banners + 3-blink countdown intro; side progress bar; per-stage difficulty scaling (scroll + enemy speed); 3 cycling stage themes (Outskirts / Desert / City) each with own grass, scenery, road tint, and music; chiptune race-loop music (3 tracks) + CC0 NES victory jingle on stage clear; mini-boss truck every 3rd stage with +25% scaling per boss appearance, top-of-HUD boss health bar | ✅ Done |
| **5. Meta + polish** | Garage / upgrades, in-game credits screen (CC-BY attribution lives in README for now), more particle juice (exhaust, near-miss whoosh, tire skids), HUD/menu polish, additional CC0 SFX, optional **true curved/bending road** (deferred from Phase 4 — see note below) | ⬜ **Next** |
| **6. Modes + mobile** | Endless mode, high scores, mobile touch controls | ⬜ |

We build and play-test at the end of every phase — fun is found by playing, not planning.

> **Note on the curved road**: a sine-wave horizontal sway was attempted in Phase 4 and
> reverted on review — it slid the road sideways rather than bending it. A real curving
> road needs either pre-baked angled road segments stitched together, or a deformable
> WebGL mesh, both of which are significant engineering efforts. Deferred to Phase 5 as
> an opt-in polish item, not a blocker.

---

## 17. Locked Decisions

1. ✅ **Art style: HD / vector top-down** *(2026-05-24)* — matches the free Kenney + Unlucky
   Studio car packs; a clear step above the NES original with no custom art needed up front.
2. ✅ **First cut: tight 1-stage vertical slice** *(2026-05-24)* — build Stage 1 (Outskirts)
   fully polished before investing in the other stages. Fun is judged early.
3. ✅ **Platform: desktop-first** *(2026-05-24)* — keyboard input and fast iteration first;
   mobile touch controls layered in during a later phase (Phase 6).
4. ✅ **No throttle / brake — fixed forward speed** *(2026-05-25)* — stay true to the
   original Road Fighter. The player only controls lateral steering (with smooth lateral
   momentum so left/right feels weighted, not snappy). The base scroll speed steps up per
   stage automatically; there is no real-time speed control. This supersedes the earlier
   "Accelerate / brake" row that used to live in §6.
5. ✅ **Mystery weapon pickups — never reveal what you got** *(2026-05-31)* — every weapon
   crate looks identical, the pickup popup is just `+WEAPON`, and the HUD shows `WEAPON:
   ARMED` (not the name). The player only discovers what they're holding when they pull
   the trigger (the fire rate, projectile, and explosion size tell them). This is the
   single biggest source of "moment-to-moment surprise" in a run.
6. ✅ **Rammer = erratic driver, NOT a player-tracker** *(2026-05-31)* — rammers pick a
   RANDOM lane (not the player's) at most `RAMMER.maxLaneChanges` (default 2) times during
   their on-screen life, with `laneMaxSpeed` set deliberately *below* the player's
   `steerMaxSpeed` so a committed swerve always outpaces them. Threat comes from
   *unpredictable swerves*, not from being hunted. Replaced an earlier player-tracking AI
   that felt unfair.
7. ✅ **Mini-boss every Nth stage with per-encounter scaling** *(2026-05-31)* — bosses
   gate the finish line on stage `N × bossEveryN` (default every 3rd stage). Each new
   boss is `+25%` to health / slide speed / fire rate vs the previous one, so Boss LV 4
   is meaningfully tougher than Boss LV 1. Ram damage and bullet damage stay constant
   (already lethal — don't need to escalate).
8. ✅ **Stage themes rotate, music ships with the pack** *(2026-05-31)* — 3 themes
   (Outskirts / Desert / City) cycle by `(stageNumber - 1) % 3`. Each theme owns its grass
   tile, scenery overlay, road tint, and music track. Music tracks come from the same
   pack (Retro Indie Josh's "8-Bit Music Pack 1", CC-BY-SA 4.0); a CC0 NES victory jingle
   plays on every stage clear regardless of theme.
9. ⬜ **Game title** — still open. "Road Fighter: Reloaded" is a working title; we may pick
   an original name later to avoid trademark concerns. Not blocking.

---

*Currently at: end of **Phase 4** — the game is a full Road-Fighter-vs-Death-Race hybrid
with stages, themes, mini-bosses, music, and 4 random weapons. End-to-end playable.
Next: **Phase 5 — meta + polish** (garage / upgrades, in-game credits, more juice, optional
true curved road). After that: **Phase 6** for endless mode + mobile.*
