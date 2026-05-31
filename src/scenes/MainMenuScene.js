import Phaser from 'phaser';
import { GAME_WIDTH, ROAD_LEFT, ROAD_RIGHT, ROAD_WIDTH } from '../config/gameConfig.js';

// ----------------------------------------------------------------------------
//  MainMenuScene — title screen. Press SPACE / click to start the run.
// ----------------------------------------------------------------------------
export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
  }

  create() {
    const { width, height } = this.scale;

    // Same grass shoulders + scenery + road strip as the game scene.
    const leftW = ROAD_LEFT;
    const rightW = GAME_WIDTH - ROAD_RIGHT;
    this.add.tileSprite(leftW / 2, height / 2, leftW, height, 'grasstile');
    this.add.tileSprite(ROAD_RIGHT + rightW / 2, height / 2, rightW, height, 'grasstile');
    this.add.tileSprite(leftW / 2, height / 2, leftW, height, 'scenery');
    const sceneryR = this.add.tileSprite(
      ROAD_RIGHT + rightW / 2, height / 2, rightW, height, 'scenery',
    );
    sceneryR.tilePositionX = 64; // mirror-break offset (same trick as in-game)
    this.add.tileSprite(ROAD_LEFT + ROAD_WIDTH / 2, height / 2, ROAD_WIDTH, height, 'roadtile');

    // A parked player car as a little mascot.
    this.add.image(width / 2, height * 0.62, 'player');

    // Title.
    this.add.text(width / 2, height * 0.22, 'ROAD FIGHTER', {
      fontFamily: 'Impact, sans-serif', fontSize: '64px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 8,
    }).setOrigin(0.5);
    this.add.text(width / 2, height * 0.32, 'RELOADED', {
      fontFamily: 'Impact, sans-serif', fontSize: '40px', color: '#ffcc00',
      stroke: '#000000', strokeThickness: 6,
    }).setOrigin(0.5);

    // Blinking prompt.
    const prompt = this.add.text(width / 2, height * 0.84, 'PRESS SPACE or CLICK to DRIVE', {
      fontFamily: 'monospace', fontSize: '22px', color: '#ffffff',
    }).setOrigin(0.5);
    this.tweens.add({
      targets: prompt, alpha: 0.2, duration: 600, yoyo: true, repeat: -1,
    });

    // Start triggers — keyboard, mouse/touch, AND any gamepad button.
    // Gamepad listener is delayed 300 ms to ignore a button still held over
    // from the previous run (game-over → restart could carry an A press).
    this.input.keyboard.once('keydown-SPACE', () => this.startGame());
    this.input.once('pointerdown', () => this.startGame());
    this.time.delayedCall(300, () => {
      if (this.input.gamepad) {
        this.input.gamepad.once('down', () => this.startGame());
      }
    });
  }

  startGame() {
    // Launch the game scene and the HUD overlay on top of it.
    this.scene.start('GameScene');
    this.scene.launch('HUDScene');
  }
}
