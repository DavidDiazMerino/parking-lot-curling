import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type {
  ErrorResponse,
  InitResponse,
  PlayerShotRecord,
  ShotRequest,
  ShotResponse,
  VoteRequest,
  VoteResponse,
} from '../../shared/api';
import {
  MODIFIERS,
  TEAMS,
  applyModifier,
  getAbsoluteDay,
  getCart,
  getTeam,
  getTrackForDay,
  narrateShot,
  simulateShot,
} from '../../shared/game';
import {
  bumpStreak,
  castVote,
  getActiveModifier,
  getBracketWithRealScores,
  getLeaderboard,
  getShotRecord,
  getStreak,
  getTeamDayScore,
  getVotes,
  saveShot,
  toTotals,
} from '../core/state';

export const api = new Hono();

api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId missing' }, 400);
  }

  try {
    const absDay = getAbsoluteDay(Date.now());
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const [bracket, activeModifier] = await Promise.all([
      getBracketWithRealScores(postId, absDay),
      getActiveModifier(postId, absDay),
    ]);
    const baseTrack = getTrackForDay(absDay);
    const track = applyModifier(baseTrack, activeModifier);
    const [scoreA, scoreB, leaderboard, yourShot, votes, streak] = await Promise.all([
      getTeamDayScore(postId, absDay, bracket.today.teamAId),
      getTeamDayScore(postId, absDay, bracket.today.teamBId),
      getLeaderboard(postId, absDay),
      getShotRecord(postId, absDay, username),
      getVotes(postId, absDay, username),
      getStreak(username, absDay),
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
    const bracket = await getBracketWithRealScores(postId, absDay);

    const respond = async (shot: PlayerShotRecord, alreadyPlayed: boolean, streak: number) => {
      const [scoreA, scoreB, leaderboard] = await Promise.all([
        getTeamDayScore(postId, absDay, bracket.today.teamAId),
        getTeamDayScore(postId, absDay, bracket.today.teamBId),
        getLeaderboard(postId, absDay),
      ]);
      return c.json<ShotResponse>({
        type: 'shot',
        alreadyPlayed,
        shot,
        teamTotals: { a: toTotals(scoreA), b: toTotals(scoreB) },
        leaderboard,
        streak,
      });
    };

    const existing = await getShotRecord(postId, absDay, username);
    if (existing) return respond(existing, true, await getStreak(username, absDay));

    const teamId =
      body.teamId === bracket.today.teamAId || body.teamId === bracket.today.teamBId
        ? body.teamId
        : bracket.today.teamAId;
    const team = getTeam(teamId);
    const activeModifier = await getActiveModifier(postId, absDay);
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
    await saveShot(postId, absDay, username, record);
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
    await castVote(postId, absDay, username, body.modifierId);
    const votes = await getVotes(postId, absDay, username);
    return c.json<VoteResponse>({ type: 'vote', votes });
  } catch (error) {
    console.error(`vote error for post ${postId}:`, error);
    const message = error instanceof Error ? error.message : 'vote failed';
    return c.json<ErrorResponse>({ status: 'error', message }, 400);
  }
});
