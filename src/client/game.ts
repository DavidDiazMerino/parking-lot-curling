import * as Phaser from 'phaser';
import { BracketScene } from './scenes/BracketScene';
import { MatchScene } from './scenes/MatchScene';
import { Preloader } from './scenes/Preloader';
import { ResultScene } from './scenes/ResultScene';
import { ShotScene } from './scenes/ShotScene';
import { COLORS, VIEW_H, VIEW_W } from './ui';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: COLORS.panel,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: VIEW_W,
    height: VIEW_H,
  },
  scene: [Preloader, MatchScene, ShotScene, ResultScene, BracketScene],
};

declare global {
  // Debug handle + double-boot guard (the Devvit wrapper can evaluate the
  // entry more than once).
  interface Window {
    __plcGame?: Phaser.Game;
  }
}

const boot = () => {
  if (window.__plcGame) return;
  window.__plcGame = new Phaser.Game(config);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
