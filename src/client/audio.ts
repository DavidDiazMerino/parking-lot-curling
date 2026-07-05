import * as Phaser from 'phaser';

/**
 * SFX: Kenney "Impact Sounds" (CC0, kenney.nl) + crowd cheer by Gregor Quendel
 * (CC-BY 4.0, opengameart.org). Attribution kept in README.
 */
const MANIFEST: Record<string, string> = {
  launch: 'assets/sounds/launch.ogg',
  hit_metal_0: 'assets/sounds/hit_metal_0.ogg',
  hit_metal_1: 'assets/sounds/hit_metal_1.ogg',
  hit_metal_2: 'assets/sounds/hit_metal_2.ogg',
  hit_wood: 'assets/sounds/hit_wood.ogg',
  splash: 'assets/sounds/splash.ogg',
  bell: 'assets/sounds/bell.ogg',
  click: 'assets/sounds/click.ogg',
  rattle_0: 'assets/sounds/rattle_0.ogg',
  rattle_1: 'assets/sounds/rattle_1.ogg',
  cheer: 'assets/sounds/cheer.mp3',
  crowd_soft: 'assets/sounds/crowd_soft.mp3',
};

export const loadSounds = (scene: Phaser.Scene): void => {
  for (const [key, path] of Object.entries(MANIFEST)) {
    scene.load.audio(key, [path]);
  }
};

/** Play defensively: a missing/blocked sound must never break the game. */
export const sfx = (
  scene: Phaser.Scene,
  key: string,
  opts: { volume?: number; detune?: number; rate?: number } = {}
): void => {
  try {
    if (!scene.cache.audio.exists(key)) return;
    scene.sound.play(key, { volume: opts.volume ?? 0.5, detune: opts.detune ?? 0, rate: opts.rate ?? 1 });
  } catch {
    // audio locked or unavailable — stay silent
  }
};

/** Map a shot event to its sound. */
export const eventSfx = (scene: Phaser.Scene, kind: string, text: string, counter: number): void => {
  if (kind === 'wall') {
    sfx(scene, `hit_metal_${counter % 3}`, { volume: 0.55, detune: -100 + (counter % 3) * 120 });
  } else if (kind === 'chaos') {
    sfx(scene, 'bell', { volume: 0.3, detune: 300 });
  } else if (text.startsWith('Splashes')) {
    sfx(scene, 'splash', { volume: 0.6, detune: -300 });
  } else if (text.startsWith('Rattles')) {
    sfx(scene, 'hit_wood', { volume: 0.6 });
  } else if (text.startsWith('Bounces')) {
    sfx(scene, `hit_metal_${counter % 3}`, { volume: 0.6, detune: 150 });
  } else if (text.startsWith('Feels')) {
    sfx(scene, 'click', { volume: 0.4, detune: -400 });
  } else if (text.startsWith('Glides')) {
    sfx(scene, 'splash', { volume: 0.25, detune: 600, rate: 1.4 });
  }
};
