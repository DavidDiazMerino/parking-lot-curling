import type { Modifier, Obstacle, Track } from './types';

/** Lane is 600cm wide, 2000cm long. Launch zone is at the bottom. */
export const LANE_WIDTH = 600;
export const LANE_LENGTH = 2000;
export const LAUNCH_POS = { x: LANE_WIDTH / 2, y: LANE_LENGTH - 120 };

export const TRACKS: Track[] = [
  {
    id: 'frozen-parking',
    name: 'The Frozen Parking Lot',
    tagline: 'Overnight frost. Zero mercy. The lines are decorative now.',
    friction: 0.55,
    wind: 0,
    width: LANE_WIDTH,
    length: LANE_LENGTH,
    target: { x: 300, y: 320, radius: 110 },
    obstacles: [
      { kind: 'ice', x: 300, y: 1100, radius: 160, power: 0.5, label: 'Black ice patch' },
      { kind: 'cone', x: 150, y: 700, radius: 35, power: 1, label: 'Traffic cone' },
    ],
    theme: {
      floor: 0x222b38,
      floorLight: 0x31404f,
      line: 0xd8d3c2,
      edgeA: 0xb8452c,
      edgeB: 0xe8e2d0,
      indoor: false,
      decor: 'frost',
    },
  },
  {
    id: 'mopped-aisle',
    name: 'Aisle 7, Freshly Mopped',
    tagline: 'The janitor left the yellow sign. Nobody read it.',
    friction: 0.7,
    wind: 0,
    width: LANE_WIDTH,
    length: LANE_LENGTH,
    target: { x: 300, y: 300, radius: 100 },
    obstacles: [
      { kind: 'puddle', x: 380, y: 1250, radius: 130, power: 0.7, label: 'Suspicious mop water' },
      { kind: 'magnet', x: 140, y: 850, radius: 150, power: 60, label: '3-for-2 offer shelf' },
    ],
    theme: {
      floor: 0x31343b,
      floorLight: 0x3c4048,
      line: 0x51565f,
      edgeA: 0x5a4632,
      edgeB: 0x6b5540,
      indoor: true,
      decor: 'sheen',
    },
  },
  {
    id: 'windy-lot',
    name: 'The Crosswind Superstore Lot',
    tagline: 'The wind has chosen a team, and it is not yours.',
    friction: 0.95,
    wind: 45,
    width: LANE_WIDTH,
    length: LANE_LENGTH,
    target: { x: 300, y: 340, radius: 110 },
    obstacles: [
      { kind: 'cone', x: 430, y: 900, radius: 35, power: 1, label: 'Traffic cone' },
      { kind: 'bump', x: 260, y: 1400, radius: 90, power: 25, label: 'Speed bump' },
    ],
    theme: {
      floor: 0x23262e,
      floorLight: 0x2b2f39,
      line: 0xd8d3c2,
      edgeA: 0xb8452c,
      edgeB: 0xe8e2d0,
      indoor: false,
      decor: 'leaves',
    },
  },
  {
    id: 'loading-dock',
    name: 'The Loading Dock of Destiny',
    tagline: 'Potholes with seniority. A forklift watches silently.',
    friction: 1.15,
    wind: -20,
    width: LANE_WIDTH,
    length: LANE_LENGTH,
    target: { x: 300, y: 300, radius: 120 },
    obstacles: [
      { kind: 'bump', x: 340, y: 1150, radius: 100, power: 35, label: 'Ancestral pothole' },
      { kind: 'bump', x: 180, y: 800, radius: 80, power: 30, label: 'Pallet debris' },
      { kind: 'puddle', x: 300, y: 550, radius: 90, power: 0.6, label: 'Oil sheen' },
    ],
    theme: {
      floor: 0x1d1f24,
      floorLight: 0x272a30,
      line: 0x9a948a,
      edgeA: 0xd9a521,
      edgeB: 0x22201a,
      indoor: false,
      decor: 'grime',
    },
  },
  {
    id: 'mall-slope',
    name: 'The Mall Ramp Runoff',
    tagline: 'A gentle slope. A cruel target. Escalator out of order since 2019.',
    friction: 0.8,
    wind: 15,
    width: LANE_WIDTH,
    length: LANE_LENGTH,
    target: { x: 300, y: 360, radius: 95 },
    obstacles: [
      { kind: 'magnet', x: 460, y: 1050, radius: 140, power: 55, label: 'Free sample stand' },
      { kind: 'cone', x: 250, y: 620, radius: 35, power: 1, label: 'Wet floor sign' },
    ],
    theme: {
      floor: 0x2d2b35,
      floorLight: 0x3a3745,
      line: 0xcfc8e0,
      edgeA: 0x8a8578,
      edgeB: 0xa39d8e,
      indoor: true,
      decor: 'mallshine',
    },
  },
  {
    id: 'checkout-line',
    name: 'The Abandoned Checkout Line',
    tagline: 'Register 4 is closed. Register 4 has always been closed.',
    friction: 1.0,
    wind: 0,
    width: LANE_WIDTH,
    length: LANE_LENGTH,
    target: { x: 300, y: 280, radius: 100 },
    obstacles: [
      { kind: 'puddle', x: 220, y: 1300, radius: 110, power: 0.65, label: 'Yogurt spill' },
      { kind: 'cone', x: 360, y: 950, radius: 35, power: 1, label: 'Basket stack' },
      { kind: 'ice', x: 300, y: 600, radius: 100, power: 0.45, label: 'Frozen-goods leak' },
    ],
    theme: {
      floor: 0x2c3036,
      floorLight: 0x373b42,
      line: 0x4d525b,
      edgeA: 0x3f5668,
      edgeB: 0x2e4152,
      indoor: true,
      decor: 'checkout',
    },
  },
  {
    id: 'hail-lot',
    name: 'The Post-Hailstorm Lot',
    tagline: 'The sky threw ice at everyone and left. Classic sky.',
    friction: 0.85,
    wind: -35,
    width: LANE_WIDTH,
    length: LANE_LENGTH,
    target: { x: 300, y: 330, radius: 105 },
    obstacles: [
      { kind: 'ice', x: 200, y: 1000, radius: 130, power: 0.5, label: 'Hail drift' },
      { kind: 'bump', x: 400, y: 1350, radius: 85, power: 28, label: 'Dented drain cover' },
    ],
    theme: {
      floor: 0x262931,
      floorLight: 0x333844,
      line: 0xd8d3c2,
      edgeA: 0xb8452c,
      edgeB: 0xe8e2d0,
      indoor: false,
      decor: 'hail',
    },
  },
];

export const MODIFIERS: Modifier[] = [
  {
    id: 'locked-wheel',
    name: 'Locked Left Wheel',
    emoji: '🔒',
    description: 'The left front wheel refuses to participate. Carts pull hard left.',
    effect: { driftAdd: -0.35, frictionMult: 1.1 },
  },
  {
    id: 'excuse-me-lady',
    name: 'The "Excuse Me" Lady',
    emoji: '👵',
    description: 'A polite lady crosses mid-lane. Physics must apologize.',
    effect: {
      extraObstacle: {
        kind: 'cone',
        radius: 50,
        power: 1,
        label: 'The Excuse Me Lady',
        xFrac: 0.45,
        yFrac: 0.5,
      },
    },
  },
  {
    id: 'yogurt-puddle',
    name: 'Yogurt Spill, Aisle-Wide',
    emoji: '🥛',
    description: 'Strawberry. Slippery. Somehow already expired.',
    effect: {
      extraObstacle: {
        kind: 'puddle',
        radius: 150,
        power: 0.7,
        label: 'Aisle-wide yogurt',
        xFrac: 0.5,
        yFrac: 0.62,
      },
    },
  },
  {
    id: 'tailwind',
    name: 'Suspicious Tailwind',
    emoji: '💨',
    description: 'The automatic doors are stuck open. Everything slides further.',
    effect: { frictionMult: 0.8 },
  },
  {
    id: 'kid-on-scooter',
    name: 'Kid on a Scooter',
    emoji: '🛴',
    description: 'He has a scooter, no fear, and a magnetic attraction to trajectories.',
    effect: { chaosAdd: 0.35 },
  },
  {
    id: 'magnet-offer',
    name: 'Irresistible 3-for-2',
    emoji: '🧲',
    description: 'A deal so good it exerts measurable gravitational pull.',
    effect: {
      extraObstacle: {
        kind: 'magnet',
        radius: 170,
        power: 70,
        label: 'Irresistible 3-for-2',
        xFrac: 0.25,
        yFrac: 0.45,
      },
    },
  },
];

export const getTrack = (id: string): Track =>
  TRACKS.find((t) => t.id === id) ?? (TRACKS[0] as Track);

export const getModifier = (id: string | undefined): Modifier | undefined =>
  MODIFIERS.find((m) => m.id === id);

export const getTrackForDay = (absoluteDay: number): Track =>
  TRACKS[((absoluteDay % TRACKS.length) + TRACKS.length) % TRACKS.length] as Track;

/** Returns a copy of the track with a modifier's effects baked in. */
export const applyModifier = (track: Track, modifier: Modifier | undefined): Track => {
  if (!modifier) return track;
  const obstacles: Obstacle[] = [...track.obstacles];
  const extra = modifier.effect.extraObstacle;
  if (extra) {
    const { xFrac, yFrac, ...rest } = extra;
    obstacles.push({ ...rest, x: xFrac * track.width, y: yFrac * track.length });
  }
  return {
    ...track,
    friction: track.friction * (modifier.effect.frictionMult ?? 1),
    wind: track.wind + (modifier.effect.windAdd ?? 0),
    obstacles,
  };
};
