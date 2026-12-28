import { useMemo } from 'react';
import { FIRST_WEEK } from '../constants/weeks';
import { getSeedRosterIds, sortRosterIdsByStandings } from '../domain/bracketSeeding';
import { BracketInputsByKind } from '../domain/championshipOdds';
import { getAllPlayLeaderboard } from '../domain/leaderboard';
import { ConfirmedOutcome, getConfirmedOutcomes } from '../domain/playoffClinching';
import { PlayoffOdds } from '../domain/playoffOdds';
import {
  BracketKind,
  BracketMode,
  buildPlayoffBracket,
  canProjectPlayoffs,
  hasPlayoffsStarted,
  PlayoffBracket,
  PlayoffInputs,
  PlayoffSeeding
} from '../domain/playoffs';
import { getProjectedBrackets } from '../domain/projectedBracket';
import { ScheduleSwap } from '../domain/scheduleSwap';
import { ForecastSources } from '../domain/scoreForecast';
import { withLivePoints } from '../domain/weeklyPoints';
import { Matchup, RosterId, Season, UserId } from '../types/models';
import { useBrackets } from './useBrackets';
import { useChampionshipOdds } from './useChampionshipOdds';
import { usePlayoffSimulation } from './usePlayoffSimulation';
import { useScheduleSwappedSeason } from './useScheduleSwappedSeason';
import { useScoreForecaster } from './useScoreForecaster';

interface PlayoffsOptions {
  season: Season;
  liveMatchups: Matchup[];
  forecastSources: ForecastSources;
  seeding: PlayoffSeeding;
  requestedKind: BracketKind;
  scheduleSwap: ScheduleSwap | null;
}

export interface PlayoffsState {
  bracket: PlayoffBracket | null;
  kind: BracketKind;
  hasLosersBracket: boolean;
  playoffFieldSize: number;
  mode: BracketMode;
  odds: PlayoffOdds[] | null;
  confirmedOutcomes: Map<UserId, ConfirmedOutcome> | null;
}

function getBracketMode(isStarted: boolean, differsFromLeague: boolean): BracketMode {
  if (!isStarted) return 'projected';
  return differsFromLeague ? 'resimulated' : 'recorded';
}

function useStandingsOrder({ rosterOwners, officialStandings }: Season): RosterId[] {
  return useMemo(() => sortRosterIdsByStandings([...rosterOwners.keys()], rosterOwners, officialStandings), [rosterOwners, officialStandings]);
}

function useAllPlayOrder({ completedMatchups, teamUsers, lastRegularSeasonWeek }: Season): UserId[] {
  return useMemo(
    () => getAllPlayLeaderboard(completedMatchups, teamUsers, { from: FIRST_WEEK, to: lastRegularSeasonWeek }).map(entry => entry.user.id),
    [completedMatchups, teamUsers, lastRegularSeasonWeek]
  );
}

function toRosterIds(odds: PlayoffOdds[]): RosterId[] {
  return odds.map(teamOdds => teamOdds.rosterId);
}

function toUserIds(odds: PlayoffOdds[]): UserId[] {
  return odds.map(teamOdds => teamOdds.user.id);
}

export function usePlayoffs({ season: leagueSeason, liveMatchups, forecastSources, seeding, requestedKind, scheduleSwap }: PlayoffsOptions): PlayoffsState {
  const season = useScheduleSwappedSeason(leagueSeason, scheduleSwap);
  const firstPlayoffWeek = season.lastRegularSeasonWeek + 1;
  const isStarted = hasPlayoffsStarted(season.completedWeeklyPoints, season.liveWeek, firstPlayoffWeek);
  const mode = getBracketMode(isStarted, season.isCustomized || scheduleSwap !== null);
  const usesRecordedBrackets = mode === 'recorded';
  const isProjected = mode === 'projected';
  const fetchedBrackets = useBrackets(usesRecordedBrackets ? season.leagueId : null);
  const forecastScore = useScoreForecaster(season, liveMatchups, forecastSources);
  const simulation = usePlayoffSimulation(season, seeding, forecastScore, isProjected);
  const standingsOrder = useStandingsOrder(season);
  const leaderboardAllPlayOrder = useAllPlayOrder(season);

  const realRosterOrder = useMemo(() => (simulation ? toRosterIds(simulation.real) : standingsOrder), [simulation, standingsOrder]);
  const realOrder = useMemo(() => realRosterOrder.map(rosterId => season.rosterOwners.get(rosterId)!.id), [realRosterOrder, season.rosterOwners]);
  const allPlayOrder = useMemo(() => (simulation?.allPlay ? toUserIds(simulation.allPlay) : leaderboardAllPlayOrder), [simulation, leaderboardAllPlayOrder]);

  const { playoffTeamCount, losersBracketType } = season;
  const canProject = !usesRecordedBrackets && canProjectPlayoffs(season);
  const projectedBrackets = useMemo(
    () => (canProject && playoffTeamCount !== null ? getProjectedBrackets(realRosterOrder, playoffTeamCount, losersBracketType) : null),
    [canProject, realRosterOrder, playoffTeamCount, losersBracketType]
  );
  const brackets = usesRecordedBrackets ? fetchedBrackets : projectedBrackets;

  const playoffFieldSize = brackets ? getSeedRosterIds(brackets.winners).length : 0;
  const hasLosersBracket = !!brackets && getSeedRosterIds(brackets.losers).length > 0;
  const kind = hasLosersBracket && requestedKind !== 'winners' ? losersBracketType : 'winners';

  const bracketInputs = useMemo((): BracketInputsByKind | null => {
    if (!brackets) return null;
    const toInputs = (bracketKind: BracketKind): PlayoffInputs => {
      const isWinners = bracketKind === 'winners';
      return {
        kind: bracketKind,
        seeding,
        specs: isWinners ? brackets.winners : brackets.losers,
        seedOffset: isWinners ? 0 : playoffFieldSize,
        weeklyPoints: withLivePoints(season.completedWeeklyPoints, liveMatchups),
        liveWeek: season.liveWeek,
        rosterOwners: season.rosterOwners,
        firstPlayoffWeek,
        roundType: season.playoffRoundType,
        realOrder,
        allPlayOrder
      };
    };
    return { winners: toInputs('winners'), losers: hasLosersBracket ? toInputs(losersBracketType) : null };
  }, [brackets, hasLosersBracket, losersBracketType, playoffFieldSize, seeding, season, liveMatchups, firstPlayoffWeek, realOrder, allPlayOrder]);

  const shownInputs = kind === 'winners' ? bracketInputs?.winners : bracketInputs?.losers;
  const bracket = useMemo(() => (shownInputs ? buildPlayoffBracket(shownInputs) : null), [shownInputs]);
  const championshipOdds = useChampionshipOdds({ bracketInputs, pairing: season.playoffPairing, forecastScore, isEnabled: !isProjected });

  const realConfirmedOutcomes = useMemo(() => (isProjected ? getConfirmedOutcomes(season) : null), [isProjected, season]);
  const confirmedOutcomes = seeding === 'real' ? realConfirmedOutcomes : null;
  const regularSeasonOdds = simulation && (seeding === 'allPlay' ? simulation.allPlay : simulation.real);
  const odds = isProjected ? regularSeasonOdds : championshipOdds;
  return { bracket, kind, hasLosersBracket, playoffFieldSize, mode, odds, confirmedOutcomes };
}
