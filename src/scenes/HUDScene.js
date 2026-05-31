import Phaser from 'phaser';
import { PLAYER } from '../config/gameConfig.js';

// ----------------------------------------------------------------------------
//  HUDScene — a transparent overlay that runs ON TOP of GameScene and shows the
//  live readouts. It reads GameScene's public fields every frame (simple and
//  easy to follow); later we can switch to an event-based approach if needed.
// ----------------------------------------------------------------------------
export default class HUDScene extends Phaser.Scene {
  constructor() {
    super('HUDScene');
  }

  create() {
    const { width } = this.scale;
    const labelStyle = { fontFamily: 'monospace', fontSize: '20px', color: '#ffffff' };

    // Score (top-left) and distance (under it).
    this.scoreText = this.add.text(16, 14, 'SCORE 0', labelStyle);
    this.distanceText = this.add.text(16, 40, 'DIST 0 m', labelStyle);

    // Speed (top-right).
    this.speedText = this.add.text(width - 16, 14, '0 km/h', labelStyle).setOrigin(1, 0);

    // Small FPS counter under speed — lets us see frame drops while we tune.
    this.fpsText = this.add.text(width - 16, 40, '60 FPS', {
      fontFamily: 'monospace', fontSize: '14px', color: '#888888',
    }).setOrigin(1, 0);

    // Cached "last displayed" values so we only call setText (which forces a
    // canvas re-rasterize) when the visible string actually changes.
    this._lastScore = -1;
    this._lastDist = -1;
    this._lastSpeed = -1;
    this._lastFpsUpdate = 0;

    // Fuel label + bar (bottom-left).
    this.add.text(16, this.scale.height - 44, 'FUEL', labelStyle);
    this.fuelBarBg = this.add.rectangle(74, this.scale.height - 34, 180, 18, 0x000000, 0.5)
      .setOrigin(0, 0.5).setStrokeStyle(2, 0xffffff);
    this.fuelBar = this.add.rectangle(76, this.scale.height - 34, 176, 12, 0x2ecc71)
      .setOrigin(0, 0.5);

    // Health label + bar (right next to fuel).
    this.add.text(282, this.scale.height - 44, 'HEALTH', labelStyle);
    this.healthBarBg = this.add.rectangle(362, this.scale.height - 34, 180, 18, 0x000000, 0.5)
      .setOrigin(0, 0.5).setStrokeStyle(2, 0xffffff);
    this.healthBar = this.add.rectangle(364, this.scale.height - 34, 176, 12, 0x44dd66)
      .setOrigin(0, 0.5);
    this._lastHealth = -1;

    // Weapon + shield status (bottom-right). Show current buff name + seconds left.
    this.weaponText = this.add.text(this.scale.width - 16, this.scale.height - 60,
      'WEAPON: --', labelStyle).setOrigin(1, 0);
    this.shieldText = this.add.text(this.scale.width - 16, this.scale.height - 30,
      'SHIELD: --', labelStyle).setOrigin(1, 0);
    this._lastWeaponLabel = '';
    this._lastShieldLabel = '';

    // --- Side progress bar (LEFT edge): a vertical strip that tracks the
    // player's position through the current stage. Tiny player icon climbs
    // from the start marker (bottom) toward the goal flag (top).
    const barX = 4;
    const barW = 10;
    const barTop = 70;
    const barBottom = this.scale.height - 100;
    this.add.rectangle(barX, barTop, barW, barBottom - barTop, 0x000000, 0.55)
      .setOrigin(0, 0).setStrokeStyle(1, 0xffffff);
    // Goal flag (green) at top of the strip.
    this.add.rectangle(barX + barW / 2, barTop - 6, 14, 8, 0x33ff66)
      .setOrigin(0.5, 0.5);
    // Start marker (faint white) at bottom.
    this.add.rectangle(barX + barW / 2, barBottom + 6, 14, 6, 0xffffff, 0.5)
      .setOrigin(0.5, 0.5);
    // Player car icon — moves along the strip as the stage progresses.
    this.progressPlayerIcon = this.add.image(barX + barW / 2, barBottom - 4, 'player')
      .setScale(0.14);
    // Stage label to the right of the strip.
    this.stageLabel = this.add.text(barX + barW + 6, barTop - 14, 'STAGE 1', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff',
    }).setOrigin(0, 1);
    this._barTop = barTop;
    this._barBottom = barBottom;
    this._lastProgressY = -1;
    this._lastStageNumber = -1;

    // Low-fuel warning.
    this.warning = this.add.text(width / 2, 40, 'LOW FUEL', {
      fontFamily: 'monospace', fontSize: '24px', color: '#ff4444',
    }).setOrigin(0.5).setVisible(false);

    // Mini-boss health bar (top centre). Hidden until a boss is on screen.
    // Label includes the boss level so the player can see they're tougher.
    this.bossLabel = this.add.text(width / 2, 64, '⚠  MINI-BOSS  ⚠', {
      fontFamily: 'Impact, sans-serif', fontSize: '22px', color: '#ffdd44',
      stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setVisible(false);
    this._lastBossLevel = -1;
    this.bossBarBg = this.add.rectangle(width / 2, 90, 300, 18, 0x000000, 0.55)
      .setOrigin(0.5).setStrokeStyle(2, 0xffffff).setVisible(false);
    this.bossBar = this.add.rectangle(width / 2 - 148, 90, 296, 12, 0xff4444)
      .setOrigin(0, 0.5).setVisible(false);
    this._lastBossHealth = -1;

    // Grab a handle to the game scene we're overlaying.
    this.game_scene = this.scene.get('GameScene');
  }

  update() {
    const gs = this.game_scene;
    if (!gs || gs.isGameOver) return;

    // Each setText re-rasterizes the canvas + re-uploads to WebGL, so only
    // call it when the displayed integer actually changes (~10x/sec for score
    // instead of 60x/sec — big perf win on slower machines).
    const score = Math.floor(gs.score);
    const dist = Math.floor(gs.distance);
    const speed = gs.speedKmh;
    if (score !== this._lastScore) { this.scoreText.setText(`SCORE ${score}`); this._lastScore = score; }
    if (dist !== this._lastDist) { this.distanceText.setText(`DIST ${dist} m`); this._lastDist = dist; }
    if (speed !== this._lastSpeed) { this.speedText.setText(`${speed} km/h`); this._lastSpeed = speed; }

    // FPS readout, throttled to 4x/sec so the label itself doesn't churn.
    if (this.time.now - this._lastFpsUpdate > 250) {
      this.fpsText.setText(`${Math.round(this.game.loop.actualFps)} FPS`);
      this._lastFpsUpdate = this.time.now;
    }

    // Fuel bar width tracks remaining fuel; colour shifts to red when low.
    const ratio = Phaser.Math.Clamp(gs.fuel / PLAYER.maxFuel, 0, 1);
    this.fuelBar.width = 176 * ratio;
    const low = ratio < 0.25;
    this.fuelBar.fillColor = low ? 0xff4444 : 0x2ecc71;

    // Health bar — green → orange → red as the player gets beaten up.
    if (gs.player) {
      const health = Math.max(0, Math.ceil(gs.player.health));
      if (health !== this._lastHealth) {
        const hRatio = health / gs.player.maxHealth;
        this.healthBar.width = 176 * hRatio;
        this.healthBar.fillColor = hRatio < 0.3 ? 0xff3333 : (hRatio < 0.6 ? 0xffaa44 : 0x44dd66);
        this._lastHealth = health;
      }
    }

    // Weapon + shield labels — round remaining time to whole seconds so the
    // text only changes once per second (avoids per-frame setText churn).
    const now = this.time.now;
    const wRem = Math.max(0, Math.ceil(((gs.weaponUntil || 0) - now) / 1000));
    const sRem = Math.max(0, Math.ceil(((gs.shieldUntil || 0) - now) / 1000));
    // Intentionally never reveal which weapon is equipped — the surprise on the
    // first trigger pull is part of the fun. HUD just shows ARMED + countdown.
    const wLabel = (gs.currentWeapon && wRem > 0)
      ? `WEAPON: ARMED  ${wRem}s` : 'WEAPON: --';
    const sLabel = sRem > 0 ? `SHIELD: ${sRem}s` : 'SHIELD: --';
    if (wLabel !== this._lastWeaponLabel) { this.weaponText.setText(wLabel); this._lastWeaponLabel = wLabel; }
    if (sLabel !== this._lastShieldLabel) { this.shieldText.setText(sLabel); this._lastShieldLabel = sLabel; }

    // Side progress bar — player icon climbs from start (bottom) to goal (top).
    if (gs.stageGoalMeters > 0) {
      const progress = Phaser.Math.Clamp(
        (gs.distance - gs.stageStartDistance) / gs.stageGoalMeters, 0, 1,
      );
      const y = Math.round(this._barBottom - progress * (this._barBottom - this._barTop));
      if (y !== this._lastProgressY) { this.progressPlayerIcon.y = y; this._lastProgressY = y; }
    }
    if (gs.stageNumber !== this._lastStageNumber) {
      this.stageLabel.setText(`STAGE ${gs.stageNumber}`);
      this._lastStageNumber = gs.stageNumber;
    }

    // Mini-boss health bar: visible only while a boss is on screen and alive.
    const boss = gs.miniboss;
    if (boss && boss.active) {
      const h = Math.max(0, boss.health);
      if (h !== this._lastBossHealth) {
        this.bossBar.width = 296 * (h / boss.maxHealth);
        this._lastBossHealth = h;
      }
      const lvl = boss.level || 1;
      if (lvl !== this._lastBossLevel) {
        this.bossLabel.setText(`⚠  MINI-BOSS  LV ${lvl}  ⚠`);
        this._lastBossLevel = lvl;
      }
      this.bossLabel.setVisible(true);
      this.bossBarBg.setVisible(true);
      this.bossBar.setVisible(true);
    } else if (this.bossLabel.visible) {
      this.bossLabel.setVisible(false);
      this.bossBarBg.setVisible(false);
      this.bossBar.setVisible(false);
      this._lastBossHealth = -1;
      this._lastBossLevel = -1;
    }

    // Blink the warning when fuel is low.
    if (low) {
      this.warning.setVisible(Math.floor(this.time.now / 300) % 2 === 0);
    } else {
      this.warning.setVisible(false);
    }
  }
}
