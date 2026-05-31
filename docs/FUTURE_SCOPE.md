# Future Scope — Road Fighter: Reloaded

> Captured at end of session 2026-05-31, after Phase 4 + gamepad + high-scores
> shipped. These are the next candidates from Phases 5 (polish) and 6 (modes /
> mobile). Each entry includes motivation, complexity, suggested approach, and
> any prerequisites — pick them off as appetite returns.

---

## C — Particle juice 🎨

**Why:** the game looks and plays well, but it lacks the small visual feedback
that elevates an arcade game from "playable" to "satisfying." Each one is
small individually; together they compound.

**Items**
- **Exhaust trail** behind the player car — small grey puffs every ~80 ms,
  drift down with road scroll, fade out over ~600 ms.
- **Near-miss whoosh** — when an enemy passes the player within ~10 px without
  contact, brief white streak + a soft "shhk" sound. Maybe a small score bonus
  (combo) to make it feel earned.
- **Tire skids** — when the player's `vx` flips sign or is at max lateral
  speed, draw two short dark lines behind the rear wheels.
- **Engine smoke when low health** — once player.health < 30%, occasional
  black puff from the car (visual cue something's wrong).

**Effort:** Medium. Mostly Phaser particle emitters or sprite-pool tweens.
~1.5 sessions.

**Approach:** Use `this.add.particles(0, 0, key, config)` for exhaust + smoke;
recycle a small Graphics pool for skids; near-miss detection in the existing
enemy update loop (already iterates them).

**Prereqs:** None. Drops into Phase 4 as-is.

---

## D — In-game credits screen 📜

**Why:** the music is CC-BY-SA 4.0 (Retro Indie Josh) and the requirement is
to credit. Credit currently lives in `README.md` — fine for the source repo
but invisible to anyone who just plays the deployed game. A credits screen
satisfies the obligation properly and is also just good practice.

**Items**
- New `CreditsScene` reached from `MainMenuScene` via a "CREDITS" prompt
  (keyboard `C` / on-screen button / gamepad Y).
- Lists music, SFX, sprites, code (Phaser, Vite). Each section has track/pack
  name, creator, license, and source URL.
- ESC / B / click → back to main menu.

**Effort:** Small. ~30 min. Mostly a static text layout + nav.

**Approach:** Mirror the existing scene pattern (Boot/Preload/Menu). Pull
attribution data from a small const array so adding new credits later is
one-line.

**Prereqs:** None.

---

## E — Garage / between-run upgrades 🔧

**Why:** the biggest "make players come back" feature. Right now each run is
independent; survival doesn't carry forward. Garage lets the player spend
total score on permanent stat upgrades — max HP, max fuel, base steer speed,
weapon-pickup duration, shield duration, fire rate. Each upgrade is a tier
ladder (e.g., HP 100 → 120 → 140 → 160) at increasing costs.

**Items**
- Persistent currency (separate from score, or a fraction of score banked at
  death) in `localStorage`.
- `GarageScene` with the upgrade tree (icon + current level + cost to next).
- Modify `gameConfig` reads to apply the player's saved upgrades — e.g.
  `PLAYER.maxHealth + upgrades.maxHealth * 20`.
- Entry point on the main menu.
- "Reset garage" option for debugging / fresh starts.

**Effort:** Large. Touches save/load, a new scene, balance tuning, and
gameplay constants. ~2-3 sessions.

**Approach:** Define an `UPGRADES` table in config with tier costs and effect
deltas. A single `Upgrades` module reads from localStorage and exposes
`getMaxHealth()` etc. so game code stays clean.

**Prereqs:** Decide on a currency design before building (banked score vs.
"credits" earned from specific actions).

---

## F — Mobile / touch controls 📱

**Why:** opens the game to phones and tablets, hugely widens the audience.
Phaser handles touch input identically to mouse, but the on-screen layout has
to change (no keyboard, no gamepad).

**Items**
- On-screen virtual stick (left thumb) or two arrow buttons for steering.
- Tap-to-fire zone (right thumb) for weapons.
- Pause button corner-icon.
- Responsive canvas sizing — game scales to fit phone aspect ratios (likely
  taller / narrower than current 800×600).
- Touch-friendly menu (bigger buttons, no hover states).

**Effort:** Large. ~2 sessions. The hard part isn't input — it's making the
UI/layout work in portrait orientation.

**Approach:** Detect touch device via `this.sys.game.device.input.touch`,
swap to a touch-overlay HUD that floats above the existing HUD. Test on
actual phone, not just resized desktop browser.

**Prereqs:** Decide on layout — portrait (Road Fighter authentic) or
landscape (more thumb room).

---

## G — True curved road 🛣️

**Why:** the deferred Phase 4 item. The current straight road plays well, but
a real bending road would massively elevate the "we're driving through a
landscape" feel (matches the user's nostalgic Road Fighter screenshots).

**Items**
- The road graphic actually bends — not just translates sideways.
- Road geometry is curve-aware: lane centres bend with it, traffic follows
  the bend as it scrolls down, player must steer through curves.
- Going off-road has a real consequence: slowdown or chip damage (the
  reason to steer).

**Effort:** Very large. ~3-4 focused sessions.

**Approach (two paths)**
1. **Pre-baked road segments.** Author the road as a chain of N tile "chunks"
   (straight, slight-left, slight-right, sharp-left, sharp-right). Each chunk
   has its own image + lane-curve data. Stage authoring becomes "a sequence
   of chunks." Most authentic to retro racers.
2. **Deformable mesh.** Replace the road `tileSprite` with a Phaser
   `Mesh` (WebGL) whose vertices bend over its length based on a
   curvature function. Lanes computed analytically from the same function.
   More flexible (any curve), more code.

**Reverted attempt:** the "sine-wave road sway" tried in Phase 4 just
translated the road horizontally over time. It felt like the road was
sliding, not bending — reverted. Lesson: a real curve needs real
geometry deformation, not translation.

**Prereqs:** Pick path 1 vs path 2 before starting. Path 1 needs new art
assets (the curved chunks); path 2 needs WebGL mesh comfort.

---

## How to prioritize when you come back

If returning for **a short session** → **C** (juice) or **D** (credits). High
visible impact for ~30-90 min of work.

If returning for **a medium session** → **E** (garage) — adds real
re-playability and persistence.

If aiming for **public release** → **D** (credits) is non-negotiable for the
CC-BY music attribution. Then **F** (mobile) widens the audience massively.

If chasing the **most ambitious polish** → **G** (curved road) — the deferred
Phase 4 item. Plan ~3-4 sessions.
