import * as Phaser from 'phaser';

export const VIEW_W = 480;
export const VIEW_H = 854;

/** Night-game-at-the-supermarket palette. */
export const COLORS = {
  asphalt: 0x23262e,
  asphaltLight: 0x2b2f39,
  line: 0xd8d3c2,
  curb: 0xb8452c,
  curbAlt: 0xe8e2d0,
  sodium: 0xffa62b,
  sodiumDark: 0xcc7a00,
  ringRed: 0xd7402b,
  ringWhite: 0xece7da,
  ringBlue: 0x2c5f8a,
  panel: 0x14161c,
  panelLine: 0x3a3f4d,
  textMain: '#f4efe2',
  textDim: '#9aa0ae',
  accent: '#ffa62b',
  good: '#7bd88f',
  bad: '#ff6b5e',
} as const;

export const FONT = 'Verdana, Geneva, sans-serif';

export const titleStyle = (size: number): Phaser.Types.GameObjects.Text.TextStyle => ({
  fontFamily: FONT,
  fontSize: `${size}px`,
  fontStyle: 'bold',
  color: COLORS.textMain,
  align: 'center',
});

export const bodyStyle = (
  size: number,
  color: string = COLORS.textMain
): Phaser.Types.GameObjects.Text.TextStyle => ({
  fontFamily: FONT,
  fontSize: `${size}px`,
  color,
  align: 'center',
  wordWrap: { width: VIEW_W - 60 },
});

export type Button = {
  container: Phaser.GameObjects.Container;
  setEnabled: (on: boolean) => void;
  setLabel: (label: string) => void;
};

export const makeButton = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  onClick: () => void,
  opts: { fill?: number; textSize?: number; textColor?: string; fixed?: boolean } = {}
): Button => {
  const fill = opts.fill ?? COLORS.sodium;
  const bg = scene.add.rectangle(0, 0, width, height, fill, 1).setStrokeStyle(3, 0x000000, 0.35);
  // In camera-scrolled scenes a fixed (HUD) button needs scrollFactor 0 on the
  // interactive child too — input hit-testing reads the child's own factor.
  if (opts.fixed) bg.setScrollFactor(0);
  const txt = scene.add
    .text(0, 0, label, {
      fontFamily: FONT,
      fontSize: `${opts.textSize ?? 20}px`,
      fontStyle: 'bold',
      color: opts.textColor ?? '#191308',
      align: 'center',
      wordWrap: { width: width - 20 },
    })
    .setOrigin(0.5);
  const container = scene.add.container(x, y, [bg, txt]);
  container.setSize(width, height);

  let enabled = true;
  bg.setInteractive({ useHandCursor: true });
  bg.on('pointerover', () => enabled && bg.setScale(1.03));
  bg.on('pointerout', () => bg.setScale(1));
  bg.on('pointerdown', () => enabled && bg.setScale(0.97));
  bg.on('pointerup', () => {
    if (!enabled) return;
    bg.setScale(1);
    try {
      if (scene.cache.audio.exists('click')) scene.sound.play('click', { volume: 0.35, detune: 200 });
    } catch {
      // silent button is still a button
    }
    onClick();
  });

  return {
    container,
    setEnabled: (on: boolean) => {
      enabled = on;
      bg.setAlpha(on ? 1 : 0.45);
      txt.setAlpha(on ? 1 : 0.6);
    },
    setLabel: (l: string) => txt.setText(l),
  };
};

export const makePanel = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number
): Phaser.GameObjects.Rectangle =>
  scene.add
    .rectangle(x, y, width, height, COLORS.panel, 0.92)
    .setStrokeStyle(2, COLORS.panelLine, 1);

export const fmtAvg = (avg: number): string => (avg > 0 ? String(avg) : '—');
