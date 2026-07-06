import { createRng } from './rng';
import { TEAMS, getTeam } from './teams';
import type { BracketState, MatchPhase, MatchResult, ScheduledMatch, TeamDayScore } from './types';

/**
 * A season is a 7-day knockout: 4 quarterfinals, 2 semifinals, 1 final.
 * Seasons repeat forever so there is always a live match, whichever day the
 * judges (or the community) show up.
 */
export const SEASON_LENGTH = 7;
/** Absolute day 0 of season 0 (UTC). */
export const TOURNAMENT_EPOCH_UTC = Date.UTC(2026, 6, 4); // 2026-07-04

export const getAbsoluteDay = (nowMs: number): number =>
  Math.max(0, Math.floor((nowMs - TOURNAMENT_EPOCH_UTC) / 86400000));

export const getDayKey = (nowMs: number): string => {
  const d = new Date(nowMs);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${d.getUTCFullYear()}${mm}${dd}`;
};

const PHASES: { phase: MatchPhase; label: string }[] = [
  { phase: 'quarterfinal', label: 'Quarterfinal 1' },
  { phase: 'quarterfinal', label: 'Quarterfinal 2' },
  { phase: 'quarterfinal', label: 'Quarterfinal 3' },
  { phase: 'quarterfinal', label: 'Quarterfinal 4' },
  { phase: 'semifinal', label: 'Semifinal 1' },
  { phase: 'semifinal', label: 'Semifinal 2' },
  { phase: 'final', label: 'THE GRAND FINAL' },
];

/** Shuffle the 8 teams deterministically per season. */
const seasonSeeding = (season: number): string[] => {
  const rng = createRng(`season-${season}-seeding`);
  const ids = TEAMS.map((t) => t.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [ids[i], ids[j]] = [ids[j] as string, ids[i] as string];
  }
  return ids;
};

/**
 * Synthesized (fixture) result for a past day with no real community data.
 * Deterministic per season+day so every client agrees on history.
 */
const simulatedDayScore = (season: number, dayIndex: number, teamId: string): TeamDayScore => {
  const rng = createRng(`season-${season}-day-${dayIndex}-${teamId}`);
  const shots = 12 + rng.int(80);
  const avg = 380 + rng.int(520);
  return { teamId, totalScore: avg * shots, shots };
};

const winnerOf = (a: TeamDayScore, b: TeamDayScore): string => {
  const avgA = a.shots > 0 ? a.totalScore / a.shots : 0;
  const avgB = b.shots > 0 ? b.totalScore / b.shots : 0;
  if (avgA === avgB) return a.teamId < b.teamId ? a.teamId : b.teamId;
  return avgA > avgB ? a.teamId : b.teamId;
};

export type RealDayScores = Record<number, { a: TeamDayScore; b: TeamDayScore } | undefined>;

/**
 * Compute the full bracket for a season up to `dayIndex` (0-6).
 * `real` carries any genuine community scores keyed by dayIndex; fixture data
 * fills the gaps so the bracket always renders.
 */
export const getBracket = (
  absoluteDay: number,
  real: RealDayScores = {}
): BracketState => {
  const season = Math.floor(absoluteDay / SEASON_LENGTH);
  const dayIndex = absoluteDay % SEASON_LENGTH;
  const seeds = seasonSeeding(season);

  const matches: ScheduledMatch[] = [];
  const results: MatchResult[] = [];
  const winners: string[] = [];

  for (let d = 0; d < SEASON_LENGTH; d++) {
    const { phase, label } = PHASES[d]!;
    let teamAId: string;
    let teamBId: string;
    if (phase === 'quarterfinal') {
      teamAId = seeds[d * 2]!;
      teamBId = seeds[d * 2 + 1]!;
    } else if (phase === 'semifinal') {
      const s = d - 4;
      teamAId = winners[s * 2] ?? seeds[s * 4]!;
      teamBId = winners[s * 2 + 1] ?? seeds[s * 4 + 2]!;
    } else {
      teamAId = winners[4] ?? seeds[0]!;
      teamBId = winners[5] ?? seeds[4]!;
    }
    const match: ScheduledMatch = { dayIndex: d, phase, label, teamAId, teamBId };
    matches.push(match);

    if (d < dayIndex) {
      const realScores = real[d];
      const scoreA =
        realScores && realScores.a.shots > 0 ? realScores.a : simulatedDayScore(season, d, teamAId);
      const scoreB =
        realScores && realScores.b.shots > 0 ? realScores.b : simulatedDayScore(season, d, teamBId);
      const winnerId = winnerOf(scoreA, scoreB);
      winners[d] = winnerId;
      results.push({
        match,
        scoreA,
        scoreB,
        winnerId,
        simulated: !realScores || realScores.a.shots === 0 || realScores.b.shots === 0,
      });
    }
  }

  return {
    season,
    dayIndex,
    today: matches[dayIndex]!,
    past: results,
    upcoming: matches.slice(dayIndex + 1),
  };
};

/**
 * Resolve one specific day's match (e.g. yesterday's final to crown a
 * champion), using real community scores when available.
 */
export const getMatchResult = (
  absoluteDay: number,
  real?: { a: TeamDayScore; b: TeamDayScore }
): MatchResult => {
  const season = Math.floor(absoluteDay / SEASON_LENGTH);
  const dayIndex = absoluteDay % SEASON_LENGTH;
  const match = getBracket(absoluteDay).today;
  const scoreA =
    real && real.a.shots > 0 ? real.a : simulatedDayScore(season, dayIndex, match.teamAId);
  const scoreB =
    real && real.b.shots > 0 ? real.b : simulatedDayScore(season, dayIndex, match.teamBId);
  return {
    match,
    scoreA,
    scoreB,
    winnerId: winnerOf(scoreA, scoreB),
    simulated: !real || real.a.shots === 0 || real.b.shots === 0,
  };
};

export const describeMatch = (m: ScheduledMatch): string => {
  const a = getTeam(m.teamAId);
  const b = getTeam(m.teamBId);
  return `${a.flag} ${a.name} vs ${b.flag} ${b.name}`;
};
