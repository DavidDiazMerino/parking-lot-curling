import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type {
  ErrorResponse,
  InitResponse,
  LeaderboardEntry,
  PlayerShotRecord,
  ShotRequest,
  ShotResponse,
  TeamTotals,
  VoteRequest,
  VoteResponse,
} from '../../shared/api';
import {
  MODIFIERS,
  TEAMS,
  applyModifier,
  getAbsoluteDay,
  getCart,
  getMatchResult,
  getTeam,
  getTrackForDay,
  narrateShot,
  simulateShot,
} from '../../shared/game';
import type { BracketState } from '../../shared/game';
import {
  bumpStreak,
  castVote,
  getActiveModifier,
  getBracketWithRealScores,
  getLeaderboard,
  getRealDayScores,
  getShotRecord,
  getStickyCommentId,
  getStreak,
  getTeamDayScore,
  getVotes,
  saveShot,
  saveStickyCommentId,
  toTotals,
} from '../core/state';

export const api = new Hono();

/** Winner of last season's final, when yesterday closed a season. */
const getReigningChampionId = async (absDay: number, bracket: BracketState): Promise<string | undefined> => {
  if (bracket.dayIndex !== 0 || bracket.season === 0) return undefined;
  const finalDay = absDay - 1;
  const finalMatch = getMatchResult(finalDay).match;
  const real = await getRealDayScores(finalDay, finalMatch.teamAId, finalMatch.teamBId);
  return getMatchResult(finalDay, real).winnerId;
};

/** Keep a pinned live-standings comment on the post up to date. */
const updateStickyComment = async (
  postId: `t3_${string}`,
  absDay: number,
  bracket: BracketState,
  totalsA: TeamTotals,
  totalsB: TeamTotals,
  leaderboard: LeaderboardEntry[]
): Promise<void> => {
  const a = getTeam(bracket.today.teamAId);
  const b = getTeam(bracket.today.teamBId);
  const lead =
    totalsA.average === totalsB.average
      ? 'Dead level. Unbearable. Ridiculous.'
      : `**${(totalsA.average > totalsB.average ? a : b).name} leads the round!**`;
  const top = leaderboard
    .slice(0, 5)
    .map((e, i) => `${i + 1}. u/${e.username} — **${e.score} pts** ${getTeam(e.teamId).flag}`)
    .join('\n');
  const text =
    `# 🏆 LIVE STANDINGS — ${bracket.today.label}\n\n` +
    `${a.flag} **${a.name}** avg ${totalsA.average || '—'} (${totalsA.shots} shots)  •  ` +
    `${b.flag} **${b.name}** avg ${totalsB.average || '—'} (${totalsB.shots} shots)\n\n${lead}\n\n` +
    (top ? `**TOP SHOOTERS TODAY**\n\n${top}\n\n` : '') +
    `*One shot per day. Vote tomorrow's chaos after your shot!* 🛒`;

  const existingId = await getStickyCommentId(postId, absDay);
  if (existingId) {
    const comment = await reddit.getCommentById(existingId as `t1_${string}`);
    await comment.edit({ text });
  } else {
    const comment = await reddit.submitComment({ id: postId, text, runAs: 'APP' });
    await saveStickyCommentId(postId, absDay, comment.id);
    try {
      await comment.distinguish(true);
    } catch (e) {
      console.error('sticky distinguish failed:', e);
    }
  }
};

api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);
  }

  try {
    const absDay = getAbsoluteDay(Date.now());
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const [bracket, activeModifier] = await Promise.all([
      getBracketWithRealScores(absDay),
      getActiveModifier(absDay),
    ]);
    const baseTrack = getTrackForDay(absDay);
    const track = applyModifier(baseTrack, activeModifier);
    const [scoreA, scoreB, leaderboard, yourShot, votes, streak, reigningChampionId] =
      await Promise.all([
        getTeamDayScore(absDay, bracket.today.teamAId),
        getTeamDayScore(absDay, bracket.today.teamBId),
        getLeaderboard(absDay),
        getShotRecord(absDay, username),
        getVotes(absDay, username),
        getStreak(username, absDay),
        getReigningChampionId(absDay, bracket),
      ]);

    return c.json<InitResponse>({
      type: 'init',
      postId,
      username,
      absoluteDay: absDay,
      track,
      trackId: baseTrack.id,
      ...(activeModifier ? { activeModifier } : {}),
      bracket,
      teams: TEAMS,
      teamTotals: { a: toTotals(scoreA), b: toTotals(scoreB) },
      leaderboard,
      ...(yourShot ? { yourShot } : {}),
      modifiers: MODIFIERS,
      votes,
      streak,
      ...(reigningChampionId ? { reigningChampionId } : {}),
    });
  } catch (error) {
    console.error(`init error for post ${postId}:`, error);
    const message = error instanceof Error ? error.message : 'init failed';
    return c.json<ErrorResponse>({ status: 'error', message }, 400);
  }
});

api.post('/shot', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);
  }

  try {
    const body = await c.req.json<ShotRequest>();
    const absDay = getAbsoluteDay(Date.now());
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const bracket = await getBracketWithRealScores(absDay);

    const respond = async (shot: PlayerShotRecord, alreadyPlayed: boolean, streak: number) => {
      const [scoreA, scoreB, leaderboard] = await Promise.all([
        getTeamDayScore(absDay, bracket.today.teamAId),
        getTeamDayScore(absDay, bracket.today.teamBId),
        getLeaderboard(absDay),
      ]);
      const totals = { a: toTotals(scoreA), b: toTotals(scoreB) };
      if (!alreadyPlayed) {
        try {
          await updateStickyComment(postId, absDay, bracket, totals.a, totals.b, leaderboard);
        } catch (stickyError) {
          console.error('sticky update failed:', stickyError);
        }
      }
      return c.json<ShotResponse>({
        type: 'shot',
        alreadyPlayed,
        shot,
        teamTotals: totals,
        leaderboard,
        streak,
      });
    };

    const existing = await getShotRecord(absDay, username);
    if (existing) return respond(existing, true, await getStreak(username, absDay));

    const teamId =
      body.teamId === bracket.today.teamAId || body.teamId === bracket.today.teamBId
        ? body.teamId
        : bracket.today.teamAId;
    const team = getTeam(teamId);
    const activeModifier = await getActiveModifier(absDay);
    const baseTrack = getTrackForDay(absDay);
    const seedKey = `${postId}:${username}:${absDay}`;

    const result = simulateShot(
      {
        angleDeg: Number(body.angleDeg) || 0,
        power: Number(body.power) || 0,
        cartId: team.cartId,
        seedKey,
        ...(activeModifier ? { modifierId: activeModifier.id } : {}),
      },
      baseTrack,
      getCart(team.cartId)
    );

    const record: PlayerShotRecord = {
      teamId,
      angleDeg: Number(body.angleDeg) || 0,
      power: Number(body.power) || 0,
      result,
      narrative: narrateShot(result, teamId, seedKey),
    };
    await saveShot(absDay, username, record);
    const streak = await bumpStreak(username, absDay);

    // Every shot becomes content: the app comments the result on the post.
    // Never let a comment failure break the shot itself.
    if (username !== 'anonymous') {
      try {
        const badge = result.bullseye ? '🎯 BULLSEYE!' : result.inHouse ? '🏠 In the house!' : '';
        await reddit.submitComment({
          id: postId,
          text:
            `🛒 u/${username} shot for ${team.flag} **${team.name}**: ` +
            `**${result.score} pts** — ${Math.round(result.distanceToTarget)} cm from dead center. ${badge}\n\n` +
            `> ${record.narrative}` +
            (streak > 1 ? `\n\n🔥 ${streak}-day streak!` : ''),
          runAs: 'APP',
        });
      } catch (commentError) {
        console.error('result comment failed:', commentError);
      }
    }

    return respond(record, false, streak);
  } catch (error) {
    console.error(`shot error for post ${postId}:`, error);
    const message = error instanceof Error ? error.message : 'shot failed';
    return c.json<ErrorResponse>({ status: 'error', message }, 400);
  }
});

api.post('/vote', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);
  }

  try {
    const body = await c.req.json<VoteRequest>();
    if (!MODIFIERS.some((m) => m.id === body.modifierId)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'unknown modifier' }, 400);
    }
    const absDay = getAbsoluteDay(Date.now());
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    await castVote(absDay, username, body.modifierId);
    const votes = await getVotes(absDay, username);
    return c.json<VoteResponse>({ type: 'vote', votes });
  } catch (error) {
    console.error(`vote error for post ${postId}:`, error);
    const message = error instanceof Error ? error.message : 'vote failed';
    return c.json<ErrorResponse>({ status: 'error', message }, 400);
  }
});
