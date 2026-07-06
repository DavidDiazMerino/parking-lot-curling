// World units are centimeters. The lane is vertical: carts launch from the
// bottom (high y) toward the target near the top (low y).

export type Vec2 = { x: number; y: number };

export type Cart = {
  id: string;
  name: string;
  emoji: string;
  flavor: string;
  /** kg-ish. Heavier = slower launch, but steadier. */
  weight: number;
  /** Lateral pull strength from that one cursed wheel. Sign = direction. */
  drift: number;
  /** Extra rolling friction multiplier (1 = neutral). */
  friction: number;
  /** 0..1 — how likely absurd events are and how hard they hit. */
  chaos: number;
};

export type ObstacleKind = 'puddle' | 'ice' | 'bump' | 'magnet' | 'cone';

export type Obstacle = {
  kind: ObstacleKind;
  x: number;
  y: number;
  radius: number;
  /** kind-specific strength */
  power: number;
  label: string;
};

export type TrackDecor = 'frost' | 'sheen' | 'leaves' | 'grime' | 'mallshine' | 'checkout' | 'hail';

export type TrackTheme = {
  /** Base floor color. */
  floor: number;
  /** Speckle/tile accent color. */
  floorLight: number;
  /** Lane line color. */
  line: number;
  /** Alternating edge stripe colors (curbs, shelves, hazard tape…). */
  edgeA: number;
  edgeB: number;
  /** Indoor tracks get tile grids and shelf edges instead of parking stalls. */
  indoor: boolean;
  decor: TrackDecor;
};

export type Track = {
  id: string;
  name: string;
  tagline: string;
  /** Base rolling friction (per-second velocity retention factor ~0.3-1.2). */
  friction: number;
  /** Constant lateral wind acceleration, cm/s^2. Sign = direction. */
  wind: number;
  width: number;
  length: number;
  target: { x: number; y: number; radius: number };
  obstacles: Obstacle[];
  theme: TrackTheme;
};

export type Modifier = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  /** Applied on top of the track before simulation. */
  effect: {
    frictionMult?: number;
    windAdd?: number;
    driftAdd?: number;
    chaosAdd?: number;
    extraObstacle?: Omit<Obstacle, 'x' | 'y'> & { xFrac: number; yFrac: number };
  };
};

export type ShotInput = {
  /** Degrees from straight up the lane. Negative = left. Clamped to ±45. */
  angleDeg: number;
  /** 0..100 */
  power: number;
  cartId: string;
  /** Deterministic seed material, e.g. `${postId}:${username}:${day}`. */
  seedKey: string;
  modifierId?: string;
};

export type ShotEvent = {
  /** Seconds since launch. */
  t: number;
  text: string;
  kind: 'drift' | 'obstacle' | 'chaos' | 'wall' | 'stop';
  at: Vec2;
};

export type TrajectoryPoint = {
  t: number;
  x: number;
  y: number;
  /** Heading in degrees, for sprite rotation. */
  heading: number;
  speed: number;
};

export type ShotResult = {
  finalX: number;
  finalY: number;
  distanceToTarget: number;
  score: number;
  inHouse: boolean;
  bullseye: boolean;
  events: ShotEvent[];
  trajectory: TrajectoryPoint[];
  durationSec: number;
};

export type Team = {
  id: string;
  name: string;
  flag: string;
  cartId: string;
  chant: string;
};

export type MatchPhase = 'quarterfinal' | 'semifinal' | 'final';

export type ScheduledMatch = {
  dayIndex: number;
  phase: MatchPhase;
  label: string;
  teamAId: string;
  teamBId: string;
};

export type TeamDayScore = {
  teamId: string;
  totalScore: number;
  shots: number;
};

export type MatchResult = {
  match: ScheduledMatch;
  scoreA: TeamDayScore;
  scoreB: TeamDayScore;
  winnerId: string;
  /** true when synthesized from fixtures rather than real community play */
  simulated: boolean;
};

export type BracketState = {
  season: number;
  dayIndex: number;
  today: ScheduledMatch;
  past: MatchResult[];
  upcoming: ScheduledMatch[];
};
