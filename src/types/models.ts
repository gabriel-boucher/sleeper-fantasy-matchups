export type UserId = string;
export type RosterId = number;
export type PlayerId = string;

export interface User {
  id: UserId;
  managerId: UserId | null;
  displayName: string;
  teamName?: string;
  avatarUrl: string | null;
}

export type PlayerPoints = Record<PlayerId, number>;
export type PlayerProjections = Record<PlayerId, number>;
export type WeeklyProjections = Map<number, PlayerProjections>;

export interface TeamRoster {
  starters: PlayerId[];
  players: PlayerId[];
  playerPoints: PlayerPoints;
  playerProjections: PlayerProjections | null;
}

export interface Team {
  user: User;
  points: number;
  bestPoints: number | null;
  roster: TeamRoster | null;
  projectedPoints: number | null;
}

export type GameResult = 'win' | 'loss' | 'tie';

interface MatchupWeek {
  week: number;
  isFinal: boolean;
  team: Team;
}

export interface HeadToHeadMatchup extends MatchupWeek {
  opponent: Team;
}

export type UnopposedReason = 'bye' | 'eliminated';

export interface UnopposedWeek {
  reason: UnopposedReason;
  result: GameResult;
}

export interface UnopposedMatchup extends MatchupWeek {
  opponent: null;
  unopposedWeek: UnopposedWeek;
}

export type Matchup = HeadToHeadMatchup | UnopposedMatchup;

export interface LeagueSeason {
  season: string;
  leagueId: string;
}

export interface League {
  id: string;
  name: string;
  seasonsLatestFirst: LeagueSeason[];
}

export interface UserLeagues {
  userId: UserId;
  displayName: string;
  avatarUrl: string | null;
  leagues: League[];
}

export interface TeamRecord {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
}

export interface PlayerInfo {
  name: string;
  positions: string[];
  nflTeam: string | null;
  espnId: string | null;
  injuryStatus: string | null;
}

export type PlayerDirectory = Map<PlayerId, PlayerInfo>;

export type EligiblePositions = string[];

export type StartingSlot = EligiblePositions | null;

export interface BestLineupContext {
  startingSlots: StartingSlot[];
  players: PlayerDirectory;
}

export type WeeklyPoints = Map<number, Map<UserId, number>>;

export type WeeklyInjuries = Map<number, ReadonlySet<PlayerId>>;

export type NflGamePhase = 'notStarted' | 'inProgress' | 'final';

export interface NflGameClock {
  phase: NflGamePhase;
  period: number;
  secondsLeftInPeriod: number;
}

export type RemainingGameShare = (nflTeam: string) => number;

export type ByeWeekCheck = (nflTeam: string) => boolean;

export type PlayoffRoundType = 'one-week' | 'two-week-final' | 'two-week';

export type PlayoffPairing = 'fixed' | 'reseeded';

export type LosersBracketType = 'toiletBowl' | 'consolation';

export type UnopposedWeeks = Map<number, Map<RosterId, UnopposedWeek>>;

export type BracketSource =
  | { kind: 'seed'; rosterId: RosterId }
  | { kind: 'winner' | 'loser'; matchId: number };

export interface BracketMatchSpec {
  id: number;
  round: number;
  place: number | null;
  sources: [BracketSource | null, BracketSource | null];
  recordedEntrants: [RosterId | null, RosterId | null];
  recordedWinner: RosterId | null;
}

export interface Brackets {
  winners: BracketMatchSpec[];
  losers: BracketMatchSpec[];
}

export interface LeagueRules {
  startWeek: number;
  regularSeasonEnd: number | null;
  playoffRoundType: PlayoffRoundType;
  playoffPairing: PlayoffPairing;
  losersBracketType: LosersBracketType;
  playoffTeamCount: number | null;
  isBestBall: boolean;
  hasMedianGame: boolean;
}

export type ScoringSettings = Record<string, number>;

export interface LeagueSettings {
  scoring: ScoringSettings;
  hasMedianGame: boolean;
}

export interface LeagueSettingsOverrides {
  scoring?: ScoringSettings;
  hasMedianGame?: boolean;
}

export type PlayerStats = Record<string, number>;
export type WeekPlayerStats = Record<PlayerId, PlayerStats>;
export type WeeklyStats = Map<number, WeekPlayerStats>;

export type WeeklyRosters = Map<number, Map<UserId, TeamRoster>>;

export interface ProjectionSettings {
  season: string;
  pointsPerStat: Record<string, number>;
  startingPositions: string[];
}

export interface Season {
  leagueId: string;
  nflSeason: string;
  teamUsers: User[];
  teamIdsByManagerId: Map<UserId, UserId>;
  completedMatchups: Matchup[];
  upcomingMatchups: Matchup[];
  completedWeeklyPoints: WeeklyPoints;
  lastRegularSeasonWeek: number;
  playoffRoundType: PlayoffRoundType;
  playoffPairing: PlayoffPairing;
  losersBracketType: LosersBracketType;
  playoffTeamCount: number | null;
  unopposedWeeks: UnopposedWeeks;
  hasMedianGame: boolean;
  hasHeadToHead: boolean;
  officialStandings: Map<UserId, TeamRecord>;
  liveWeek: number | null;
  liveMatchups: Matchup[];
  rosterOwners: Map<RosterId, User>;
  bestLineupContext: BestLineupContext | null;
  startingSlotNames: string[];
  players: PlayerDirectory | null;
  isCurrentSeason: boolean;
  projectionSettings: ProjectionSettings | null;
  isBestBall: boolean;
  startingSlots: StartingSlot[];
  completedWeeklyRosters: WeeklyRosters;
  defaultSettings: LeagueSettings;
  settings: LeagueSettings;
  isCustomized: boolean;
}
