import Phaser from 'phaser';

// ----------------------------------------------------------------------------
//  BootScene — runs first, does almost nothing yet.
//  In a bigger game this is where you'd load the tiny assets needed by the
//  loading screen itself (e.g. a logo + progress bar art) before Preload runs.
//  For now it just hands off to PreloadScene immediately.
// ----------------------------------------------------------------------------
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this.scene.start('PreloadScene');
  }
}
