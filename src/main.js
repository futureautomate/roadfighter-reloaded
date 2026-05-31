// ============================================================================
//  main.js — application entry point
// ----------------------------------------------------------------------------
//  Creates the Phaser game instance, wires up the physics engine, and registers
//  every scene. Scene ORDER here matters: the first scene (Boot) starts first.
// ============================================================================
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from './config/gameConfig.js';

import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MainMenuScene from './scenes/MainMenuScene.js';
import GameScene from './scenes/GameScene.js';
import HUDScene from './scenes/HUDScene.js';
import GameOverScene from './scenes/GameOverScene.js';

const config = {
  type: Phaser.AUTO, // WebGL if available, else Canvas
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game', // the <div id="game"> in index.html
  backgroundColor: '#0b0b0d',
  pixelArt: false, // HD/vector art direction — keep smoothing on
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 }, // top-down: no gravity
      debug: false, // flip to true to see collision boxes
    },
  },
  // Enable the browser's Gamepad API so Xbox/PS/generic controllers work
  // (driver-free on any modern browser). Wired up in each scene's input layer.
  input: {
    gamepad: true,
  },
  scale: {
    mode: Phaser.Scale.FIT, // scale to fit the window, keep aspect ratio
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // Scenes are registered here but only Boot auto-starts; the rest are launched
  // by name as the game flows from one to the next.
  scene: [BootScene, PreloadScene, MainMenuScene, GameScene, HUDScene, GameOverScene],
};

// eslint-disable-next-line no-new
new Phaser.Game(config);
