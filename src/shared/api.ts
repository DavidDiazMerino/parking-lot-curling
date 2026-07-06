import type { BracketState, Modifier, ShotResult, Team, Track } from './game/types';

export type LeaderboardEntry = {
  username: string;
  teamId: string;
  score: number;
};

export type TeamTotals = {
  teamId: string;
  totalScore: number;
  shots: number;
  average: number;
};

export type PlayerShotRecord = {
  teamId: string;
  angleDeg: number;
  power: number;
  result: ShotResult;
  narrative: string;
};

export type VoteState = {
  /** modifierId -> vote count for tomorrow's round */
  counts: Record<string, number>;
  yourVote?: string;
};

export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  absoluteDay: number;
  /** Track with today's community modifier already applied. */
  track: Track;
  trackId: string;
  activeModifier?: Modifier;
  bracket: BracketState;
  teams: Team[];
  teamTotals: { a: TeamTotals; b: TeamTotals };
  leaderboard: LeaderboardEntry[];
  yourShot?: PlayerShotRecord;
  modifiers: Modifier[];
  votes: VoteState;
  /** Consecutive days played (0 if none or broken). */
  streak: number;
  /** Winner of last season's final (only set on day 1 of seasons after the first). */
  reigningChampionId?: string;
};

export type ShotRequest = {
  angleDeg: number;
  power: number;
  teamId: string;
};

export type ShotResponse = {
  type: 'shot';
  alreadyPlayed: boolean;
  shot: PlayerShotRecord;
  teamTotals: { a: TeamTotals; b: TeamTotals };
  leaderboard: LeaderboardEntry[];
  /** Consecutive days played, including today. */
  streak: number;
};

export type VoteRequest = {
  modifierId: string;
};

export type VoteResponse = {
  type: 'vote';
  votes: VoteState;
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};
