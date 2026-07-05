import * as Phaser from 'phaser';
import { loadSounds } from '../audio';
import { fetchInit } from '../net';
import { setSession } from '../state';
import { COLORS, VIEW_H, VIEW_W, bodyStyle, titleStyle } from '../ui';

export class Preloader extends Phaser.Scene {
  constructor() {
    super('Preloader');
  }

  preload() {
    loadSounds(this);
    // AI-drawn art, with procedural fallbacks if any file is missing.
    this.load.image('cart_img', 'assets/img/cart.png');
    this.load.image('stadium', 'assets/img/stadium.png');
    for (const prop of ['cone', 'promo', 'pothole', 'puddle', 'ice']) {
      this.load.image(`prop_${prop}`, `assets/img/${prop}.png`);
    }
    // A missing asset must not block the game.
    this.load.on('loaderror', (file: { key: string }) => {
      console.warn(`asset failed to load: ${file.key}`);
    });
  }

  create() {
    this.cameras.main.setBackgroundColor(COLORS.asphalt);
    this.add.text(VIEW_W / 2, VIEW_H / 2 - 80, '🛒', { fontSize: '72px' }).setOrigin(0.5);
    this.add
      .text(VIEW_W / 2, VIEW_H / 2 + 10, 'PARKING LOT CURLING', titleStyle(28))
      .setOrigin(0.5);
    const status = this.add
      .text(VIEW_W / 2, VIEW_H / 2 + 60, 'Connecting to the stadium…', bodyStyle(16, COLORS.textDim))
      .setOrigin(0.5);

    this.makeCartTexture();
    this.makeParticleTextures();

    void fetchInit()
      .then((init) => {
        setSession({ init });
        this.scene.start('Match');
      })
      .catch(() => {
        status.setText('The stadium is closed. Try again later.');
      });
  }

  private makeParticleTextures() {
    const spark = this.add.graphics();
    spark.fillStyle(0xffffff, 1);
    spark.fillCircle(4, 4, 4);
    spark.generateTexture('spark', 8, 8);
    spark.destroy();

    const confetti = this.add.graphics();
    confetti.fillStyle(0xffffff, 1);
    confetti.fillRect(0, 0, 10, 5);
    confetti.generateTexture('confetti', 10, 5);
    confetti.destroy();

    const skid = this.add.graphics();
    skid.fillStyle(0x000000, 1);
    skid.fillCircle(3, 3, 3);
    skid.generateTexture('skid', 6, 6);
    skid.destroy();
  }

  /** Top-down shopping cart, drawn programmatically. Points up. */
  private makeCartTexture() {
    const g = this.add.graphics();
    const W = 64;
    const H = 96;

    // wheels
    g.fillStyle(0x111111, 1);
    g.fillRoundedRect(6, 10, 10, 16, 4);
    g.fillRoundedRect(W - 16, 10, 10, 16, 4);
    g.fillRoundedRect(6, H - 34, 10, 16, 4);
    g.fillRoundedRect(W - 16, H - 34, 10, 16, 4);

    // basket (slightly narrower at the front/top)
    g.fillStyle(0x8f98a8, 1);
    g.fillRoundedRect(10, 6, W - 20, H - 26, 6);
    g.lineStyle(3, 0xc8cfdb, 1);
    g.strokeRoundedRect(10, 6, W - 20, H - 26, 6);

    // basket grid
    g.lineStyle(2, 0x6b7383, 1);
    for (let i = 1; i < 4; i++) {
      const x = 10 + ((W - 20) / 4) * i;
      g.lineBetween(x, 10, x, H - 24);
    }
    for (let j = 1; j < 5; j++) {
      const y = 6 + ((H - 26) / 5) * j;
      g.lineBetween(13, y, W - 13, y);
    }

    // child seat flap near the handle
    g.fillStyle(0xb0392a, 1);
    g.fillRoundedRect(16, H - 38, W - 32, 14, 3);

    // handle bar
    g.lineStyle(6, 0xd23b2c, 1);
    g.lineBetween(8, H - 8, W - 8, H - 8);
    g.lineStyle(4, 0x333333, 1);
    g.lineBetween(10, H - 20, 10, H - 8);
    g.lineBetween(W - 10, H - 20, W - 10, H - 8);

    g.generateTexture('cart', W, H);
    g.destroy();
  }
}
