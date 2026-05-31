import Phaser from 'phaser';
import { saveHighScore } from '../utils/highScores.js';

// ----------------------------------------------------------------------------
//  GameOverScene — shown when the player crashes or runs out of fuel.
//  Receives { score, distance, stage, reason } from GameScene. Saves the run
//  to the local high-score table and shows the TOP 5 with the new entry
//  highlighted (or "NEW HIGH SCORE!" if it took #1).
// ----------------------------------------------------------------------------
export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  create(data) {
    const { width, height } = this.scale;
    const score = data.score ?? 0;
    const distance = data.distance ?? 0;
    const stage = data.stage ?? 1;
    const reason = data.reason ?? 'CRASHED';

    // Save this run and grab the resulting top list + the player's rank.
    const { list, rank } = saveHighScore({ score, distance, stage });
    const isNewBest = rank === 0;

    // Dim overlay covering the previous scene.
    this.add.rectangle(0, 0, width, height, 0x000000, 0.78).setOrigin(0);

    // Header — "GAME OVER" + reason.
    this.add.text(width / 2, height * 0.13, 'GAME OVER', {
      fontFamily: 'Impact, sans-serif', fontSize: '56px', color: '#ff4444',
      stroke: '#000000', strokeThickness: 8,
    }).setOrigin(0.5);
    this.add.text(width / 2, height * 0.22, reason, {
      fontFamily: 'monospace', fontSize: '20px', color: '#ffcc00',
    }).setOrigin(0.5);

    // This run's stats.
    this.add.text(width / 2, height * 0.32,
      `SCORE  ${score}     DIST  ${distance} m     STAGE  ${stage}`, {
        fontFamily: 'monospace', fontSize: '20px', color: '#ffffff',
      }).setOrigin(0.5);

    // NEW HIGH SCORE banner if applicable — pulsing yellow.
    if (isNewBest) {
      const nhs = this.add.text(width / 2, height * 0.40, '★ NEW HIGH SCORE ★', {
        fontFamily: 'Impact, sans-serif', fontSize: '30px', color: '#ffeb3b',
        stroke: '#000000', strokeThickness: 6,
      }).setOrigin(0.5);
      this.tweens.add({
        targets: nhs, scale: 1.15, duration: 500, yoyo: true, repeat: -1,
      });
    }

    // TOP 5 table — each row, highlight this run's row.
    this.add.text(width / 2, height * 0.50, 'TOP SCORES', {
      fontFamily: 'Impact, sans-serif', fontSize: '24px', color: '#88ccff',
    }).setOrigin(0.5);

    const rowStyle = {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffffff',
    };
    const youStyle = {
      fontFamily: 'monospace', fontSize: '18px', color: '#33ff66',
    };
    const rowY0 = height * 0.56;
    const rowH = 22;
    for (let i = 0; i < 5; i += 1) {
      const e = list[i];
      const y = rowY0 + i * rowH;
      let line;
      if (e) {
        // pad numbers to a fixed width so columns align nicely in monospace.
        const rank1 = String(i + 1);
        const sc = String(e.score).padStart(7, ' ');
        const dst = String(e.distance).padStart(5, ' ');
        const st = String(e.stage).padStart(2, ' ');
        line = `${rank1}.  ${sc}    DIST ${dst} m    ST ${st}    ${e.date}`;
      } else {
        line = `${i + 1}.  ---`;
      }
      const isThisRun = i === rank;
      this.add.text(width / 2, y, line, isThisRun ? youStyle : rowStyle)
        .setOrigin(0.5);
    }

    // Retry prompt — keyboard, click, gamepad.
    const prompt = this.add.text(width / 2, height * 0.88,
      'PRESS R / CLICK / GAMEPAD to RETRY', {
        fontFamily: 'monospace', fontSize: '20px', color: '#ffffff',
      }).setOrigin(0.5);
    this.tweens.add({
      targets: prompt, alpha: 0.2, duration: 600, yoyo: true, repeat: -1,
    });

    this.input.keyboard.once('keydown-R', () => this.retry());
    this.input.once('pointerdown', () => this.retry());
    // Gamepad listener delayed 300 ms — at the moment of game-over a button
    // (e.g. A while firing) might still be held, and we don't want that
    // single press to also trigger an instant retry.
    this.time.delayedCall(300, () => {
      if (this.input.gamepad) {
        this.input.gamepad.once('down', () => this.retry());
      }
    });
  }

  retry() {
    this.scene.start('GameScene');
    this.scene.launch('HUDScene');
  }
}
