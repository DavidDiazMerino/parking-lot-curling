import { redis } from '@devvit/web/server';
import type { LeaderboardEntry, PlayerShotRecord, TeamTotals, VoteState } from '../../shared/api';
import { MODIFIERS, getBracket, getModifier } from '../../shared/game';
import type { BracketState, Modifier, TeamDayScore } from '../../shared/game';

const key = (postId: string, absDay: number, suffix: string): string =>
  `plc:${postId}:d${absDay}:${suffix}`;

export const getShotRecord = async (
  postId: string,
  absDay: number,
  username: string
): Promise<PlayerShotRecord | undefined> => {
  const raw = await redis.get(key(postId, absDay, `shot:${username}`));
  return raw ? (JSON.parse(raw) as PlayerShotRecord) : undefined;
};

export const saveShot = async (
  postId: string,
  absDay: number,
  username: string,
  record: PlayerShotRecord
): Promise<void> => {
  await redis.set(key(postId, absDay, `shot:${username}`), JSON.stringify(record));
  await redis.zAdd(key(postId, absDay, 'lb'), {
    member: `${username}|${record.teamId}`,
    score: record.result.score,
  });
  await redis.hIncrBy(key(postId, absDay, 'teams'), `${record.teamId}:total`, record.result.score);
  await redis.hIncrBy(key(postId, absDay, 'teams'), `${record.teamId}:shots`, 1);
};

export const getLeaderboard = async (
  postId: string,
  absDay: number,
  limit = 10
): Promise<LeaderboardEntry[]> => {
  const entries = await redis.zRange(key(postId, absDay, 'lb'), 0, limit - 1, {
    by: 'rank',
    reverse: true,
  });
  return entries.map((e) => {
    const sep = e.member.lastIndexOf('|');
    return {
      username: sep >= 0 ? e.member.slice(0, sep) : e.member,
      teamId: sep >= 0 ? e.member.slice(sep + 1) : 'esp',
      score: e.score,
    };
  });
};

export const getTeamDayScore = async (
  postId: string,
  absDay: number,
  teamId: string
): Promise<TeamDayScore> => {
  const h = await redis.hGetAll(key(postId, absDay, 'teams'));
  return {
    teamId,
    totalScore: Number(h?.[`${teamId}:total`] ?? 0),
    shots: Number(h?.[`${teamId}:shots`] ?? 0),
  };
};

export const toTotals = (s: TeamDayScore): TeamTotals => ({
  teamId: s.teamId,
  totalScore: s.totalScore,
  shots: s.shots,
  average: s.shots > 0 ? Math.round(s.totalScore / s.shots) : 0,
});

export const getVotes = async (
  postId: string,
  absDay: number,
  username: string
): Promise<VoteState> => {
  const [countsRaw, yourVote] = await Promise.all([
    redis.hGetAll(key(postId, absDay, 'votes')),
    redis.get(key(postId, absDay, `vote:${username}`)),
  ]);
  const counts: Record<string, number> = {};
  for (const m of MODIFIERS) counts[m.id] = Number(countsRaw?.[m.id] ?? 0);
  return { counts, ...(yourVote ? { yourVote } : {}) };
};

export const castVote = async (
  postId: string,
  absDay: number,
  username: string,
  modifierId: string
): Promise<boolean> => {
  const voteKey = key(postId, absDay, `vote:${username}`);
  const existing = await redis.get(voteKey);
  if (existing) return false;
  await redis.set(voteKey, modifierId);
  await redis.hIncrBy(key(postId, absDay, 'votes'), modifierId, 1);
  return true;
};

type StreakRecord = { lastDay: number; count: number };

/** Current streak without modifying it (0 if broken). */
export const getStreak = async (username: string, absDay: number): Promise<number> => {
  const raw = await redis.get(`plc:streak:${username}`);
  if (!raw) return 0;
  const s = JSON.parse(raw) as StreakRecord;
  return s.lastDay === absDay || s.lastDay === absDay - 1 ? s.count : 0;
};

/** Register today's play and return the updated streak. */
export const bumpStreak = async (username: string, absDay: number): Promise<number> => {
  const key = `plc:streak:${username}`;
  const raw = await redis.get(key);
  let next: StreakRecord = { lastDay: absDay, count: 1 };
  if (raw) {
    const s = JSON.parse(raw) as StreakRecord;
    if (s.lastDay === absDay) next = s;
    else if (s.lastDay === absDay - 1) next = { lastDay: absDay, count: s.count + 1 };
  }
  await redis.set(key, JSON.stringify(next));
  return next.count;
};

/** Today's modifier = winner of yesterday's community vote (if any votes). */
export const getActiveModifier = async (
  postId: string,
  absDay: number
): Promise<Modifier | undefined> => {
  if (absDay <= 0) return undefined;
  const countsRaw = await redis.hGetAll(key(postId, absDay - 1, 'votes'));
  if (!countsRaw) return undefined;
  let best: { id: string; count: number } | undefined;
  for (const m of MODIFIERS) {
    const count = Number(countsRaw[m.id] ?? 0);
    if (count > 0 && (!best || count > best.count || (count === best.count && m.id < best.id))) {
      best = { id: m.id, count };
    }
  }
  return best ? getModifier(best.id) : undefined;
};

/** Bracket with real community results layered over fixture data. */
export const getBracketWithRealScores = async (
  postId: string,
  absDay: number
): Promise<BracketState> => {
  const provisional = getBracket(absDay);
  const real: Record<number, { a: TeamDayScore; b: TeamDayScore }> = {};
  for (const past of provisional.past) {
    const d = absDay - provisional.dayIndex + past.match.dayIndex;
    const [a, b] = await Promise.all([
      getTeamDayScore(postId, d, past.match.teamAId),
      getTeamDayScore(postId, d, past.match.teamBId),
    ]);
    if (a.shots > 0 && b.shots > 0) real[past.match.dayIndex] = { a, b };
  }
  return getBracket(absDay, real);
};
