import { redis } from '@devvit/web/server';
import type { LeaderboardEntry, PlayerShotRecord, TeamTotals, VoteState } from '../../shared/api';
import { MODIFIERS, getBracket, getModifier } from '../../shared/game';
import type { BracketState, Modifier, TeamDayScore } from '../../shared/game';

// Day-scoped keys are deliberately NOT per-post: the daily round is shared
// across every post of the installation, so one shot per user per day holds
// and the bracket's real history survives across daily posts.
const key = (absDay: number, suffix: string): string => `plc:d${absDay}:${suffix}`;

export const getShotRecord = async (
  absDay: number,
  username: string
): Promise<PlayerShotRecord | undefined> => {
  const raw = await redis.get(key(absDay, `shot:${username}`));
  return raw ? (JSON.parse(raw) as PlayerShotRecord) : undefined;
};

export const saveShot = async (
  absDay: number,
  username: string,
  record: PlayerShotRecord
): Promise<void> => {
  await redis.set(key(absDay, `shot:${username}`), JSON.stringify(record));
  await redis.zAdd(key(absDay, 'lb'), {
    member: `${username}|${record.teamId}`,
    score: record.result.score,
  });
  await redis.hIncrBy(key(absDay, 'teams'), `${record.teamId}:total`, record.result.score);
  await redis.hIncrBy(key(absDay, 'teams'), `${record.teamId}:shots`, 1);
};

export const getLeaderboard = async (absDay: number, limit = 10): Promise<LeaderboardEntry[]> => {
  const entries = await redis.zRange(key(absDay, 'lb'), 0, limit - 1, {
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

export const getTeamDayScore = async (absDay: number, teamId: string): Promise<TeamDayScore> => {
  const h = await redis.hGetAll(key(absDay, 'teams'));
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

export const getVotes = async (absDay: number, username: string): Promise<VoteState> => {
  const [countsRaw, yourVote] = await Promise.all([
    redis.hGetAll(key(absDay, 'votes')),
    redis.get(key(absDay, `vote:${username}`)),
  ]);
  const counts: Record<string, number> = {};
  for (const m of MODIFIERS) counts[m.id] = Number(countsRaw?.[m.id] ?? 0);
  return { counts, ...(yourVote ? { yourVote } : {}) };
};

export const castVote = async (
  absDay: number,
  username: string,
  modifierId: string
): Promise<boolean> => {
  const voteKey = key(absDay, `vote:${username}`);
  const existing = await redis.get(voteKey);
  if (existing) return false;
  await redis.set(voteKey, modifierId);
  await redis.hIncrBy(key(absDay, 'votes'), modifierId, 1);
  return true;
};

/** Today's modifier = winner of yesterday's community vote (if any votes). */
export const getActiveModifier = async (absDay: number): Promise<Modifier | undefined> => {
  if (absDay <= 0) return undefined;
  const countsRaw = await redis.hGetAll(key(absDay - 1, 'votes'));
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
  const streakKey = `plc:streak:${username}`;
  const raw = await redis.get(streakKey);
  let next: StreakRecord = { lastDay: absDay, count: 1 };
  if (raw) {
    const s = JSON.parse(raw) as StreakRecord;
    if (s.lastDay === absDay) next = s;
    else if (s.lastDay === absDay - 1) next = { lastDay: absDay, count: s.count + 1 };
  }
  await redis.set(streakKey, JSON.stringify(next));
  return next.count;
};

/** The live-standings sticky comment id for a given post+day. */
export const getStickyCommentId = async (
  postId: string,
  absDay: number
): Promise<string | undefined> => {
  return (await redis.get(`plc:sticky:${postId}:d${absDay}`)) ?? undefined;
};

export const saveStickyCommentId = async (
  postId: string,
  absDay: number,
  commentId: string
): Promise<void> => {
  await redis.set(`plc:sticky:${postId}:d${absDay}`, commentId);
};

/** Real team scores for a given day (both teams of that day's match). */
export const getRealDayScores = async (
  absDay: number,
  teamAId: string,
  teamBId: string
): Promise<{ a: TeamDayScore; b: TeamDayScore }> => {
  const [a, b] = await Promise.all([
    getTeamDayScore(absDay, teamAId),
    getTeamDayScore(absDay, teamBId),
  ]);
  return { a, b };
};

/** Bracket with real community results layered over fixture data. */
export const getBracketWithRealScores = async (absDay: number): Promise<BracketState> => {
  const provisional = getBracket(absDay);
  const real: Record<number, { a: TeamDayScore; b: TeamDayScore }> = {};
  for (const past of provisional.past) {
    const d = absDay - provisional.dayIndex + past.match.dayIndex;
    const scores = await getRealDayScores(d, past.match.teamAId, past.match.teamBId);
    if (scores.a.shots > 0 && scores.b.shots > 0) real[past.match.dayIndex] = scores;
  }
  return getBracket(absDay, real);
};
