import Phaser from 'phaser';
import {
  PLAYER, CAR, ROAD_LEFT, ROAD_RIGHT,
} from '../config/gameConfig.js';

// ----------------------------------------------------------------------------
//  PlayerCar — the car you control. It's an Arcade Physics sprite so Phaser can
//  detect overlaps with traffic for us. Steering is left/right only for now;
//  the road scrolling sells the forward motion.
// ----------------------------------------------------------------------------
export default class PlayerCar extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player');

    scene.add.existing(this);   // add to the display list
    scene.physics.add.existing(this); // give it a physics body

    // Collision box matches the visible car inside the padded 80x80 frame
    // (centred), so near-misses feel fair instead of clipping the transparent edges.
    this.body.setSize(CAR.bodyW, CAR.bodyH, true);
    this.setDepth(10);

    this.vx = 0; // current sideways velocity (px/sec), carried between frames

    // --- Combat state ---
    this.health = PLAYER.maxHealth;
    this.maxHealth = PLAYER.maxHealth;
    this.invulnUntil = 0; // game time (scene.time.now) until which we ignore hits
  }

  // Apply damage if we're not currently invulnerable. Returns true if the
  // damage actually landed (so the caller can play impact effects).
  takeDamage(amount) {
    if (this.scene.time.now < this.invulnUntil) return false;
    this.health -= amount;
    this.invulnUntil = this.scene.time.now + PLAYER.invulnMs;
    // Flicker effect — alternates alpha during the invuln window so the player
    // can clearly see they were hit and are temporarily protected.
    this.scene.tweens.add({
      targets: this, alpha: 0.3, duration: 100, yoyo: true, repeat: 5,
      onComplete: () => { this.alpha = 1; },
    });
    return true;
  }

  // Called every frame from GameScene with which directions are held and the
  // frame delta (in seconds).
  steer(leftDown, rightDown, dt) {
    if (leftDown) {
      // Accelerate sideways toward the left.
      this.vx -= PLAYER.steerAccel * dt;
    } else if (rightDown) {
      this.vx += PLAYER.steerAccel * dt;
    } else {
      // No input: apply friction so the car glides smoothly back to a stop
      // instead of halting instantly.
      const drop = PLAYER.steerFriction * dt;
      if (Math.abs(this.vx) <= drop) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * drop;
    }

    // Cap the sideways speed and move the car.
    this.vx = Phaser.Math.Clamp(this.vx, -PLAYER.steerMaxSpeed, PLAYER.steerMaxSpeed);
    this.x += this.vx * dt;

    // Keep the car on the road. Hitting an edge kills sideways momentum so it
    // doesn't "stick" against the wall with built-up speed.
    const half = this.displayWidth / 2;
    const minX = ROAD_LEFT + half + 4;
    const maxX = ROAD_RIGHT - half - 4;
    if (this.x < minX) { this.x = minX; this.vx = 0; }
    else if (this.x > maxX) { this.x = maxX; this.vx = 0; }

    // Lean proportionally to how fast we're sliding, for a smoother visual tilt.
    const targetAngle = (this.vx / PLAYER.steerMaxSpeed) * 8;
    this.angle = Phaser.Math.Linear(this.angle, targetAngle, 0.18);
  }
}
