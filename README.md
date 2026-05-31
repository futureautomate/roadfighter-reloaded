# Road Fighter: Reloaded 🚗💥

> Top-down 2D arcade racer for the browser — Konami's *Road Fighter* (1984) reimagined with
> *Death Race*-style vehicular combat. Built with **Phaser 3** + **Vite**. 100% browser, no
> install, plays with keyboard / mouse / **gamepad**.

[![Made with Phaser](https://img.shields.io/badge/Phaser-3.90-purple)](https://phaser.io/)
[![License](https://img.shields.io/badge/license-MIT-green)]()

---

## ▶️ Play it

### Prerequisites

Just **Node.js** and **Git** — that's it. **No Python, no Ruby, no compilers, no native
dependencies.** Phaser + Vite is pure JavaScript and runs anywhere Node does.

| Tool | Required version | Where to get it | Verify with |
|---|---|---|---|
| **Node.js** | ≥ 18 *(tested on 22.12)* | https://nodejs.org/ — grab the **LTS** installer | `node --version` |
| **npm** | ≥ 9 *(ships with Node)* | — | `npm --version` |
| **Git** | any recent version | https://git-scm.com/ | `git --version` |
| **Browser** | Chrome / Edge / Firefox / Safari (last 3 years) | — | — |

**OS support**: Windows 10/11, macOS, Linux — all work identically. Tested primarily on
Windows 11 + Chrome.

> **🛜 First install needs internet** — `npm install` downloads ~13 packages (~50 MB of
> `node_modules`). After that the game runs fully offline in your browser.

### Install + run

```bash
git clone git@github-work:futureautomate/roadfighter-reloaded.git
cd roadfighter-reloaded
npm install          # one-time, ~30 sec on decent internet
npm run dev          # starts dev server with hot-reload
```

Opens at **http://localhost:5173/** automatically.

> **Heads up — Windows TLS workaround**: if `npm install` fails with
> `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, your antivirus / firewall is intercepting HTTPS and
> Node doesn't trust the substituted root certificate. **One-time fix** in
> [docs/SETUP.md](docs/SETUP.md#tls-cert-workaround).

### Build for production

```bash
npm run build        # outputs to dist/  (static files, ~10 MB)
npm run preview      # serve dist/ locally to test the production build
```

The contents of `dist/` are a **static site** — drop it anywhere that serves static files
(GitHub Pages, Cloudflare Pages, Netlify, Vercel, S3, your own VPS behind nginx / Caddy).
**No server runtime required** — pure HTML/JS/assets.

---

## 🕹️ Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Steer | ← / → or A / D | Left stick OR D-pad ← / → |
| Fire weapon (when armed) | **SPACE** | **A** (cross on PS) |
| Pause / resume | **ESC** | **Start** |
| Quit to menu *(while paused)* | **Q** | **B** (circle on PS) |
| Start game / retry | SPACE or click | any button |

---

## 🎮 What's in it

- **4 mystery weapon pickups** — GUN / RPG / LASER (pierces 3 cars) / SPREAD (3-bullet fan).
  Crates all look identical; you only find out what you got by pulling the trigger.
- **Shield pickup** — timed bubble that absorbs damage AND vaporizes the car you ram (unless
  it's a boss).
- **Repair-kit pickup** — instant +40 HP.
- **3 enemy types** — civilian traffic, erratic-driver rammer (random swerves), purple
  shooter (fires back).
- **Scaling mini-boss truck** every 3rd stage with +25% per encounter (LV 1 → 2 → 3 …).
- **3 cycling stage themes** — Outskirts (forest) → Desert Run (cacti + rocks) → City
  Gridlock (buildings + lamp posts). Each with own scenery, road tint, music.
- **Authentic Road Fighter intro** — STAGE / READY? → 3 player-car blinks → GO! → race →
  checkered finish line → GOAL banner → road decelerates.
- **Side progress bar** — your car icon climbs toward the goal flag.
- **Local Top-5 high scores** persisted to localStorage with date + stage + distance.
- **Per-stage chiptune music** + CC0 NES victory jingle on stage clear.

---

## 📖 Documentation

- **[docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)** — full game design document (phases, locked
  decisions, roadmap).
- **[docs/ASSETS.md](docs/ASSETS.md)** — every asset source with license and link.
- **[docs/FUTURE_SCOPE.md](docs/FUTURE_SCOPE.md)** — Phase 5 / 6 candidates (juice, garage,
  mobile touch, true curving road) with effort estimates.

---

## 📁 Project layout

```
src/
├── main.js              # Phaser game config + scene registration
├── scenes/              # Boot, Preload, MainMenu, Game, HUD, GameOver
├── entities/            # PlayerCar, EnemyCar, Bullet
├── config/              # gameConfig.js — all tuning lives in one file
└── utils/               # high-score localStorage helper
public/
└── assets/              # cars, sfx, music — served as-is by Vite
assets/                  # raw source library / downloads for provenance
docs/                    # design + asset + setup docs
```

---

## 🎨 Credits

All assets are free for commercial use — full sourcing in [`docs/ASSETS.md`](docs/ASSETS.md).

**Music**
- Stage tracks (Running / 50's Bit / Lights Out) from
  [**8-Bit Music Pack 1**](https://opengameart.org/content/8-bit-music-pack-1)
  by **Retro Indie Josh** *(CC-BY-SA 4.0)*
- Stage-clear jingle — [**Victory**](https://opengameart.org/content/victory)
  *(CC0 — public domain)*

**Art & SFX** *(CC0)*
- Top-down car sprites — **Unlucky Studio** via OpenGameArt
- 8-bit sound effects — **@Shades**, "8-Bit Sound Effect Pack Vol. 001"
- Road, grass, scenery, projectiles, explosions — drawn procedurally with Phaser Graphics

**Code** — MIT

---

## 🤝 Contributing

PRs welcome — bug fixes, new weapons, new stage themes, polish. Check
[`docs/FUTURE_SCOPE.md`](docs/FUTURE_SCOPE.md) for the planned-but-not-built list.

If you build on this game, drop a link — I'd love to see it.
