import type { InitResponse, LeaderboardEntry, PlayerShotRecord, TeamTotals } from '../shared/api';

/** Mutable client session state shared across scenes. */
export type Session = {
  init: InitResponse;
  chosenTeamId?: string;
  lastShot?: PlayerShotRecord;
  teamTotals?: { a: TeamTotals; b: TeamTotals };
  leaderboard?: LeaderboardEntry[];
  streak?: number;
  /** true when the shot we're showing was replayed from a previous visit */
  replay?: boolean;
  /** exhibition throws that don't count toward anything */
  practice?: boolean;
};

let session: Session | undefined;

export const setSession = (s: Session): void => {
  session = s;
};

export const getSession = (): Session => {
  if (!session) throw new Error('session not initialised');
  return session;
};
