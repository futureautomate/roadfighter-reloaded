import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT, ROAD_LEFT, ROAD_RIGHT, ROAD_WIDTH, LANE_WIDTH, LANES,
  PLAYER, TRAFFIC, CAR, ENEMY_KEYS, WEAPONS, PICKUPS, RAMMER, SHOOTER, REPAIR,
  MINIBOSS, EXPLOSION, SCROLL, SCORE, STAGE, STAGE_THEMES,
} from '../config/gameConfig.js';
import PlayerCar from '../entities/PlayerCar.js';
import EnemyCar from '../entities/EnemyCar.js';

// ============================================================================
//  GameScene — the actual driving. Phase 0 / start of Phase 1:
//    • scrolling road + grass
//    • steer the player car left/right (arrows or A/D)
//    • traffic spawns and drives down; crashing ends the run
//    • fuel drains over time; fuel cans refill it; empty tank ends the run
//    • score from distance + dodging cars
//  The HUDScene reads this scene's public fields (score/fuel/etc.) each frame.
// ============================================================================
export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    // --- Run state (read by the HUD) ---
    this.score = 0;
    this.distance = 0;     // metres travelled (lifetime — never resets)
    this.fuel = PLAYER.maxFuel;
    this.maxFuel = PLAYER.maxFuel;
    this.isGameOver = false;
    // Death-Race-style buffs (from road pickups, time-limited).
    this.currentWeapon = null;  // null | 'machine_gun' | 'rocket' | 'laser' | 'spread'
    this.weaponUntil = 0;       // game time at which weapon expires
    this.shieldUntil = 0;       // game time at which shield expires

    // --- Stage / progression state ---
    this.phase = 'intro';                 // 'intro' | 'racing' | 'finished'
    this.stageNumber = 1;
    this.stageStartDistance = 0;          // distance at the moment this stage began
    this.stageGoalMeters = STAGE.goalMeters;
    this.stageScrollMult = 1;             // grows with stage number
    this.stageEnemyMult = 1;
    this.speedKmh = Math.round(SCROLL.baseSpeed * 0.8); // recomputed per stage
    this.finishLine = null;               // set when the line sprite is spawned
    // --- Boss state ---
    this.miniboss = null;                 // EnemyCar instance while alive
    this.bossDefeated = false;            // becomes true when this stage's boss is killed
    this.bossSlideDir = 1;                // +1 right, -1 left
    this.bossPauseUntil = 0;              // time at which boss can next reverse slide direction

    // --- World: scrolling grass shoulders + tree/bush scenery + road ---
    const leftW = ROAD_LEFT;
    const rightW = GAME_WIDTH - ROAD_RIGHT;
    this.grassLeft = this.add.tileSprite(
      leftW / 2, GAME_HEIGHT / 2, leftW, GAME_HEIGHT, 'grasstile',
    ).setDepth(-2);
    this.grassRight = this.add.tileSprite(
      ROAD_RIGHT + rightW / 2, GAME_HEIGHT / 2, rightW, GAME_HEIGHT, 'grasstile',
    ).setDepth(-2);
    // Scenery on top of the grass. Right side is offset horizontally so the
    // tree pattern isn't a mirror of the left — kills the visual symmetry.
    this.sceneryLeft = this.add.tileSprite(
      leftW / 2, GAME_HEIGHT / 2, leftW, GAME_HEIGHT, 'scenery',
    ).setDepth(-1);
    this.sceneryRight = this.add.tileSprite(
      ROAD_RIGHT + rightW / 2, GAME_HEIGHT / 2, rightW, GAME_HEIGHT, 'scenery',
    ).setDepth(-1);
    this.sceneryRight.tilePositionX = 64; // half-tile X offset → different tree pattern
    this.road = this.add.tileSprite(
      ROAD_LEFT + ROAD_WIDTH / 2, GAME_HEIGHT / 2, ROAD_WIDTH, GAME_HEIGHT, 'roadtile',
    );

    // --- Player + shield aura (hidden until the buff is picked up) ---
    this.player = new PlayerCar(this, ROAD_LEFT + ROAD_WIDTH / 2, PLAYER.startY);
    this.shieldAura = this.add.image(this.player.x, this.player.y, 'shield_aura')
      .setDepth(11).setVisible(false);

    // --- Groups for traffic, pickups, player bullets, enemy bullets ---
    this.enemies = this.physics.add.group();
    this.pickups = this.physics.add.group();
    this.bullets = this.physics.add.group();
    this.enemyBullets = this.physics.add.group();

    this.physics.add.overlap(this.player, this.enemies, this.onCrash, null, this);
    this.physics.add.overlap(this.player, this.pickups, this.onPickup, null, this);
    this.physics.add.overlap(this.bullets, this.enemies, this.onBulletHit, null, this);
    this.physics.add.overlap(this.player, this.enemyBullets, this.onEnemyBulletHit, null, this);

    // --- Spawning timers ---
    this.spawnTimer = this.time.addEvent({
      delay: TRAFFIC.spawnInterval, loop: true, callback: this.spawnTraffic, callbackScope: this,
    });
    this.fuelTimer = this.time.addEvent({
      delay: 6000, loop: true, callback: this.spawnFuel, callbackScope: this,
    });
    this.weaponTimer = this.time.addEvent({
      delay: PICKUPS.weaponSpawnInterval, loop: true,
      callback: this.spawnWeaponBox, callbackScope: this,
    });
    this.shieldTimer = this.time.addEvent({
      delay: PICKUPS.shieldSpawnInterval, loop: true,
      callback: this.spawnShieldBox, callbackScope: this,
    });
    this.repairTimer = this.time.addEvent({
      delay: REPAIR.spawnInterval, loop: true,
      callback: this.spawnRepairBox, callbackScope: this,
    });

    // --- Input: arrows + WASD steer, SPACE fire, ESC pause, Q quit to menu.
    //     ALSO any connected gamepad: left stick + D-pad steer, A fire,
    //     Start pause, B quit-to-menu. Edge-detection for pause/quit lives in
    //     this._padPrev* fields (Phaser has no built-in JustDown for gamepad).
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D,ESC,Q,SPACE');
    this.lastShotTime = 0; // ms — throttles the machine gun
    this._padPrevStart = false;
    this._padPrevB = false;

    // --- Pause state + overlay (hidden until paused) ---
    this.paused = false;
    this.createPauseOverlay();

    // Pre-create a small pool of reusable +TEXT labels (pickup feedback). Each
    // Phaser Text allocates a canvas + WebGL texture, so recycling avoids the
    // allocation churn that would otherwise hitch on every pickup.
    this.popPool = [];
    for (let i = 0; i < 6; i += 1) {
      const t = this.add.text(0, 0, '', {
        fontFamily: 'monospace', fontSize: '18px', stroke: '#000000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(50).setVisible(false);
      this.popPool.push(t);
    }

    // Background music — looping driving synthwave. Created lazily here so we
    // can start/stop/check it cleanly. It plays from the first GO! and persists
    // across stages until game over (or the player quits to menu).
    this.music = null;

    // Kick off Stage 1 — the intro sequence (STAGE / READY? → 3 blinks → GO!)
    // pauses all spawn timers until racing begins.
    this.startStageSequence();
  }

  createPauseOverlay() {
    const { width, height } = this.scale;
    this.pauseOverlay = this.add.container(0, 0).setDepth(100).setVisible(false);
    const dim = this.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0);
    const title = this.add.text(width / 2, height * 0.38, 'PAUSED', {
      fontFamily: 'Impact, sans-serif', fontSize: '56px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 6,
    }).setOrigin(0.5);
    const hint = this.add.text(width / 2, height * 0.54, 'ESC  —  Resume\nQ  —  Quit to Menu', {
      fontFamily: 'monospace', fontSize: '24px', color: '#ffcc00', align: 'center',
    }).setOrigin(0.5);
    this.pauseOverlay.add([dim, title, hint]);
  }

  togglePause() {
    this.paused = !this.paused;
    this.pauseOverlay.setVisible(this.paused);
    if (this.paused) {
      this.physics.pause();
      this.setSpawnTimersPaused(true);
      if (this.music) this.music.pause();
    } else {
      this.physics.resume();
      // Don't un-pause spawn timers if we're mid-intro/mid-finish — those
      // phases require timers to stay paused.
      if (this.phase === 'racing') this.setSpawnTimersPaused(false);
      if (this.music) this.music.resume();
    }
  }

  quitToMenu() {
    if (this.music) { this.music.stop(); this.music = null; }
    this.scene.stop('HUDScene');
    this.scene.start('MainMenuScene');
  }

  // Helper: pause/resume ALL spawn timers in one call (used by intro, pause,
  // stage clear, game over).
  setSpawnTimersPaused(paused) {
    [this.spawnTimer, this.fuelTimer, this.weaponTimer, this.shieldTimer, this.repairTimer]
      .forEach((t) => { if (t) t.paused = paused; });
  }

  // STAGE intro — nostalgic Road Fighter feel: road is STOPPED, a START banner
  // hangs above the road, a "starting grid" of decorative cars sits ahead of
  // the player, then STAGE N + READY?, player blinks 3 times, and on GO! the
  // banner zips up off the screen, the grid cars accelerate away (player is
  // overtaking them), and racing begins (road starts scrolling).
  startStageSequence() {
    this.phase = 'intro';
    this.setSpawnTimersPaused(true);
    // Recompute difficulty + speed display for this stage.
    this.stageScrollMult = 1 + STAGE.scrollMultPerStage * (this.stageNumber - 1);
    this.stageEnemyMult  = 1 + STAGE.enemySpeedMultPerStage * (this.stageNumber - 1);
    this.speedKmh = Math.round(SCROLL.baseSpeed * 0.8 * this.stageScrollMult);

    // Pick the visual + music theme for this stage. Cycles through the
    // STAGE_THEMES array, so stage 1 = Outskirts, 2 = Desert, 3 = City,
    // 4 = Outskirts again, ad infinitum.
    const theme = STAGE_THEMES[(this.stageNumber - 1) % STAGE_THEMES.length];
    this.currentTheme = theme;
    // Swap the world textures in place — tileSprite.setTexture is cheap and
    // keeps the existing tilePosition so the scroll rhythm is preserved.
    this.grassLeft.setTexture(theme.grass);
    this.grassRight.setTexture(theme.grass);
    this.sceneryLeft.setTexture(theme.scenery);
    this.sceneryRight.setTexture(theme.scenery);
    this.road.setTexture(theme.road);

    const { width, height } = this.scale;
    const roadCx = ROAD_LEFT + ROAD_WIDTH / 2;

    // START banner — white box with black "START" text, hangs over the road.
    const startBanner = this.add.container(roadCx, 100, [
      this.add.rectangle(0, 0, 220, 56, 0xffffff).setStrokeStyle(3, 0x000000),
      this.add.text(0, 0, 'START', {
        fontFamily: 'Impact, sans-serif', fontSize: '40px', color: '#000000',
      }).setOrigin(0.5),
    ]).setDepth(8);

    // Starting grid — 6 decorative cars sitting on the road ahead of the
    // player. Plain images (no physics): they exist only for the look, and
    // get tween-launched off the bottom on GO!
    const gridCars = [];
    const gridLayout = [
      { lane: 1, y: 200 }, { lane: 2, y: 230 },
      { lane: 0, y: 290 }, { lane: 3, y: 320 },
      { lane: 1, y: 380 }, { lane: 2, y: 410 },
    ];
    gridLayout.forEach((p) => {
      const key = Phaser.Utils.Array.GetRandom(ENEMY_KEYS);
      gridCars.push(this.add.image(this.laneCenterX(p.lane), p.y, key).setDepth(9));
    });

    // STAGE N + theme name in the bottom-middle so they don't overlap the banner.
    const stageText = this.add.text(
      width / 2, height * 0.78,
      `STAGE ${this.stageNumber}: ${theme.name.toUpperCase()}`, {
        fontFamily: 'Impact, sans-serif', fontSize: '36px', color: '#ffffff',
        stroke: '#000000', strokeThickness: 6,
      },
    ).setOrigin(0.5).setDepth(60);
    const readyText = this.add.text(width / 2, height * 0.86, 'READY?', {
      fontFamily: 'Impact, sans-serif', fontSize: '28px', color: '#ffcc00',
      stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(60);

    // Player car blinks 3 times (~660ms total).
    this.tweens.add({
      targets: this.player, alpha: 0.2, duration: 220,
      yoyo: true, repeat: 2,
      onComplete: () => { this.player.alpha = 1; },
    });

    // After ~1.1s: GO! flashes, banner zips up, grid cars peel away, racing begins.
    this.time.delayedCall(1100, () => {
      stageText.destroy();
      readyText.setText('GO!').setColor('#33ff66').setFontSize(56);
      this.tweens.add({
        targets: readyText, scale: 1.6, alpha: 0,
        duration: 600, ease: 'Cubic.easeOut',
        onComplete: () => readyText.destroy(),
      });
      // START banner zips up off the top of the screen.
      this.tweens.add({
        targets: startBanner, y: -100, alpha: 0,
        duration: 700, ease: 'Cubic.easeIn',
        onComplete: () => startBanner.destroy(),
      });
      // Grid cars peel off — each starts immediately at its own steady speed
      // (Linear, no slow easeIn synchronisation) with a tiny x drift so they
      // look like real cars leaving rather than a tween-puppet line.
      gridCars.forEach((car) => {
        this.tweens.add({
          targets: car,
          y: car.y + 1000,
          x: car.x + Phaser.Math.Between(-25, 25),
          duration: Phaser.Math.Between(1100, 1700),
          ease: 'Linear',
          onComplete: () => car.destroy(),
        });
      });
      this.phase = 'racing';
      this.setSpawnTimersPaused(false);
      this.playSfx('pickup', 0.55); // little GO chime
      // Music: pick the theme's track. If it's the same as what's already
      // playing (e.g., last stage cycled to the same theme), just resume from
      // the paused position. Otherwise stop the old track and start the new.
      const themeMusicKey = theme.music;
      if (!this.music || this.music.key !== themeMusicKey) {
        if (this.music) this.music.stop();
        if (this.cache.audio.exists(themeMusicKey)) {
          this.music = this.sound.add(themeMusicKey, { loop: true, volume: 0.22 });
          this.music.play();
        } else {
          this.music = null; // load failed; silent fallback
        }
      } else if (this.music.isPaused) {
        this.music.resume();
      }
    });
  }

  // Spawn the checkered finish-line band at the top of the road. It scrolls
  // down with the road and triggers stageClear when it passes the player.
  spawnFinishLine() {
    if (this.finishLine) return;
    this.finishLine = this.add.image(
      ROAD_LEFT + ROAD_WIDTH / 2, -20, 'finish_line',
    ).setDepth(2);
  }

  // The mini-boss truck. Enters from off-screen-top in the middle lane,
  // glides down to its hold position, then begins the boss pattern. Each
  // boss is scaled by its bossLevel — boss N has +25% × (N-1) to health,
  // fire rate, and slide speed so later bosses are meaningfully tougher
  // than the first one.
  spawnMiniboss() {
    if (this.miniboss) return;
    const bossLevel = Math.floor((this.stageNumber - 1) / STAGE.bossEveryN) + 1;
    const mult = 1 + STAGE.bossScalingPerLevel * (bossLevel - 1);
    const spawnX = ROAD_LEFT + ROAD_WIDTH / 2;
    const boss = new EnemyCar(this, spawnX, -CAR.frame * 1.6, MINIBOSS.textureKey, {
      isMiniboss: true,
      health: Math.round(MINIBOSS.health * mult),
      scale: MINIBOSS.scale,
    });
    this.enemies.add(boss);                  // joins the enemies group (bullets vs enemies overlap covers it)
    boss.launch(MINIBOSS.arriveSpeed * this.stageEnemyMult);
    boss.setTint(MINIBOSS.tint);
    boss.nextFireAt = this.time.now + 1200;  // delay first volley so arrival reads first
    boss.level = bossLevel;                  // for HUD label ("MINI-BOSS LV 2")
    boss.statMult = mult;                    // for AI: fire interval / slide speed scaling
    this.miniboss = boss;
  }

  stageClear() {
    if (this.phase !== 'racing') return;
    this.phase = 'finished';
    this.finishStartTime = this.time.now; // for the deceleration ramp in update()
    this.setSpawnTimersPaused(true);
    // Stage-clear bonus (+ extra if you took down a mini-boss).
    let bonus = STAGE.clearBonus;
    if (this.bossDefeated) bonus += STAGE.bossClearBonus;
    this.score += bonus;
    this._lastClearBonus = bonus; // for the on-screen tally text below
    // Pause the race loop and play the short CC0 NES victory fanfare. The race
    // music resumes (from where it left off) on the next stage's GO!.
    if (this.music) this.music.pause();
    if (this.cache.audio.exists('victory_jingle')) {
      this.sound.play('victory_jingle', { volume: 0.55 });
    } else {
      this.playSfx('pickup', 0.8); // fallback if the jingle didn't load
    }

    const { width, height } = this.scale;
    const roadCx = ROAD_LEFT + ROAD_WIDTH / 2;

    // GOAL! banner — yellow box, pops in with a Back-easeOut for that
    // celebratory feel. Hangs over the road like the START banner did.
    const goalBanner = this.add.container(roadCx, 100, [
      this.add.rectangle(0, 0, 240, 56, 0xffeb3b).setStrokeStyle(3, 0x000000),
      this.add.text(0, 0, 'GOAL!', {
        fontFamily: 'Impact, sans-serif', fontSize: '44px', color: '#000000',
      }).setOrigin(0.5),
    ]).setDepth(60).setScale(0.4).setAlpha(0);
    this.tweens.add({
      targets: goalBanner, scale: 1, alpha: 1,
      duration: 400, ease: 'Back.easeOut',
    });

    const clearText = this.add.text(width / 2, height * 0.55,
      `STAGE ${this.stageNumber} CLEAR!`, {
        fontFamily: 'Impact, sans-serif', fontSize: '40px', color: '#33ff66',
        stroke: '#000000', strokeThickness: 6,
      }).setOrigin(0.5).setDepth(60);
    const bonusText = this.add.text(width / 2, height * 0.64,
      `+${this._lastClearBonus} BONUS`, {
        fontFamily: 'monospace', fontSize: '26px', color: '#ffcc00',
        stroke: '#000000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(60);

    this.time.delayedCall(2500, () => {
      goalBanner.destroy();
      clearText.destroy();
      bonusText.destroy();
      this.startNextStage();
    });
  }

  startNextStage() {
    this.stageNumber += 1;
    this.stageStartDistance = this.distance;
    // Wipe the road clean between stages so the next intro doesn't have stray
    // bullets / cars / pickups from the previous stage hanging around.
    this.enemies.clear(true, true);
    this.bullets.clear(true, true);
    this.enemyBullets.clear(true, true);
    this.pickups.clear(true, true);
    if (this.finishLine) { this.finishLine.destroy(); this.finishLine = null; }
    // Reset boss tracking — the new stage may or may not have one, but either
    // way we start with a clean slate.
    this.miniboss = null;
    this.bossDefeated = false;
    this.startStageSequence();
  }

  // Every Nth stage gates its finish line behind a mini-boss kill.
  isBossStage(n = this.stageNumber) {
    return n % STAGE.bossEveryN === 0;
  }

  laneCenterX(laneIndex) {
    return ROAD_LEFT + LANE_WIDTH * (laneIndex + 0.5);
  }

  // Which lane (0..LANES-1) is the given world x in? Used to pick a "different"
  // lane when a rammer decides to swerve.
  laneIndexAtX(x) {
    return Phaser.Math.Clamp(Math.floor((x - ROAD_LEFT) / LANE_WIDTH), 0, LANES - 1);
  }

  spawnTraffic() {
    if (this.isGameOver || this.paused) return;
    const lane = Phaser.Math.Between(0, LANES - 1);

    // One random roll picks a special spawn (rammer or shooter) or falls
    // through to a normal civilian. Special enemies have their own skin +
    // tint so the player can clock the threat type at a glance.
    const roll = Math.random();
    const isRammer  = roll < RAMMER.spawnChance;
    const isShooter = !isRammer && roll < RAMMER.spawnChance + SHOOTER.spawnChance;

    let key;
    let speed;
    let opts;
    if (isRammer) {
      key = 'enemy_police';
      opts = { isRammer: true, health: RAMMER.health };
      speed = RAMMER.baseSpeed;
    } else if (isShooter) {
      key = 'enemy_viper'; // sleek black "hitman" car
      opts = { isShooter: true, health: SHOOTER.health };
      speed = SHOOTER.baseSpeed;
    } else {
      key = Phaser.Utils.Array.GetRandom(ENEMY_KEYS);
      opts = {};
      speed = TRAFFIC.baseSpeed;
    }

    const enemy = new EnemyCar(this, this.laneCenterX(lane), -CAR.frame, key, opts);
    // IMPORTANT: add to the group BEFORE setting velocity. Adding to an Arcade
    // physics group runs the group's defaults over the body (zeroing velocity).
    this.enemies.add(enemy);
    enemy.launch(speed * this.stageEnemyMult);
    if (isRammer) {
      enemy.setTint(0xff6464); // angry-red — swerves between lanes
      // Erratic-driver state: at most maxLaneChanges random lane swerves,
      // first one delayed so the player has time to register the threat.
      enemy.lateralChangesLeft = RAMMER.maxLaneChanges;
      enemy.nextChangeAt = this.time.now
        + Phaser.Math.Between(RAMMER.firstChangeMinMs, RAMMER.firstChangeMaxMs);
      enemy.targetX = enemy.x; // start in the lane it spawned in
    }
    if (isShooter) enemy.setTint(0xaa66ff); // purple — fires red bullets at you
  }

  spawnFuel() { this.spawnPickup('fuelcan'); }
  spawnWeaponBox() { this.spawnPickup('weapon_box'); }
  spawnShieldBox() { this.spawnPickup('shield_box'); }
  spawnRepairBox() { this.spawnPickup('repair_box'); }

  // Shared helper for any road pickup (fuel, weapon crate, shield crate).
  spawnPickup(textureKey) {
    if (this.isGameOver || this.paused) return;
    const lane = Phaser.Math.Between(0, LANES - 1);
    const item = this.pickups.create(this.laneCenterX(lane), -40, textureKey);
    item.setVelocityY(TRAFFIC.baseSpeed * 0.9);
    item.setDepth(8);
  }

  // Dispatched by the player⇆pickups overlap. Decides what each crate does
  // based on its texture key, so adding a new pickup type is a one-line append.
  onPickup(player, item) {
    const { x, y } = item;
    const tex = item.texture.key;
    item.destroy();

    if (tex === 'fuelcan') {
      this.fuel = Math.min(this.maxFuel, this.fuel + 30);
      this.score += 50;
      this.popText(x, y, '+FUEL', '#5dff9b');
    } else if (tex === 'weapon_box') {
      // Random weapon for PICKUPS.weaponDuration. Intentionally generic label —
      // the player only discovers what they got when they fire (rate of fire +
      // projectile look reveals it). Mystery → more interesting decisions.
      const keys = Object.keys(WEAPONS);
      this.currentWeapon = Phaser.Utils.Array.GetRandom(keys);
      this.weaponUntil = this.time.now + PICKUPS.weaponDuration;
      this.popText(x, y, '+WEAPON', '#ffcc44');
    } else if (tex === 'shield_box') {
      this.shieldUntil = this.time.now + PICKUPS.shieldDuration;
      this.popText(x, y, '+SHIELD', '#88ccff');
    } else if (tex === 'repair_box') {
      const before = this.player.health;
      this.player.health = Math.min(this.player.maxHealth, this.player.health + REPAIR.healAmount);
      const healed = this.player.health - before;
      this.popText(x, y, `+${healed} HP`, '#66ff88');
    }
    this.playSfx('pickup', 0.5);
  }

  // A small text label that floats up and fades — used for pickup feedback.
  // Pulls from a pool of pre-created Text objects instead of allocating each
  // time; if every label is in flight, just skip rather than overflow.
  popText(x, y, message, color) {
    const label = this.popPool.find((t) => !t.visible);
    if (!label) return;
    label.setText(message).setColor(color).setPosition(x, y).setAlpha(1).setVisible(true);
    this.tweens.add({
      targets: label, y: y - 42, alpha: 0, duration: 700, ease: 'Cubic.easeOut',
      onComplete: () => label.setVisible(false),
    });
  }

  // Tiny SFX helper: plays a sound by key if it loaded, otherwise silently
  // skips. Lets us call playSfx anywhere without worrying about missing files.
  playSfx(key, volume = 0.4) {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, { volume });
    }
  }

  // Fire the currently equipped weapon. No-op if unarmed or still cooling down.
  // Each bullet carries its own damage, explosion-scale, and pierce counter so
  // onBulletHit doesn't need to know which weapon fired it. SPREAD weapons
  // emit multiple bullets in a fan; PIERCE weapons let each bullet survive
  // multiple hits.
  fireBullet(time) {
    if (!this.currentWeapon) return;
    const w = WEAPONS[this.currentWeapon];
    if (time - this.lastShotTime < w.fireInterval) return;
    this.lastShotTime = time;

    const count = w.spreadCount ?? 1;
    for (let i = 0; i < count; i += 1) {
      const b = this.bullets.create(this.player.x, this.player.y - 38, w.bulletTexture);
      b.setDepth(15);
      if (count === 1) {
        // Standard straight-up shot.
        b.setVelocityY(-w.bulletSpeed);
      } else {
        // Fan: angle around -90° (straight up) by ±(count-1)/2 * spreadAngle.
        const angleDeg = (i - (count - 1) / 2) * w.spreadAngle;
        const rad = Phaser.Math.DegToRad(-90 + angleDeg);
        b.setVelocity(Math.cos(rad) * w.bulletSpeed, Math.sin(rad) * w.bulletSpeed);
        b.setRotation(Phaser.Math.DegToRad(angleDeg)); // sprite faces its travel direction
      }
      b.damage = w.bulletDamage;
      b.explosionScale = w.explosionScale;
      if (w.pierce) b.piercesLeft = w.pierce;
    }
    this.playSfx(w.sfx, w.sfxVolume);
  }

  onBulletHit(bullet, enemy) {
    // Pierce bookkeeping: each bullet remembers which enemies it already hit so
    // overlap (which fires every frame they touch) can't double-damage the
    // same car. Without this, a pierce bullet would burn all its pierces on
    // the first enemy it touched.
    if (!bullet.hitEnemies) bullet.hitEnemies = new Set();
    if (bullet.hitEnemies.has(enemy)) return;
    bullet.hitEnemies.add(enemy);

    const dmg = bullet.damage ?? 1;
    const explosionScale = bullet.explosionScale ?? 1;
    const destroyed = enemy.takeDamage(dmg);
    if (destroyed) {
      if (enemy.isMiniboss) {
        // Boss kill: big explosion, mark stage's boss-gate as cleared so the
        // finish line can now spawn. Bonus is added in stageClear.
        this.spawnExplosion(enemy.x, enemy.y, 2.4);
        this.spawnExplosion(enemy.x - 24, enemy.y + 10, 1.4);
        this.spawnExplosion(enemy.x + 24, enemy.y - 10, 1.4);
        this.cameras.main.shake(300, 0.015);
        this.playSfx('explosion', 0.7);
        this.bossDefeated = true;
        this.miniboss = null;
        enemy.destroy();
      } else {
        this.spawnExplosion(enemy.x, enemy.y, explosionScale);
        this.playSfx('explosion', 0.45);
        // Tiered score: shooters mid, rammers top, civilians base.
        this.score += enemy.isRammer ? SCORE.perRammerKill
                    : enemy.isShooter ? SCORE.perShooterKill
                    : SCORE.perKill;
        enemy.destroy();
      }
    }

    // Pierce: decrement the counter and keep flying until used up.
    if (typeof bullet.piercesLeft === 'number') {
      bullet.piercesLeft -= 1;
      if (bullet.piercesLeft <= 0) bullet.destroy();
    } else {
      bullet.destroy();
    }
  }

  // A quick scale+fade blast at (x,y). `scaleMult` lets rockets feel beefier
  // (bigger boom) than machine-gun kills.
  spawnExplosion(x, y, scaleMult = 1) {
    const ex = this.add.image(x, y, 'explosion')
      .setDepth(20).setScale(0.4 * scaleMult).setAlpha(1);
    this.tweens.add({
      targets: ex,
      scale: EXPLOSION.maxScale * scaleMult,
      alpha: 0,
      duration: EXPLOSION.duration,
      ease: 'Cubic.easeOut',
      onComplete: () => ex.destroy(),
    });
  }

  onCrash(player, enemy) {
    if (this.isGameOver) return;

    // Shield buff: no damage taken. Normally vaporises the colliding car too,
    // but the BOSS is too tough — shield just bounces you off harmlessly.
    if (this.time.now < this.shieldUntil) {
      if (enemy.isMiniboss) {
        this.spawnExplosion(this.player.x, this.player.y - 10, 0.8);
        this.cameras.main.shake(80, 0.005);
        return; // boss lives
      }
      this.spawnExplosion(enemy.x, enemy.y, 1.2);
      this.playSfx('explosion', 0.45);
      this.cameras.main.shake(60, 0.004);
      enemy.destroy();
      return;
    }

    // Ram a boss: brutal damage to the player, boss is untouched (avoiding
    // the boss is the whole point — you can't ram-cheese it).
    if (enemy.isMiniboss) {
      const tookDamage = this.player.takeDamage(MINIBOSS.ramDamageToPlayer);
      if (!tookDamage) return;
      this.cameras.main.shake(220, 0.014);
      this.popText(this.player.x, this.player.y - 20,
        `-${MINIBOSS.ramDamageToPlayer}`, '#ff4444');
      this.spawnExplosion(this.player.x, this.player.y - 10, 1.1);
      this.playSfx('crash', 0.7);
      if (this.player.health <= 0) this.gameOver('DESTROYED');
      return;
    }

    const dmg = enemy.isRammer ? RAMMER.hitDamage : PLAYER.hitDamage;
    const tookDamage = this.player.takeDamage(dmg);
    if (!tookDamage) return; // still invulnerable from a previous hit
    this.cameras.main.shake(140, 0.008);
    this.popText(this.player.x, this.player.y - 20, `-${dmg}`, '#ff6666');
    this.spawnExplosion(enemy.x, enemy.y);
    this.playSfx('crash', 0.55);
    enemy.destroy(); // both cars total each other in the collision
    if (this.player.health <= 0) this.gameOver('DESTROYED');
  }

  // Spawns a red enemy bullet travelling DOWN toward the player. Used by both
  // the regular shooter and the mini-boss — boss passes higher speed + damage.
  fireEnemyBullet(x, y, speed = SHOOTER.bulletSpeed, damage = SHOOTER.bulletDamage) {
    const b = this.enemyBullets.create(x, y, 'enemy_bullet');
    b.setDepth(15);
    b.setVelocityY(speed);
    b.damage = damage;
    this.playSfx('shoot', 0.12); // quieter than the player's gun
  }

  onEnemyBulletHit(playerSprite, bullet) {
    if (this.isGameOver) return;
    const dmg = bullet.damage ?? SHOOTER.bulletDamage;
    bullet.destroy();
    // Shield blocks enemy bullets too.
    if (this.time.now < this.shieldUntil) {
      this.spawnExplosion(playerSprite.x, playerSprite.y - 8, 0.5);
      return;
    }
    const tookDamage = this.player.takeDamage(dmg);
    if (!tookDamage) return; // mid-invuln
    this.cameras.main.shake(80, 0.005);
    this.popText(this.player.x, this.player.y - 20, `-${dmg}`, '#ff6666');
    this.playSfx('crash', 0.32);
    if (this.player.health <= 0) this.gameOver('DESTROYED');
  }

  gameOver(reason) {
    this.isGameOver = true;
    this.spawnTimer.remove();
    this.fuelTimer.remove();
    this.weaponTimer.remove();
    this.shieldTimer.remove();
    this.repairTimer.remove();
    if (this.music) { this.music.stop(); this.music = null; }
    this.physics.pause();
    this.cameras.main.shake(250, 0.012);
    this.cameras.main.flash(200, 90, 10, 10); // soft dark-red — easy on the eyes

    // Give the crash a beat to land, then show the Game Over screen.
    this.time.delayedCall(700, () => {
      this.scene.stop('HUDScene');
      this.scene.start('GameOverScene', {
        score: Math.floor(this.score),
        distance: Math.floor(this.distance),
        stage: this.stageNumber,
        reason,
      });
    });
  }

  update(time, delta) {
    if (this.isGameOver) return;

    // --- Read the first connected gamepad (if any) for this frame. --------
    const pad = this.input.gamepad && this.input.gamepad.total > 0
      ? this.input.gamepad.getPad(0) : null;
    const padStartNow = !!(pad && pad.buttons[9] && pad.buttons[9].pressed);
    const padBNow     = !!(pad && pad.buttons[1] && pad.buttons[1].pressed);
    const padStartJustDown = padStartNow && !this._padPrevStart;
    const padBJustDown     = padBNow && !this._padPrevB;
    this._padPrevStart = padStartNow;
    this._padPrevB = padBNow;

    // ESC / Start toggles pause. While paused, ESC/Start resumes and Q/B quits.
    if (Phaser.Input.Keyboard.JustDown(this.keys.ESC) || padStartJustDown) this.togglePause();
    if (this.paused) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.Q) || padBJustDown) this.quitToMenu();
      return;
    }

    // Road scroll depends on phase:
    //   'intro'    → fully stopped (the starting grid feels stationary)
    //   'racing'   → full speed
    //   'finished' → linear deceleration 1.0 → 0 over 700 ms, then stopped
    //               (so the car visually rolls to a halt at the finish line
    //               instead of the road sliding under a hovering line).
    const dt = delta / 1000;
    const baseScroll = SCROLL.baseSpeed * this.stageScrollMult;
    let scrollSpeed = 0;
    if (this.phase === 'racing') {
      scrollSpeed = baseScroll;
    } else if (this.phase === 'finished') {
      const elapsed = this.time.now - (this.finishStartTime || this.time.now);
      scrollSpeed = baseScroll * Math.max(0, 1 - elapsed / 700);
    }
    if (scrollSpeed > 0) {
      this.road.tilePositionY -= scrollSpeed * dt;
      this.grassLeft.tilePositionY -= scrollSpeed * dt;
      this.grassRight.tilePositionY -= scrollSpeed * dt;
      this.sceneryLeft.tilePositionY -= scrollSpeed * dt;
      this.sceneryRight.tilePositionY -= scrollSpeed * dt;
    }
    // Finish line moves WITH the road (kept in sync at all times) so it
    // doesn't hover when the road decelerates — they stop together.
    if (this.finishLine) this.finishLine.y += scrollSpeed * dt;

    if (this.phase !== 'racing') return;

    // Steering (arrows / WASD / left-stick / D-pad). Stick has a deadzone so
    // resting drift isn't read as input.
    const stickX = pad ? pad.axes[0].getValue() : 0;
    const padLeft  = !!(pad && pad.buttons[14] && pad.buttons[14].pressed) || stickX < -0.3;
    const padRight = !!(pad && pad.buttons[15] && pad.buttons[15].pressed) || stickX > 0.3;
    const leftDown  = this.keys.LEFT.isDown  || this.keys.A.isDown || padLeft;
    const rightDown = this.keys.RIGHT.isDown || this.keys.D.isDown || padRight;
    this.player.steer(leftDown, rightDown, dt);

    // Weapon timer: clear the equipped weapon when its window expires.
    if (this.currentWeapon && time >= this.weaponUntil) this.currentWeapon = null;
    // Fire when armed — hold SPACE or hold gamepad A.
    const padFire = !!(pad && pad.buttons[0] && pad.buttons[0].pressed);
    if (this.currentWeapon && (this.keys.SPACE.isDown || padFire)) this.fireBullet(time);

    // Shield aura: follow the player and gently pulse alpha while active.
    if (time < this.shieldUntil) {
      this.shieldAura.setVisible(true).setPosition(this.player.x, this.player.y);
      this.shieldAura.setAlpha(0.55 + Math.sin(time / 90) * 0.2);
    } else if (this.shieldAura.visible) {
      this.shieldAura.setVisible(false);
    }

    // Distance + survival score. Distance uses the SCALED scroll speed so
    // later stages tick the counter (and the progress bar) faster too.
    this.distance += (scrollSpeed * dt) / 10;
    this.score += SCORE.perSecond * dt;

    // --- Mini-boss AI (boss stages only) -----------------------------------
    // The boss enters from above, glides to its hold position, then slides
    // side-to-side and fires periodic volleys. It's part of the enemies group
    // (so bullets vs enemies overlap already covers it) but its movement is
    // driven by this block rather than the rammer/shooter loop above.
    if (this.miniboss && this.miniboss.active) {
      const boss = this.miniboss;
      if (boss.y < MINIBOSS.holdY) {
        // Still arriving from above — let the launch() velocity carry it.
      } else {
        // Settled — clamp Y, drive lateral slide.
        boss.body.setVelocityY(0);
        boss.y = MINIBOSS.holdY;
        const halfBossW = (CAR.bodyW * MINIBOSS.scale) / 2;
        const leftBound  = ROAD_LEFT + halfBossW + 10;
        const rightBound = ROAD_RIGHT - halfBossW - 10;
        const m = boss.statMult || 1;
        if (time < this.bossPauseUntil) {
          boss.body.setVelocityX(0);
        } else {
          // Higher-level bosses slide faster.
          boss.body.setVelocityX(this.bossSlideDir * MINIBOSS.slideSpeed * m);
          if (boss.x <= leftBound && this.bossSlideDir < 0) {
            this.bossSlideDir = 1;
            this.bossPauseUntil = time + MINIBOSS.slidePauseMs;
            boss.x = leftBound;
          } else if (boss.x >= rightBound && this.bossSlideDir > 0) {
            this.bossSlideDir = -1;
            this.bossPauseUntil = time + MINIBOSS.slidePauseMs;
            boss.x = rightBound;
          }
        }
        // Periodic fire — uses MINIBOSS bullet stats (faster + harder than shooters).
        // Higher-level bosses also fire faster (intervals divided by stat mult).
        if (!boss.nextFireAt || time >= boss.nextFireAt) {
          this.fireEnemyBullet(boss.x, boss.y + 50, MINIBOSS.bulletSpeed, MINIBOSS.bulletDamage);
          boss.nextFireAt = time + Phaser.Math.Between(
            MINIBOSS.fireMinMs / m, MINIBOSS.fireMaxMs / m,
          );
        }
      }
    }

    // --- Stage progress -----------------------------------------------------
    // Boss stages: spawn the boss when we cross the boss-lead distance; the
    // finish line stays gated until bossDefeated flips true.
    // Non-boss stages: same finish-line behaviour as before.
    const progress = this.distance - this.stageStartDistance;
    const bossStage = this.isBossStage();
    if (bossStage && !this.miniboss && !this.bossDefeated
        && progress >= this.stageGoalMeters - STAGE.bossSpawnLeadM) {
      this.spawnMiniboss();
    }
    const finishOk = !bossStage || this.bossDefeated;
    if (finishOk && !this.finishLine
        && progress >= this.stageGoalMeters - STAGE.finishLineLeadM) {
      this.spawnFinishLine();
    }
    // Trigger stage clear once the (already-scrolling) finish line crosses
    // the player. Actual scrolling is done above so it stays glued to the road.
    if (this.finishLine && this.finishLine.y >= this.player.y) {
      this.stageClear();
      return; // bail; stageClear flipped phase to 'finished'
    }

    // Fuel drain → empty tank ends the run.
    this.fuel -= PLAYER.fuelDrain * dt;
    if (this.fuel <= 0) {
      this.fuel = 0;
      this.gameOver('OUT OF FUEL');
      return;
    }

    // Off-screen traffic: rammer chase, dodge bonus, off-screen recycle.
    // Iterate BACKWARDS — destroy() splices the group synchronously, so a
    // forward loop would skip the element after each removal.
    const enemies = this.enemies.getChildren();
    for (let i = enemies.length - 1; i >= 0; i -= 1) {
      const enemy = enemies[i];
      // Rammer "erratic driver": at most maxLaneChanges random swerves during
      // its on-screen life. NOT a tracker — it picks a random different lane
      // each time, NOT the player's lane. The slow laneMaxSpeed makes each
      // swerve clearly visible, giving the player a real reaction window.
      if (enemy.isRammer && enemy.y > -50 && enemy.y < this.player.y + 50) {
        if (enemy.lateralChangesLeft > 0 && time >= enemy.nextChangeAt) {
          const currentLane = this.laneIndexAtX(enemy.x);
          const candidates = [];
          for (let l = 0; l < LANES; l += 1) {
            if (l !== currentLane) candidates.push(l);
          }
          const newLane = Phaser.Utils.Array.GetRandom(candidates);
          enemy.targetX = this.laneCenterX(newLane);
          enemy.lateralChangesLeft -= 1;
          enemy.nextChangeAt = time
            + Phaser.Math.Between(RAMMER.laneChangeMinMs, RAMMER.laneChangeMaxMs);
        }
        const dx = (enemy.targetX ?? enemy.x) - enemy.x;
        if (Math.abs(dx) < 2) {
          // Settled in the target lane — stop sliding (avoids tiny jitter).
          enemy.body.setVelocityX(0);
        } else {
          const targetVx = Phaser.Math.Clamp(
            dx * RAMMER.laneAccel, -RAMMER.laneMaxSpeed, RAMMER.laneMaxSpeed,
          );
          enemy.body.setVelocityX(targetVx);
        }
      }

      // Shooter firing: once on screen and still ahead of the player, fire on
      // a randomized interval. Random per-enemy timer so multiple shooters
      // don't sync into predictable volleys.
      if (enemy.isShooter && enemy.y > 0 && enemy.y < this.player.y - 60) {
        if (!enemy.nextFireAt || time >= enemy.nextFireAt) {
          this.fireEnemyBullet(enemy.x, enemy.y + 30);
          enemy.nextFireAt = time + Phaser.Math.Between(SHOOTER.fireMinMs, SHOOTER.fireMaxMs);
        }
      }

      if (!enemy.scored && enemy.y > this.player.y + 40) {
        enemy.scored = true;
        this.score += SCORE.perDodge;
      }
      if (enemy.y > GAME_HEIGHT + CAR.frame) enemy.destroy();
    }

    const pickups = this.pickups.getChildren();
    for (let i = pickups.length - 1; i >= 0; i -= 1) {
      const can = pickups[i];
      if (can.y > GAME_HEIGHT + 40) can.destroy();
    }

    // Despawn bullets that left the screen (top OR sides — SPREAD bullets fan
    // out and can exit through the left/right edges, not just the top).
    const bullets = this.bullets.getChildren();
    for (let i = bullets.length - 1; i >= 0; i -= 1) {
      const b = bullets[i];
      if (b.y < -20 || b.x < -20 || b.x > GAME_WIDTH + 20) b.destroy();
    }

    // Enemy bullets travel downward — despawn off the bottom.
    const enemyBullets = this.enemyBullets.getChildren();
    for (let i = enemyBullets.length - 1; i >= 0; i -= 1) {
      if (enemyBullets[i].y > GAME_HEIGHT + 20) enemyBullets[i].destroy();
    }
  }
}
