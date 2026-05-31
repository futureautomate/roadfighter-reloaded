// ============================================================================
//  gameConfig.js — central tuning knobs
// ----------------------------------------------------------------------------
//  Per the design doc, the game is "data-driven": numbers that control feel and
//  balance live here, not buried inside game logic. Tweak these to change how
//  the game plays — no other code needs to change.
// ============================================================================

// --- Canvas / play area -----------------------------------------------------
export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

// The road is a vertical strip centred on screen; grass shows on either side.
export const ROAD_WIDTH = 440;
export const ROAD_LEFT = (GAME_WIDTH - ROAD_WIDTH) / 2;        // x of road's left edge
export const ROAD_RIGHT = ROAD_LEFT + ROAD_WIDTH;             // x of road's right edge
export const LANES = 4;                                       // traffic lanes across the road
export const LANE_WIDTH = ROAD_WIDTH / LANES;

// Colours (hex numbers for Phaser).
export const COLORS = {
  grass: 0x244a23,
  asphalt: 0x39393f,
  laneLine: 0xf2f2f2,
  roadEdge: 0xf2c200,
  player: 0x33c1ff,
  enemy: 0xff5252,
  enemyAlt: 0xffb142,
};

// --- Player -----------------------------------------------------------------
export const PLAYER = {
  width: 40,
  height: 72,
  // Steering uses lateral momentum so left/right feels smooth, not instant.
  steerMaxSpeed: 380,  // max sideways px/sec
  steerAccel: 2400,    // how fast it builds up sideways speed (px/sec²)
  steerFriction: 3200, // how fast it slows when no key is held (px/sec²)
  maxFuel: 100,
  fuelDrain: 2.5,      // fuel units lost per second
  startY: GAME_HEIGHT - 110,
  // --- Combat (Phase 2) ---
  maxHealth: 100,
  hitDamage: 25,       // damage taken from a normal traffic collision
  invulnMs: 1200,      // brief invulnerability window after taking a hit
};

// --- Traffic (enemy cars, Phase 0 = simple obstacles) -----------------------
export const TRAFFIC = {
  baseSpeed: 240,        // px/sec the cars move down the screen toward the player
  spawnInterval: 1000,   // ms between spawn attempts
};

// --- Car sprites ------------------------------------------------------------
// The real art is square (80x80) with transparent padding around the vehicle,
// so the collision box (bodyW/bodyH) is smaller than the frame and centred.
export const CAR = {
  frame: 80,   // texture width & height in px
  bodyW: 44,   // collision box width (the visible car within the frame)
  bodyH: 72,   // collision box height
};

// Enemy texture keys; one is chosen at random per spawn for visual variety.
export const ENEMY_KEYS = [
  'enemy_orange', 'enemy_taxi', 'enemy_truck', 'enemy_van',
  'enemy_minitruck', 'enemy_police', 'enemy_viper', 'enemy_ambulance',
];

// --- Combat tuning (Phase 2) -----------------------------------------------
// Civilian traffic: takes 2 bullets so dodging is still mechanically preferred,
// but the player can clear an immediate blocker if they have to.
export const ENEMY = {
  health: 2,
};

// Rammer: enters slower than normal traffic so it lingers near the player.
// Road-Fighter-style erratic driver — picks a RANDOM new lane at most a few
// times during its life and slides into it visibly. NOT a tracker: it doesn't
// aim at the player. Slow lateral move + capped number of swerves = the
// player gets a clear reaction window every time it changes lane.
export const RAMMER = {
  spawnChance: 0.18,         // chance a given spawn is a rammer instead of a civilian
  baseSpeed: 120,            // slower descent than normal traffic (240) → lingers on screen
  laneAccel: 1.6,            // multiplier on dx (lateral) when steering into the new lane
  laneMaxSpeed: 200,         // px/sec — slow enough that a swerve is visibly telegraphed
  maxLaneChanges: 2,         // how many times this rammer will swerve in its life
  firstChangeMinMs: 800,     // initial delay after spawn before the first swerve
  firstChangeMaxMs: 1500,
  laneChangeMinMs: 1200,     // wait between subsequent swerves
  laneChangeMaxMs: 2500,
  health: 4,
  hitDamage: 40,
};

// Shooter: stays at range and fires red bullets DOWN at the player. Tinted
// purple so it's instantly distinguishable from civilians (random) and rammers
// (red). Drives slower than normal traffic so it lingers on screen long
// enough to actually fire. Player has to engage or evade — different from the
// rammer's "lateral chase" pressure.
export const SHOOTER = {
  spawnChance: 0.12,        // separate roll from rammer; civilian fills the rest
  baseSpeed: 180,           // slower than civilian (240), faster than rammer (120)
  health: 3,                // softer than rammer (4) — pick them off
  hitDamage: 20,            // crash damage if you ram them
  fireMinMs: 1000,          // random fire interval keeps them unpredictable
  fireMaxMs: 1800,
  bulletSpeed: 380,         // downward
  bulletDamage: 12,         // per bullet hit; multiple shooters add up fast
};

// Health restore pickup — heals 40 HP. Spawns rarely so it's a relief, not
// a constant top-up. With damage-based crashes you genuinely need this for
// long runs once shooters are in.
export const REPAIR = {
  healAmount: 40,
  spawnInterval: 15000,     // ms between spawn attempts
};

// Stage / level structure. Stage = a finite distance run; cross the finish line
// to clear it. Difficulty multipliers compound per stage so later stages are
// genuinely faster and harder without us hand-tuning each one.
export const STAGE = {
  goalMeters: 1200,             // distance to finish line per stage
  finishLineLeadM: 50,          // meters before goal at which the line spawns at top
  bossSpawnLeadM: 150,          // meters before goal at which a boss appears (boss stages)
  clearBonus: 1000,             // score awarded on stage clear
  bossClearBonus: 2500,         // extra bonus on top of clearBonus when you beat a boss
  scrollMultPerStage: 0.10,     // +10% scroll speed per stage past stage 1
  enemySpeedMultPerStage: 0.08, // +8% enemy speed per stage past stage 1
  bossEveryN: 3,                // every Nth stage gets a boss (3, 6, 9, …)
  bossScalingPerLevel: 0.25,    // each successive boss is 25% beefier than the last
                                // (Boss 1 = baseline, Boss 2 = 1.25x, Boss 3 = 1.5x, …)
};

// Mini-boss: a big armored truck that gates the end of boss stages. Spawns
// ahead of the player, glides down into position, then slides side-to-side
// (slow, telegraphed) while periodically firing volleys of red bullets.
// Killing it spawns the finish line and triggers the stage-clear flow.
export const MINIBOSS = {
  textureKey: 'enemy_truck',  // reuse the big truck sprite — it already looks heavy
  scale: 1.6,                  // visibly larger than normal traffic
  tint: 0x444a55,              // dark steel-blue armoured look
  health: 25,                  // takes a lot of hits (RPG ≈ 5 hits, GUN ≈ 25)
  arriveSpeed: 90,             // px/sec while approaching the holding position
  holdY: 160,                  // y where it settles and starts the boss pattern
  slideSpeed: 110,             // px/sec lateral while side-to-siding (slow telegraph)
  slidePauseMs: 600,           // pause at each lane edge before reversing
  fireMinMs: 700,              // randomized fire interval — keeps it unpredictable
  fireMaxMs: 1300,
  bulletSpeed: 360,
  bulletDamage: 14,
  ramDamageToPlayer: 60,       // crashing INTO the boss is brutal
};

// Per-stage visual + music themes. Cycles by (stageNumber - 1) % length, so
// stage 1 = Forest, 2 = Desert, 3 = City, 4 = Forest again, etc. Each theme
// names the grass tile, scenery overlay, road tile, and music track that the
// stage uses — all swappable mid-game without touching gameplay code.
export const STAGE_THEMES = [
  {
    name: 'Outskirts',
    grass:   'grasstile',
    scenery: 'scenery',
    road:    'roadtile',
    music:   'race_loop',
  },
  {
    name: 'Desert Run',
    grass:   'grasstile_desert',
    scenery: 'scenery_desert',
    road:    'roadtile_desert',
    music:   'desert_loop',
  },
  {
    name: 'City Gridlock',
    grass:   'grasstile_city',
    scenery: 'scenery_city',
    road:    'roadtile_city',
    music:   'city_loop',
  },
];

// Projectile texture sizes (used by PreloadScene's generators).
export const BULLET_TEX = { w: 5, h: 14 };
export const ROCKET_TEX = { w: 12, h: 28 };
export const LASER_TEX  = { w: 6, h: 30 };

// Weapon types — chosen at random when the player grabs a weapon crate.
// Each weapon defines its own fire rate, damage, projectile, and SFX. Add new
// types here and they're automatically eligible for the random pick.
export const WEAPONS = {
  machine_gun: {
    fireInterval: 140,    // ms between shots (~7 shots/sec)
    bulletSpeed: 720,     // px/sec upward
    bulletDamage: 1,
    bulletTexture: 'bullet',
    sfx: 'shoot',
    sfxVolume: 0.18,
    label: 'GUN',
    explosionScale: 1.0,
  },
  rocket: {
    fireInterval: 600,    // slow, deliberate
    bulletSpeed: 420,
    bulletDamage: 5,      // one-shots civilians (2 HP) AND rammers (4 HP)
    bulletTexture: 'rocket',
    sfx: 'shoot',
    sfxVolume: 0.4,
    label: 'RPG',
    explosionScale: 1.6,  // bigger boom on impact
  },
  laser: {
    fireInterval: 320,    // medium fire rate
    bulletSpeed: 1100,    // very fast
    bulletDamage: 3,
    bulletTexture: 'laser_bolt',
    sfx: 'shoot',
    sfxVolume: 0.22,
    label: 'LASER',
    explosionScale: 0.85,
    pierce: 3,            // passes through up to 3 cars in a line before fizzling
  },
  spread: {
    fireInterval: 480,    // slow per-shot but each shot fires 3 pellets
    bulletSpeed: 640,
    bulletDamage: 1,
    bulletTexture: 'bullet', // reuses the machine-gun pellet
    sfx: 'shoot',
    sfxVolume: 0.28,
    label: 'SPREAD',
    explosionScale: 0.7,
    spreadCount: 3,       // 3 bullets per trigger pull
    spreadAngle: 16,      // degrees between adjacent bullets in the fan
  },
};

// Death-Race-style temporary buffs from road crates. Both stack with each
// other but each runs its own timer independently.
export const PICKUPS = {
  weaponDuration: 8000,      // how long an equipped weapon lasts (ms)
  shieldDuration: 6000,      // how long the shield absorbs damage (ms)
  weaponSpawnInterval: 9000, // ms between weapon-crate spawn attempts
  shieldSpawnInterval: 12000,// ms between shield-crate spawn attempts
};

// Explosion visual.
export const EXPLOSION = {
  duration: 380,
  maxScale: 1.7,
};

// --- Road scroll feel -------------------------------------------------------
export const SCROLL = {
  baseSpeed: 260,        // px/sec the road texture scrolls (sells the speed sense)
};

// --- Scoring ----------------------------------------------------------------
export const SCORE = {
  perSecond: 10,         // points just for surviving/driving
  perDodge: 25,          // bonus when a car leaves the screen behind you
  perKill: 60,           // bonus when a bullet finishes off a civilian
  perShooterKill: 120,   // between civilian and rammer — shooters threaten from range
  perRammerKill: 200,    // rammers are bigger threats → bigger reward
};
