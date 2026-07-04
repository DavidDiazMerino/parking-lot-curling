import { describe, expect, it } from 'vitest';
import { simulateShot } from './physics';
import { getTrackForDay, TRACKS, MODIFIERS, applyModifier, getModifier } from './tracks';
import { CARTS } from './carts';
import { getBracket, getAbsoluteDay, getDayKey, TOURNAMENT_EPOCH_UTC } from './tournament';
import { scoreShot } from './scoring';
import { narrateShot } from './narrative';
import type { ShotInput, Track } from './types';

const baseInput: ShotInput = {
  angleDeg: 0,
  power: 60,
  cartId: 'premium',
  seedKey: 'post1:alice:20260706',
};

const track = (): Track => TRACKS[0] as Track;

describe('simulateShot', () => {
  it('is deterministic for identical inputs', () => {
    const a = simulateShot(baseInput, track());
    const b = simulateShot(baseInput, track());
    expect(a).toEqual(b);
  });

  it('changes with the seed', () => {
    const a = simulateShot(baseInput, track());
    const b = simulateShot({ ...baseInput, seedKey: 'post1:bob:20260706' }, track());
    // Different users can get different chaos; final position rarely identical.
    expect(a.finalX !== b.finalX || a.finalY !== b.finalY || a.events.length !== b.events.length).toBe(
      true
    );
  });

  it('travels further with more power', () => {
    const soft = simulateShot({ ...baseInput, power: 25 }, track());
    const hard = simulateShot({ ...baseInput, power: 75 }, track());
    expect(hard.finalY).toBeLessThan(soft.finalY);
  });

  it('stays inside the lane', () => {
    for (const cart of CARTS) {
      for (const power of [20, 50, 80, 100]) {
        const r = simulateShot(
          { ...baseInput, cartId: cart.id, power, angleDeg: 30 },
          track()
        );
        expect(r.finalX).toBeGreaterThanOrEqual(0);
        expect(r.finalX).toBeLessThanOrEqual(track().width);
        expect(r.finalY).toBeGreaterThanOrEqual(0);
        expect(r.finalY).toBeLessThanOrEqual(track().length);
        expect(r.durationSec).toBeLessThan(14);
        expect(r.trajectory.length).toBeGreaterThan(2);
      }
    }
  });

  it('a sensible shot can reach the house on every track', () => {
    // For each track there should exist at least one (angle, power) combo
    // with the premium cart that lands in the house — i.e. the game is winnable.
    for (const tr of TRACKS) {
      let best = Infinity;
      for (let power = 30; power <= 100; power += 2) {
        for (let angle = -12; angle <= 12; angle += 2) {
          const r = simulateShot(
            { ...baseInput, power, angleDeg: angle },
            tr
          );
          best = Math.min(best, r.distanceToTarget);
        }
      }
      expect(best, `track ${tr.id} best distance`).toBeLessThan(tr.target.radius);
    }
  });

  it('applies modifiers', () => {
    // Low power so neither shot reaches the far barrier.
    const plain = simulateShot({ ...baseInput, power: 35 }, track());
    const modified = simulateShot({ ...baseInput, power: 35, modifierId: 'tailwind' }, track());
    // Tailwind lowers friction, so the cart should travel further.
    expect(modified.finalY).toBeLessThan(plain.finalY);
    // And the effect is baked into the track copy, not the original.
    const t = applyModifier(track(), getModifier('tailwind'));
    expect(t.friction).toBeLessThan(track().friction);
    expect(track().friction).toBe((TRACKS[0] as Track).friction);
  });
});

describe('scoring', () => {
  it('gives 1000+ for a bullseye', () => {
    const s = scoreShot(5, 100, []);
    expect(s.bullseye).toBe(true);
    expect(s.score).toBeGreaterThan(1000);
  });
  it('gives 0 for a disaster', () => {
    const s = scoreShot(900, 100, []);
    expect(s.score).toBe(0);
    expect(s.inHouse).toBe(false);
  });
  it('is monotonic in distance', () => {
    const near = scoreShot(50, 100, []);
    const far = scoreShot(150, 100, []);
    expect(near.score).toBeGreaterThan(far.score);
  });
});

describe('tournament', () => {
  it('produces a consistent 7-day season', () => {
    const b = getBracket(6);
    expect(b.dayIndex).toBe(6);
    expect(b.today.phase).toBe('final');
    expect(b.past.length).toBe(6);
    // Finalists must be semifinal winners.
    const semiWinners = b.past.filter((r) => r.match.phase === 'semifinal').map((r) => r.winnerId);
    expect(semiWinners).toContain(b.today.teamAId);
    expect(semiWinners).toContain(b.today.teamBId);
  });

  it('is deterministic', () => {
    expect(getBracket(10)).toEqual(getBracket(10));
  });

  it('respects real community scores over fixtures', () => {
    const plain = getBracket(1);
    const qf1 = plain.past[0]!;
    const loserId = qf1.winnerId === qf1.match.teamAId ? qf1.match.teamBId : qf1.match.teamAId;
    const real = {
      0: {
        a: { teamId: qf1.match.teamAId, totalScore: qf1.match.teamAId === loserId ? 100 : 99999, shots: 10 },
        b: { teamId: qf1.match.teamBId, totalScore: qf1.match.teamBId === loserId ? 100 : 99999, shots: 10 },
      },
    };
    const withReal = getBracket(1, real);
    expect(withReal.past[0]!.simulated).toBe(false);
    expect(withReal.past[0]!.winnerId).not.toBe(loserId);
  });

  it('derives day helpers correctly', () => {
    expect(getAbsoluteDay(TOURNAMENT_EPOCH_UTC)).toBe(0);
    expect(getAbsoluteDay(TOURNAMENT_EPOCH_UTC + 86400000 * 3)).toBe(3);
    expect(getDayKey(Date.UTC(2026, 6, 6, 12))).toBe('20260706');
  });
});

describe('narrative', () => {
  it('always returns copy', () => {
    for (const power of [20, 60, 100]) {
      const r = simulateShot({ ...baseInput, power }, track());
      const text = narrateShot(r, 'esp', baseInput.seedKey);
      expect(text.length).toBeGreaterThan(10);
    }
  });
});

describe('modifiers', () => {
  it('every modifier applies cleanly', () => {
    for (const m of MODIFIERS) {
      const t = applyModifier(track(), getModifier(m.id));
      expect(t.friction).toBeGreaterThan(0);
      const r = simulateShot({ ...baseInput, modifierId: m.id }, track());
      expect(r.score).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('daily track rotation', () => {
  it('cycles through all tracks', () => {
    const seen = new Set<string>();
    for (let d = 0; d < TRACKS.length; d++) seen.add(getTrackForDay(d).id);
    expect(seen.size).toBe(TRACKS.length);
  });
});
