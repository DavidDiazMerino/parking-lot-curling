/**
 * API client with a fixture fallback: if the Devvit server is unreachable
 * (local development, demo recording, Reddit hiccups) the game keeps working
 * with locally simulated data. Demo-first, per project principles.
 */
import type {
  InitResponse,
  LeaderboardEntry,
  PlayerShotRecord,
  ShotRequest,
  ShotResponse,
  TeamTotals,
  VoteRequest,
  VoteResponse,
} from '../shared/api';
import {
  MODIFIERS,
  TEAMS,
  createRng,
  getAbsoluteDay,
  getBracket,
  getCart,
  getMatchResult,
  getTeam,
  getTrack,
  getTrackForDay,
  narrateShot,
  simulateShot,
} from '../shared/game';

let localMode = false;
export const isLocalMode = (): boolean => localMode;

const LOCAL_USERNAME = 'you';

const fixtureLeaderboard = (absDay: number, teamA: string, teamB: string): LeaderboardEntry[] => {
  const rng = createRng(`fixture-lb-${absDay}`);
  const names = [
    'cart_whisperer',
    'FrictionDenier',
    'melon_loyalist',
    'aisle7veteran',
    'CurbKisser2000',
    'wheel_truther',
    'yogurt_hazard',
    'trolley_ultra',
  ];
  return names
    .map((n) => ({
      username: n,
      teamId: rng.chance(0.5) ? teamA : teamB,
      score: 350 + rng.int(800),
    }))
    .sort((a, b) => b.score - a.score);
};

const fixtureTotals = (absDay: number, teamId: string, salt: string): TeamTotals => {
  const rng = createRng(`fixture-totals-${absDay}-${teamId}-${salt}`);
  const shots = 8 + rng.int(40);
  const average = 400 + rng.int(450);
  return { teamId, shots, average, totalScore: shots * average };
};

const localInit = (): InitResponse => {
  // Local-only debug/recording aids: ?day=<n> and ?track=<id>.
  const params = new URLSearchParams(window.location.search);
  const dayParam = params.get('day');
  const absDay = dayParam !== null ? Math.max(0, Number(dayParam) || 0) : getAbsoluteDay(Date.now());
  const bracket = getBracket(absDay);
  const trackParam = params.get('track');
  const baseTrack = trackParam ? getTrack(trackParam) : getTrackForDay(absDay);
  const reigningChampionId =
    bracket.dayIndex === 0 && bracket.season > 0 ? getMatchResult(absDay - 1).winnerId : undefined;
  const stored = loadLocalShot(absDay);
  return {
    type: 'init',
    postId: 'local',
    username: LOCAL_USERNAME,
    absoluteDay: absDay,
    track: baseTrack,
    trackId: baseTrack.id,
    bracket,
    teams: TEAMS,
    teamTotals: {
      a: fixtureTotals(absDay, bracket.today.teamAId, 'a'),
      b: fixtureTotals(absDay, bracket.today.teamBId, 'b'),
    },
    leaderboard: fixtureLeaderboard(absDay, bracket.today.teamAId, bracket.today.teamBId),
    ...(stored ? { yourShot: stored } : {}),
    modifiers: MODIFIERS,
    votes: { counts: Object.fromEntries(MODIFIERS.map((m) => [m.id, 0])) },
    streak: readLocalStreak(absDay),
    ...(reigningChampionId ? { reigningChampionId } : {}),
  };
};

const localShotKey = (absDay: number): string => `plc-local-shot-${absDay}`;

type LocalStreak = { lastDay: number; count: number };

const readLocalStreak = (absDay: number): number => {
  try {
    const raw = localStorage.getItem('plc-local-streak');
    if (!raw) return 0;
    const s = JSON.parse(raw) as LocalStreak;
    return s.lastDay === absDay || s.lastDay === absDay - 1 ? s.count : 0;
  } catch {
    return 0;
  }
};

const bumpLocalStreak = (absDay: number): number => {
  let next: LocalStreak = { lastDay: absDay, count: 1 };
  try {
    const raw = localStorage.getItem('plc-local-streak');
    if (raw) {
      const s = JSON.parse(raw) as LocalStreak;
      if (s.lastDay === absDay) next = s;
      else if (s.lastDay === absDay - 1) next = { lastDay: absDay, count: s.count + 1 };
    }
    localStorage.setItem('plc-local-streak', JSON.stringify(next));
  } catch {
    // no storage — streak just won't persist
  }
  return next.count;
};

const loadLocalShot = (absDay: number): PlayerShotRecord | undefined => {
  try {
    const raw = localStorage.getItem(localShotKey(absDay));
    return raw ? (JSON.parse(raw) as PlayerShotRecord) : undefined;
  } catch {
    return undefined;
  }
};

const localShot = (req: ShotRequest, init: InitResponse): ShotResponse => {
  const absDay = init.absoluteDay;
  const existing = loadLocalShot(absDay);
  if (existing) {
    return {
      type: 'shot',
      alreadyPlayed: true,
      shot: existing,
      teamTotals: init.teamTotals,
      leaderboard: init.leaderboard,
      streak: readLocalStreak(absDay),
    };
  }
  const team = getTeam(req.teamId);
  const seedKey = `local:${LOCAL_USERNAME}:${absDay}`;
  const result = simulateShot(
    {
      angleDeg: req.angleDeg,
      power: req.power,
      cartId: team.cartId,
      seedKey,
      ...(init.activeModifier ? { modifierId: init.activeModifier.id } : {}),
    },
    getTrack(init.trackId),
    getCart(team.cartId)
  );
  const record: PlayerShotRecord = {
    teamId: req.teamId,
    angleDeg: req.angleDeg,
    power: req.power,
    result,
    narrative: narrateShot(result, req.teamId, seedKey),
  };
  try {
    localStorage.setItem(localShotKey(absDay), JSON.stringify(record));
  } catch {
    // storage unavailable — shot just won't persist across reloads
  }
  const totals = { ...init.teamTotals };
  const side = req.teamId === totals.a.teamId ? 'a' : 'b';
  const t = totals[side];
  totals[side] = {
    ...t,
    shots: t.shots + 1,
    totalScore: t.totalScore + result.score,
    average: Math.round((t.totalScore + result.score) / (t.shots + 1)),
  };
  const leaderboard = [
    ...init.leaderboard,
    { username: LOCAL_USERNAME, teamId: req.teamId, score: result.score },
  ]
    .sort((x, y) => y.score - x.score)
    .slice(0, 10);
  return {
    type: 'shot',
    alreadyPlayed: false,
    shot: record,
    teamTotals: totals,
    leaderboard,
    streak: bumpLocalStreak(absDay),
  };
};

const post = async <T>(url: string, body: unknown): Promise<T> => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  const data = (await res.json()) as T & { status?: string };
  if (data.status === 'error') throw new Error(`${url} -> error payload`);
  return data;
};

export const fetchInit = async (): Promise<InitResponse> => {
  try {
    const res = await fetch('/api/init');
    if (!res.ok) throw new Error(`init -> ${res.status}`);
    const data = (await res.json()) as InitResponse & { status?: string };
    if (data.type !== 'init') throw new Error('bad init payload');
    localMode = false;
    return data;
  } catch {
    localMode = true;
    return localInit();
  }
};

export const sendShot = async (req: ShotRequest, init: InitResponse): Promise<ShotResponse> => {
  if (localMode) return localShot(req, init);
  try {
    return await post<ShotResponse>('/api/shot', req);
  } catch {
    localMode = true;
    return localShot(req, init);
  }
};

export const sendVote = async (req: VoteRequest, init: InitResponse): Promise<VoteResponse> => {
  if (localMode) {
    const counts = { ...init.votes.counts, [req.modifierId]: (init.votes.counts[req.modifierId] ?? 0) + 1 };
    return { type: 'vote', votes: { counts, yourVote: req.modifierId } };
  }
  try {
    return await post<VoteResponse>('/api/vote', req);
  } catch {
    const counts = { ...init.votes.counts, [req.modifierId]: (init.votes.counts[req.modifierId] ?? 0) + 1 };
    return { type: 'vote', votes: { counts, yourVote: req.modifierId } };
  }
};
