import Phaser from 'phaser';
import {
  CAR, ROAD_WIDTH, LANE_WIDTH, LANES, COLORS,
  BULLET_TEX, ROCKET_TEX, LASER_TEX,
} from '../config/gameConfig.js';

// ----------------------------------------------------------------------------
//  PreloadScene — loads the real car art, then prepares the procedural road &
//  fuel-can textures, then goes to the main menu.
//
//  Car sprites are CC0 top-down vehicles (Unlucky Studio, via OpenGameArt),
//  resized to 80x80 and served from /public/assets/cars/. If any image fails
//  to load, we fall back to drawing a placeholder car so the game never breaks.
// ----------------------------------------------------------------------------
const CAR_IMAGES = {
  player: 'assets/cars/player.png',
  enemy_orange: 'assets/cars/enemy_orange.png',
  enemy_taxi: 'assets/cars/enemy_taxi.png',
  enemy_truck: 'assets/cars/enemy_truck.png',
  enemy_van: 'assets/cars/enemy_van.png',
  enemy_minitruck: 'assets/cars/enemy_minitruck.png',
  enemy_police: 'assets/cars/enemy_police.png',
  enemy_viper: 'assets/cars/enemy_viper.png',
  enemy_ambulance: 'assets/cars/enemy_ambulance.png',
};

// CC0 8-bit SFX (OpenGameArt — @Shades, "8-Bit Sound Effect Pack Vol. 001").
// Phaser's loader handles failures gracefully; GameScene.playSfx() checks the
// audio cache before playing, so a missing file just silences that one sound.
const SFX_FILES = {
  shoot: 'assets/sfx/shoot.wav',
  explosion: 'assets/sfx/explosion.wav',
  crash: 'assets/sfx/crash.wav',
  pickup: 'assets/sfx/pickup.wav',
};

// Background music. race/desert/city loops are all from "8-Bit Music Pack 1"
// by Retro Indie Josh (CC-BY-SA 4.0). victory_jingle is "Victory" (CC0, NES
// 2A03 chip) — the short fanfare that plays each time a stage is cleared.
const MUSIC_FILES = {
  race_loop: 'assets/music/race_loop.ogg',         // forest theme ("Running")
  desert_loop: 'assets/music/desert_loop.ogg',     // desert theme ("50s-bit")
  city_loop: 'assets/music/city_loop.ogg',         // city theme ("Lights Out")
  victory_jingle: 'assets/music/victory.mp3',
};

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload() {
    const { width, height } = this.scale;

    // Loading label + progress bar.
    this.add.text(width / 2, height / 2 - 30, 'LOADING…', {
      fontFamily: 'monospace', fontSize: '24px', color: '#ffffff',
    }).setOrigin(0.5);
    this.add.rectangle(width / 2, height / 2 + 10, 320, 22, 0x000000, 0.5)
      .setStrokeStyle(2, 0xffffff);
    const bar = this.add.rectangle(width / 2 - 156, height / 2 + 10, 0, 14, 0x33c1ff)
      .setOrigin(0, 0.5);
    this.load.on('progress', (p) => { bar.width = 312 * p; });

    // Remember any image that fails so we can substitute a placeholder.
    this.failedKeys = new Set();
    this.load.on('loaderror', (file) => this.failedKeys.add(file.key));

    Object.entries(CAR_IMAGES).forEach(([key, path]) => this.load.image(key, path));
    Object.entries(SFX_FILES).forEach(([key, path]) => this.load.audio(key, path));
    Object.entries(MUSIC_FILES).forEach(([key, path]) => this.load.audio(key, path));
  }

  create() {
    // For any car image that didn't load, draw a placeholder so play continues.
    Object.keys(CAR_IMAGES).forEach((key) => {
      if (!this.textures.exists(key) || this.failedKeys.has(key)) {
        this.makeCarTexture(key, key === 'player' ? COLORS.player : COLORS.enemy);
      }
    });

    // Road, grass, all pickups, projectiles and effects — drawn procedurally.
    // Forest theme (default, used for Stage 1, 4, 7, …)
    this.makeRoadTexture('roadtile', 0x33333a);
    this.makeGrassTexture('grasstile');
    this.makeSceneryTexture('scenery');
    // Desert theme — sandy ground, cacti & rocks, lighter dusty asphalt.
    this.makeRoadTexture('roadtile_desert', 0x4a443a);
    this.makeDesertGrassTexture('grasstile_desert');
    this.makeDesertSceneryTexture('scenery_desert');
    // City theme — paved gray ground, buildings & lamp posts, darker road.
    this.makeRoadTexture('roadtile_city', 0x232328);
    this.makeCityGrassTexture('grasstile_city');
    this.makeCitySceneryTexture('scenery_city');
    this.makeFuelTexture('fuelcan');
    this.makeBulletTexture('bullet');
    this.makeRocketTexture('rocket');
    this.makeLaserTexture('laser_bolt');
    this.makeEnemyBulletTexture('enemy_bullet');
    this.makeExplosionTexture('explosion');
    this.makeWeaponBoxTexture('weapon_box');
    this.makeShieldBoxTexture('shield_box');
    this.makeShieldAuraTexture('shield_aura');
    this.makeRepairBoxTexture('repair_box');
    this.makeFinishLineTexture('finish_line');

    this.scene.start('MainMenuScene');
  }

  // Fallback car: an 80x80 frame with a simple top-down car drawn centred,
  // matching the real art's dimensions so collision boxes line up either way.
  makeCarTexture(key, bodyColor) {
    const frame = CAR.frame;
    const w = CAR.bodyW;
    const h = CAR.bodyH;
    const ox = (frame - w) / 2;
    const oy = (frame - h) / 2;
    const g = this.make.graphics({ add: false });

    // Tyres.
    g.fillStyle(0x111114, 1);
    g.fillRoundedRect(ox - 3, oy + h * 0.18, 8, h * 0.18, 3);
    g.fillRoundedRect(ox + w - 5, oy + h * 0.18, 8, h * 0.18, 3);
    g.fillRoundedRect(ox - 3, oy + h * 0.64, 8, h * 0.18, 3);
    g.fillRoundedRect(ox + w - 5, oy + h * 0.64, 8, h * 0.18, 3);

    // Body.
    g.fillStyle(bodyColor, 1);
    g.fillRoundedRect(ox + 2, oy, w - 4, h, 10);

    // Lighter roof stripe.
    const lighter = Phaser.Display.Color.IntegerToColor(bodyColor).lighten(18).color;
    g.fillStyle(lighter, 1);
    g.fillRoundedRect(ox + w * 0.34, oy + h * 0.30, w * 0.32, h * 0.40, 4);

    // Windshields.
    g.fillStyle(0x1a1a26, 1);
    g.fillRoundedRect(ox + w * 0.20, oy + h * 0.10, w * 0.60, h * 0.18, 4);
    g.fillRoundedRect(ox + w * 0.20, oy + h * 0.72, w * 0.60, h * 0.15, 4);

    g.generateTexture(key, frame, frame);
    g.destroy();
  }

  // One vertically-tiling road tile: textured asphalt, yellow edge lines,
  // dashed white lane separators, and a few subtle cracks for grit.
  // Tile height (240) is a multiple of the dash cycle (120) so dashes repeat
  // cleanly across the seam between tiles. `baseColor` lets each stage theme
  // recolor the asphalt (dusty desert / dark city / default forest).
  makeRoadTexture(key, baseColor = 0x33333a) {
    const tileH = 240;
    const g = this.make.graphics({ add: false });

    // Asphalt base.
    g.fillStyle(baseColor, 1);
    g.fillRect(0, 0, ROAD_WIDTH, tileH);

    // Grit speckles — hundreds of single-pixel light/dark dots so the asphalt
    // reads as a real surface, not a flat slab.
    for (let i = 0; i < 700; i += 1) {
      const x = Phaser.Math.Between(0, ROAD_WIDTH - 1);
      const y = Phaser.Math.Between(0, tileH - 1);
      const lighter = Math.random() < 0.5;
      g.fillStyle(lighter ? 0x4a4a52 : 0x202024, Phaser.Math.FloatBetween(0.3, 0.7));
      g.fillRect(x, y, 1, 1);
    }

    // A handful of subtle short cracks — thin dark scribbles.
    g.lineStyle(1, 0x1c1c20, 0.5);
    for (let c = 0; c < 4; c += 1) {
      const startX = Phaser.Math.Between(20, ROAD_WIDTH - 20);
      const startY = Phaser.Math.Between(0, tileH);
      let x = startX;
      let y = startY;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 6; s += 1) {
        x += Phaser.Math.Between(-4, 4);
        y += Phaser.Math.Between(2, 5);
        g.lineTo(x, y);
      }
      g.strokePath();
    }

    // Solid yellow edge lines.
    g.fillStyle(0xf2c200, 1);
    g.fillRect(0, 0, 6, tileH);
    g.fillRect(ROAD_WIDTH - 6, 0, 6, tileH);

    // White dashed lane separators (60 dash, 60 gap → 120 cycle, fits 240 tile).
    g.fillStyle(0xeaeaea, 1);
    const dashLen = 60;
    const gapLen = 60;
    for (let i = 1; i < LANES; i += 1) {
      const x = i * LANE_WIDTH - 2;
      for (let y = 0; y < tileH; y += dashLen + gapLen) {
        g.fillRect(x, y, 4, dashLen);
      }
    }

    g.generateTexture(key, ROAD_WIDTH, tileH);
    g.destroy();
  }

  // A scrolling layer of trees + bushes on a TRANSPARENT background, drawn
  // above the grass tile. Top-down view: trees are 3-tone foliage circles,
  // bushes are smaller two-tone clumps. Both tile vertically with the grass.
  makeSceneryTexture(key) {
    const W = 128;
    const H = 240;
    const g = this.make.graphics({ add: false });

    // 4 trees per tile — scattered, with soft shadow for slight depth.
    for (let i = 0; i < 4; i += 1) {
      const x = Phaser.Math.Between(14, W - 14);
      const y = Phaser.Math.Between(14, H - 14);
      const r = Phaser.Math.Between(11, 15);
      g.fillStyle(0x000000, 0.30); g.fillCircle(x + 2, y + 3, r);       // soft drop shadow
      g.fillStyle(0x1c441c, 1);    g.fillCircle(x, y, r);                // outer foliage (dark)
      g.fillStyle(0x3c843c, 1);    g.fillCircle(x - 1, y - 1, r * 0.6);  // inner highlight
      g.fillStyle(0x163316, 1);    g.fillCircle(x + 2, y + 2, r * 0.22); // canopy depth spot
    }

    // 3 bushes filling the gaps between trees.
    for (let i = 0; i < 3; i += 1) {
      const x = Phaser.Math.Between(6, W - 6);
      const y = Phaser.Math.Between(6, H - 6);
      g.fillStyle(0x2e6f2e, 0.9); g.fillCircle(x, y, 4);
      g.fillStyle(0x4a8c4a, 0.8); g.fillCircle(x - 1, y - 1, 2);
    }

    g.generateTexture(key, W, H);
    g.destroy();
  }

  // --- DESERT theme ---------------------------------------------------------

  // Sandy ground tile — tan/brown noise, lots of small stones, no grass.
  makeDesertGrassTexture(key) {
    const W = 128;
    const H = 200;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0xc8a878, 1);
    g.fillRect(0, 0, W, H);
    // Sand grain noise — varied tan shades.
    for (let i = 0; i < 900; i += 1) {
      const x = Phaser.Math.Between(0, W - 1);
      const y = Phaser.Math.Between(0, H - 1);
      const v = Math.random();
      const color = v < 0.4 ? 0xa68859 : (v < 0.78 ? 0xb89868 : 0xd9b988);
      g.fillStyle(color, Phaser.Math.FloatBetween(0.4, 0.85));
      g.fillRect(x, y, 1, 1);
    }
    // Scattered small stones (lots — desert is rocky).
    for (let i = 0; i < 18; i += 1) {
      const sx = Phaser.Math.Between(2, W - 3);
      const sy = Phaser.Math.Between(2, H - 3);
      g.fillStyle(0x8a7a5a, 1); g.fillRect(sx, sy, 2, 2);
      g.fillStyle(0xb09870, 1); g.fillRect(sx, sy, 1, 1);
    }
    // A few darker brown patches (dried soil).
    for (let i = 0; i < 3; i += 1) {
      const dx = Phaser.Math.Between(10, W - 20);
      const dy = Phaser.Math.Between(10, H - 20);
      g.fillStyle(0x6b5530, 0.35);
      g.fillRect(dx, dy, 9, 6);
    }
    g.generateTexture(key, W, H);
    g.destroy();
  }

  // Cacti + rocks on transparent background. Cactus = vertical green oval
  // with two short "arms"; rock = a gray blob.
  makeDesertSceneryTexture(key) {
    const W = 128;
    const H = 240;
    const g = this.make.graphics({ add: false });
    // 3 cacti
    for (let i = 0; i < 3; i += 1) {
      const x = Phaser.Math.Between(14, W - 14);
      const y = Phaser.Math.Between(14, H - 14);
      g.fillStyle(0x000000, 0.30); g.fillEllipse(x + 2, y + 3, 14, 22); // shadow
      g.fillStyle(0x2f6b3a, 1);    g.fillEllipse(x, y, 12, 22);          // body
      g.fillStyle(0x4a8a55, 1);    g.fillEllipse(x - 2, y - 1, 5, 10);   // highlight
      // arms
      g.fillStyle(0x2f6b3a, 1);
      g.fillEllipse(x - 6, y - 2, 4, 8);
      g.fillEllipse(x + 6, y + 2, 4, 8);
    }
    // 5 rocks
    for (let i = 0; i < 5; i += 1) {
      const x = Phaser.Math.Between(6, W - 6);
      const y = Phaser.Math.Between(6, H - 6);
      const r = Phaser.Math.Between(4, 7);
      g.fillStyle(0x000000, 0.25); g.fillCircle(x + 1, y + 2, r);
      g.fillStyle(0x7a6a55, 1);    g.fillCircle(x, y, r);
      g.fillStyle(0xa89878, 1);    g.fillCircle(x - 1, y - 1, r * 0.5);
    }
    g.generateTexture(key, W, H);
    g.destroy();
  }

  // --- CITY theme -----------------------------------------------------------

  // Paved sidewalk tile — flat gray with subtle slab lines.
  makeCityGrassTexture(key) {
    const W = 128;
    const H = 200;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x6b6b6b, 1);
    g.fillRect(0, 0, W, H);
    // Concrete slab seam lines (horizontal every ~50 px)
    g.fillStyle(0x4a4a4a, 1);
    for (let y = 50; y < H; y += 50) g.fillRect(0, y, W, 2);
    // Slab seam (vertical center)
    g.fillRect(W / 2 - 1, 0, 2, H);
    // Noise — pavement grit
    for (let i = 0; i < 500; i += 1) {
      const x = Phaser.Math.Between(0, W - 1);
      const y = Phaser.Math.Between(0, H - 1);
      const lighter = Math.random() < 0.5;
      g.fillStyle(lighter ? 0x808080 : 0x505050, Phaser.Math.FloatBetween(0.3, 0.6));
      g.fillRect(x, y, 1, 1);
    }
    // A few stains / oil patches
    for (let i = 0; i < 4; i += 1) {
      const dx = Phaser.Math.Between(10, W - 16);
      const dy = Phaser.Math.Between(10, H - 12);
      g.fillStyle(0x2a2a2a, 0.3);
      g.fillRect(dx, dy, 8, 5);
    }
    g.generateTexture(key, W, H);
    g.destroy();
  }

  // Buildings + lamp posts on transparent background. Buildings = colored
  // rectangles with little yellow window dots.
  makeCitySceneryTexture(key) {
    const W = 128;
    const H = 240;
    const g = this.make.graphics({ add: false });
    const buildingColors = [0x6f4530, 0x5a6f88, 0x886655, 0x445566];
    // 3 buildings stacked vertically.
    for (let i = 0; i < 3; i += 1) {
      const bw = Phaser.Math.Between(40, 70);
      const bh = Phaser.Math.Between(50, 75);
      const x = Phaser.Math.Between(8, W - bw - 8);
      const y = Phaser.Math.Between(10 + i * 70, 30 + i * 70);
      const col = Phaser.Utils.Array.GetRandom(buildingColors);
      g.fillStyle(0x000000, 0.35); g.fillRect(x + 3, y + 4, bw, bh);   // shadow
      g.fillStyle(col, 1);         g.fillRect(x, y, bw, bh);            // body
      // Roof darker outline
      g.fillStyle(0x202020, 1);    g.fillRect(x, y, bw, 3);
      // Windows — small yellow dots, 2 cols x 2-3 rows
      g.fillStyle(0xffd966, 1);
      for (let wy = y + 8; wy < y + bh - 4; wy += 10) {
        g.fillRect(x + 6, wy, 4, 4);
        g.fillRect(x + bw - 10, wy, 4, 4);
      }
    }
    // 2 lamp posts (small dark circles with a bright yellow halo).
    for (let i = 0; i < 2; i += 1) {
      const x = Phaser.Math.Between(8, W - 8);
      const y = Phaser.Math.Between(8, H - 8);
      g.fillStyle(0xffeb99, 0.45); g.fillCircle(x, y, 6); // glow halo
      g.fillStyle(0x222222, 1);    g.fillCircle(x, y, 2); // lamp post top
    }
    g.generateTexture(key, W, H);
    g.destroy();
  }

  // --- FOREST theme (default) ----------------------------------------------

  // A grass tile for the shoulders on either side of the road. Textured with
  // noise + tufts + stones + dirt patches so it reads as a real surface and
  // sells motion when scrolled.
  makeGrassTexture(key) {
    const W = 128;
    const H = 200;
    const g = this.make.graphics({ add: false });

    // Base green.
    g.fillStyle(0x265a26, 1);
    g.fillRect(0, 0, W, H);

    // Noise — many small dots in three shades of green for texture.
    for (let i = 0; i < 900; i += 1) {
      const x = Phaser.Math.Between(0, W - 1);
      const y = Phaser.Math.Between(0, H - 1);
      const v = Math.random();
      let color;
      if (v < 0.4) color = 0x1c441c;       // shadow
      else if (v < 0.78) color = 0x2e6f2e;  // mid
      else color = 0x3c843c;                 // highlight
      g.fillStyle(color, Phaser.Math.FloatBetween(0.35, 0.85));
      g.fillRect(x, y, 1, 1);
    }

    // Grass tufts — small clusters of brighter green.
    for (let i = 0; i < 22; i += 1) {
      const cx = Phaser.Math.Between(2, W - 4);
      const cy = Phaser.Math.Between(2, H - 4);
      g.fillStyle(0x4a8c4a, 0.9);
      g.fillRect(cx, cy, 2, 2);
      g.fillRect(cx - 1, cy + 2, 1, 1);
      g.fillRect(cx + 2, cy + 2, 1, 1);
      g.fillRect(cx, cy + 3, 1, 1);
    }

    // Scattered small stones.
    for (let i = 0; i < 8; i += 1) {
      const sx = Phaser.Math.Between(2, W - 3);
      const sy = Phaser.Math.Between(2, H - 3);
      g.fillStyle(0x787878, 1);
      g.fillRect(sx, sy, 2, 2);
      g.fillStyle(0x9a9a9a, 1);
      g.fillRect(sx, sy, 1, 1); // highlight
    }

    // A few faded dirt patches.
    for (let i = 0; i < 3; i += 1) {
      const dx = Phaser.Math.Between(10, W - 20);
      const dy = Phaser.Math.Between(10, H - 20);
      g.fillStyle(0x5b4a30, 0.35);
      g.fillRect(dx, dy, 8, 6);
      g.fillRect(dx + 2, dy - 2, 6, 4);
    }

    g.generateTexture(key, W, H);
    g.destroy();
  }

  // Player's machine-gun bullet — small bright yellow tracer with a hot streak.
  makeBulletTexture(key) {
    const w = BULLET_TEX.w;
    const h = BULLET_TEX.h;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0xffeb3b, 0.35);   // soft glow halo
    g.fillRoundedRect(0, 0, w, h, 2);
    g.fillStyle(0xffeb3b, 1);      // bright body
    g.fillRoundedRect(1, 1, w - 2, h - 2, 1);
    g.fillStyle(0xffffff, 1);      // white-hot core
    g.fillRect(Math.floor(w / 2) - 1, 2, 1, h - 4);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  // Enemy bullet — red counterpart to the player's yellow tracer so the player
  // can instantly tell which projectiles will hurt them.
  makeEnemyBulletTexture(key) {
    const w = 6;
    const h = 14;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0xff2222, 0.35); g.fillRoundedRect(0, 0, w, h, 2);            // outer red glow
    g.fillStyle(0xff4444, 1);    g.fillRoundedRect(1, 1, w - 2, h - 2, 1);     // bright red body
    g.fillStyle(0xffcccc, 1);    g.fillRect(Math.floor(w / 2) - 1, 2, 2, h - 4); // hot pink core
    g.generateTexture(key, w, h);
    g.destroy();
  }

  // Laser bolt — long thin cyan beam with a white-hot core. Travels fast,
  // pierces through multiple cars in a line (handled in GameScene).
  makeLaserTexture(key) {
    const w = LASER_TEX.w;
    const h = LASER_TEX.h;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x00ddff, 0.35); g.fillRoundedRect(0, 0, w, h, 3);          // outer glow
    g.fillStyle(0x66eeff, 0.85); g.fillRoundedRect(1, 1, w - 2, h - 2, 2);   // mid bright cyan
    g.fillStyle(0xffffff, 1);    g.fillRect(Math.floor(w / 2) - 1, 2, 2, h - 4); // white-hot core
    g.generateTexture(key, w, h);
    g.destroy();
  }

  // RPG rocket — gray body, red tip, fins, glowing exhaust trail behind.
  makeRocketTexture(key) {
    const w = ROCKET_TEX.w;
    const h = ROCKET_TEX.h;
    const g = this.make.graphics({ add: false });
    // Exhaust at the tail (bottom).
    g.fillStyle(0xffaa00, 0.5);
    g.fillRoundedRect(2, h - 10, w - 4, 10, 3);
    g.fillStyle(0xff5500, 0.85);
    g.fillRoundedRect(3, h - 7, w - 6, 7, 2);
    // Fins.
    g.fillStyle(0x4a4a4a, 1);
    g.fillRect(0, h - 18, 2, 8);
    g.fillRect(w - 2, h - 18, 2, 8);
    // Body.
    g.fillStyle(0xa6a6a6, 1);
    g.fillRoundedRect(1, 0, w - 2, h - 12, 4);
    // Red warhead tip.
    g.fillStyle(0xcc2222, 1);
    g.fillRoundedRect(2, 0, w - 4, 6, 3);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  // A circular "explosion" — concentric blasts of white → yellow → orange → red.
  // The tween in GameScene scales + fades it for a quick blast effect.
  makeExplosionTexture(key) {
    const size = 80;
    const cx = size / 2;
    const cy = size / 2;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0xff7700, 0.55); g.fillCircle(cx, cy, size * 0.50); // outer orange
    g.fillStyle(0xff3a00, 0.85); g.fillCircle(cx, cy, size * 0.36); // mid red
    g.fillStyle(0xffeb3b, 1);    g.fillCircle(cx, cy, size * 0.22); // hot core
    g.fillStyle(0xffffff, 1);    g.fillCircle(cx, cy, size * 0.10); // white spark
    g.generateTexture(key, size, size);
    g.destroy();
  }

  // Orange weapon-crate pickup (white crosshair icon). Grab → random weapon.
  makeWeaponBoxTexture(key) {
    const s = 36;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x000000, 0.35); g.fillRoundedRect(3, 5, s - 4, s - 4, 5); // shadow
    g.fillStyle(0xffa726, 1);    g.fillRoundedRect(1, 1, s - 4, s - 4, 5); // body
    g.fillStyle(0xff8800, 1);    g.fillRect(1, s / 2 - 1, s - 4, 2);       // band
    g.fillStyle(0xffffff, 1);                                              // crosshair
    g.fillRect(s / 2 - 1, s * 0.25, 2, s * 0.5);
    g.fillRect(s * 0.25, s / 2 - 1, s * 0.5, 2);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  // Blue shield-crate pickup (white shield icon). Grab → invulnerability buff.
  makeShieldBoxTexture(key) {
    const s = 36;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x000000, 0.35); g.fillRoundedRect(3, 5, s - 4, s - 4, 5);
    g.fillStyle(0x42a5f5, 1);    g.fillRoundedRect(1, 1, s - 4, s - 4, 5);
    g.fillStyle(0x1976d2, 1);    g.fillRect(1, s / 2 - 1, s - 4, 2);
    g.fillStyle(0xffffff, 1);    g.fillRoundedRect(s * 0.30, s * 0.25, s * 0.40, s * 0.50, 4);
    g.fillStyle(0x42a5f5, 1);    g.fillRoundedRect(s * 0.35, s * 0.30, s * 0.30, s * 0.40, 3);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  // Checkered finish-line band that spans the road. Scrolls down with the
  // road; when it passes the player, the stage is cleared.
  makeFinishLineTexture(key) {
    const w = ROAD_WIDTH;
    const h = 24;
    const cell = 12;
    const g = this.make.graphics({ add: false });
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const isBlack = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0;
        g.fillStyle(isBlack ? 0x111111 : 0xffffff, 1);
        g.fillRect(x, y, cell, cell);
      }
    }
    g.generateTexture(key, w, h);
    g.destroy();
  }

  // Green repair-kit crate — white cross icon, classic medkit look.
  makeRepairBoxTexture(key) {
    const s = 36;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x000000, 0.35); g.fillRoundedRect(3, 5, s - 4, s - 4, 5); // shadow
    g.fillStyle(0x66bb6a, 1);    g.fillRoundedRect(1, 1, s - 4, s - 4, 5); // green body
    g.fillStyle(0x2e7d32, 1);    g.fillRect(1, s / 2 - 1, s - 4, 2);       // band
    g.fillStyle(0xffffff, 1);                                              // white cross
    g.fillRect(s / 2 - 2, s * 0.25, 4, s * 0.5);
    g.fillRect(s * 0.25, s / 2 - 2, s * 0.5, 4);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  // Glowing blue ring drawn around the player while the shield buff is active.
  // GameScene tracks it to the player's position and pulses its alpha.
  makeShieldAuraTexture(key) {
    const s = 110;
    const g = this.make.graphics({ add: false });
    g.lineStyle(4, 0x88ccff, 0.85); g.strokeCircle(s / 2, s / 2, s / 2 - 6);
    g.lineStyle(2, 0xffffff, 0.6);  g.strokeCircle(s / 2, s / 2, s / 2 - 14);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  // A small green fuel canister pickup with a white "F".
  makeFuelTexture(key) {
    const size = 34;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x000000, 0.35);
    g.fillRoundedRect(3, 5, size - 4, size - 4, 6);
    g.fillStyle(0x2ecc71, 1);
    g.fillRoundedRect(1, 1, size - 4, size - 4, 6);
    g.fillStyle(0x145a32, 1);
    g.fillRect(size * 0.45, 0, 6, 6);
    g.fillStyle(0xffffff, 1);
    g.fillRect(size * 0.30, size * 0.30, 5, size * 0.42);
    g.fillRect(size * 0.30, size * 0.30, size * 0.34, 5);
    g.fillRect(size * 0.30, size * 0.48, size * 0.24, 5);
    g.generateTexture(key, size, size);
    g.destroy();
  }
}
