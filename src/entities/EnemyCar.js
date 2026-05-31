import Phaser from 'phaser';
import { CAR, ENEMY } from '../config/gameConfig.js';

// ----------------------------------------------------------------------------
//  EnemyCar — civilian traffic + rammers (Phase 2). Civilians drive straight
//  down past the player; rammers are tougher, slower, and steer toward the
//  player's lane (chase behaviour is in GameScene's update loop).
// ----------------------------------------------------------------------------
export default class EnemyCar extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, textureKey = 'enemy', options = {}) {
    super(scene, x, y, textureKey);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.scored = false;                            // dodge-bonus flag
    this.isRammer = options.isRammer ?? false;
    this.isShooter = options.isShooter ?? false;
    this.isMiniboss = options.isMiniboss ?? false;
    this.health = options.health ?? ENEMY.health;
    this.maxHealth = this.health;

    if (this.isMiniboss) {
      // Boss: bigger visual + bigger collision box to match. Body is scaled
      // alongside the sprite, then setSize is given the SCALED dimensions so
      // overlap detection lines up with what the player sees.
      const s = options.scale ?? 1.6;
      this.setScale(s);
      this.body.setSize(CAR.bodyW * s, CAR.bodyH * s, true);
    } else {
      this.body.setSize(CAR.bodyW, CAR.bodyH, true);
    }
    this.setDepth(9);
  }

  // `speed` is px/sec downward; set by the spawner so difficulty can scale it.
  launch(speed) {
    this.setVelocityY(speed);
    return this;
  }

  // Returns true when this hit destroys the car (so the caller can spawn an
  // explosion and award score).
  takeDamage(amount) {
    this.health -= amount;
    // Quick white flash so a hit is visible even before the car explodes.
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => { if (this.active) this.clearTint(); });
    return this.health <= 0;
  }
}
