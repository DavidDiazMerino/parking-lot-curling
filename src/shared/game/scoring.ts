import type { ShotEvent } from './types';

export const BULLSEYE_RADIUS = 25; // cm

export type ScoreBreakdown = {
  score: number;
  inHouse: boolean;
  bullseye: boolean;
};

export const scoreShot = (
  distanceToTarget: number,
  targetRadius: number,
  events: ShotEvent[]
): ScoreBreakdown => {
  const bullseye = distanceToTarget <= BULLSEYE_RADIUS;
  const inHouse = distanceToTarget <= targetRadius;

  // 0 points lands around 4m out — far misses hurt, but most shots score something.
  let score = Math.max(0, Math.round(1000 - distanceToTarget * 2.5));
  if (inHouse) score += 150;
  if (bullseye) score += 350;

  // Style points: surviving chaos with a good shot deserves respect.
  const chaosSurvived = events.filter((e) => e.kind === 'chaos' || e.kind === 'obstacle').length;
  if (inHouse && chaosSurvived > 0) score += chaosSurvived * 25;

  return { score, inHouse, bullseye };
};
