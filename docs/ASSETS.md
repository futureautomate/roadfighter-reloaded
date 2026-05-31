# Asset Sourcing — Road Fighter: Reloaded

All packs below are **free and CC0 (public domain)** unless noted — usable in commercial
projects with **no attribution required** (crediting creators is appreciated). Verified May 2026.

> Download into the matching `assets/` subfolder. Keep each pack's original LICENSE/readme
> next to it in a `_source/` note so we can track provenance.

---

## 1. Vehicles (player + enemies) — `assets/sprites/cars/`

| Pack | Contents | License | Link |
|---|---|---|---|
| **Kenney — Racing Pack** | 420 assets: cars, motorcycles, road pieces, barriers, tribunes, trees, pits. PNG + spritesheets + vector sources. Top-down friendly. | CC0 | https://kenney.nl/assets/racing-pack |
| **Unlucky Studio — Free Top Down Car Sprites** | 9 vehicles: Audi, police (animated), Viper, taxi, ambulance (animated), mini-truck, mini-van, simple car, truck. High-res PNG spritesheets. | CC0 | https://opengameart.org/content/free-top-down-car-sprites-by-unlucky-studio |
| **OpenGameArt — Top Down Cars/Trucks Racing Sprites** | Extra top-down car/truck variety to expand the enemy roster. | Free (check per-file) | https://opengameart.org/content/top-down-view-cars-and-trucks-racing-sprites |

**Plan:** player car + 4–6 enemy variants from these (recolor for Road Fighter's color-coded
enemies). The Dreadnought boss likely needs a custom/edited large truck sprite.

## 2. Road & Environment — `assets/sprites/road/`, `assets/sprites/environment/`

| Pack | Contents | License | Link |
|---|---|---|---|
| **Kenney Racing Pack (road pieces)** | Straights, curves, barriers, pit/track decor — comes with pack above. | CC0 | https://kenney.nl/assets/racing-pack |
| **Pixel Path & Road Top-Down Tileset** | 16×16 seamless road/path tiles (PSD + PNG). Good if we go pixel-art. | Free | https://free-game-assets.itch.io/path-and-road-top-down-tileset-pixel-art |
| **Free Racing 2D Game Kit (Free Game Assets)** | Ready-made 2D racing kit pieces. | Free | https://free-game-assets.itch.io/ |

We need a **seamless vertically-tileable road strip** for the scroll. If the packs don't
include one cleanly, it's trivial to build from a tile (asphalt + lane-line + edge).

## 3. Effects (explosions, muzzle flash, smoke, sparks) — `assets/sprites/effects/`

| Pack | Contents | License | Link |
|---|---|---|---|
| **OpenGameArt — explosion / weapon effect sets** | Frame-by-frame explosion + impact animations, muzzle flashes. | Free (varies) | https://opengameart.org/content/topdown-assets |
| **Kenney particle / smoke packs** | Smoke, sparks, generic particles. | CC0 | https://kenney.nl/assets |

## 4. UI & Fonts — `assets/sprites/ui/`, `assets/fonts/`

| Pack | Contents | License | Link |
|---|---|---|---|
| **Kenney — UI Pack** | Buttons, panels, bars, icons for HUD/menus. | CC0 | https://kenney.nl/assets (UI Pack) |
| **Kenney — Fonts / Kenney Fonts** | Chunky readable game fonts. | CC0 | https://kenney.nl/assets |

## 5. Audio — `assets/audio/sfx/`, `assets/audio/music/`

| Pack | Contents | License | Link |
|---|---|---|---|
| **Kenney — Impact Sounds** | 130 impact/crash sounds. | CC0 | https://kenney.nl/assets/impact-sounds |
| **Kenney — Audio category** | Engine, UI, explosions, retro SFX across many packs. | CC0 | https://kenney.nl/assets/category:Audio |
| **GameSounds.xyz / Kenney mirror** | Browsable Kenney sound mirror. | CC0 | https://gamesounds.xyz/?dir=Kenney%27s+Sound+Pack |

Music: pick a CC0/CC-BY synthwave or driving-rock loop per stage (OpenGameArt music section).

### Music currently integrated

| Track | Stage theme | Source | License | File |
|---|---|---|---|---|
| "Running" | Outskirts (forest) | [8-Bit Music Pack 1](https://opengameart.org/content/8-bit-music-pack-1) by Retro Indie Josh | CC-BY-SA 4.0 | `public/assets/music/race_loop.ogg` |
| "50's Bit" | Desert Run | [8-Bit Music Pack 1](https://opengameart.org/content/8-bit-music-pack-1) by Retro Indie Josh | CC-BY-SA 4.0 | `public/assets/music/desert_loop.ogg` |
| "Lights Out" | City Gridlock | [8-Bit Music Pack 1](https://opengameart.org/content/8-bit-music-pack-1) by Retro Indie Josh | CC-BY-SA 4.0 | `public/assets/music/city_loop.ogg` |
| "Victory" | Stage-clear jingle | [Victory](https://opengameart.org/content/victory) — NES 2A03 fanfare | CC0 (public domain) | `public/assets/music/victory.mp3` |

The pack has 7 chiptune tracks total (50s-bit, deepwater-ruins, down-the-river-we-go,
lights-out, mountain-trials, running, sparkle-stars) — currently only "running" is wired in
as the race loop. The rest are kept in `assets/audio/music/_source/` and become available
for per-stage music variety in Phase 5.2 (stage themes).

> ShareAlike note: CC-BY-SA only triggers when you create a *derivative* of the music
> (remix, edit, sample). Bundling the unmodified OGG alongside our MIT/whatever-licensed
> game code is "aggregation," not derivation — our game code's license is unaffected.

Credit lives in the top-level [README.md](../README.md) Credits section. When we add a
proper in-game credits screen (Phase 5), the attribution moves there too.

---

## Download Checklist (Phase 0)

- [ ] Kenney Racing Pack → `assets/sprites/cars/` + `assets/sprites/road/`
- [ ] Unlucky Studio cars → `assets/sprites/cars/`
- [ ] Explosion/effect frames → `assets/sprites/effects/`
- [ ] Kenney UI Pack + font → `assets/sprites/ui/` + `assets/fonts/`
- [ ] Kenney Impact Sounds + engine/explosion SFX → `assets/audio/sfx/`
- [ ] One driving music loop → `assets/audio/music/`

> The user (or I, if direct download is permitted) grabs these before Phase 0 coding so the
> Preload scene has real art to load instead of placeholders.

---

## Licensing Note

CC0 = no rights reserved, do anything, no credit needed. itch.io "free" packs occasionally
use CC-BY (credit required) or have their own terms — **check the readme of each itch.io
download** and, if CC-BY, add the creator to an in-game credits screen. Kenney and the two
OpenGameArt car packs above are confirmed CC0.
