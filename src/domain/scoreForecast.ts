import { DEFAULT_WEEK_COUNT } from '../constants/weeks';
import {
  BestLineupContext,
  Matchup,
  PlayerDirectory,
  PlayerId,
  PlayerProjections,
  RemainingGameShare,
  Season,
  TeamRoster,
  UserId,
  WeeklyProjections
} from '../types/models';
import { range } from '../utils/collections';
import { sumBy } from '../utils/math';
import { withMemo } from '../utils/memo';
import { drawNormal, Random } from '../utils/random';
import { getBestLineup, getFilledStarters } from './lineup';
import { NO_GAME_LEFT, WHOLE_GAME_LEFT } from './nflGameClock';
import {
  CERTAIN_TO_PLAY,
  drawPlayerPoints,
  getPlayChance,
  getSpreadCalibration,
  getSpreadRatio,
  PlayerOutlook,
  toPlayerOutlook
} from './playerOutlook';
import { getProjectionMissModels, getTeamScoringModels } from './scoringModel';

const FORECAST_HORIZON_WEEKS = 3;
const NO_MISS = 0;

export type ScoreForecast =
  | { kind: 'teamTotal'; mean: number; spread: number }
  | { kind: 'players'; baseline: number; players: PlayerOutlook[] };

export type ForecastTeamScore = (userId: UserId, week: number) => ScoreForecast;
export type DrawTeamScore = (userId: UserId, week: number) => number;

export interface ForecastSources {
  projections: WeeklyProjections | null;
  remainingGameShares: RemainingGameShare | null;
}

export interface ScoreForecastInputs extends ForecastSources {
  completedMatchups: Matchup[];
  liveMatchups: Matchup[];
  liveWeek: number | null;
  teamIds: UserId[];
  bestLineupContext: BestLineupContext | null;
  players: PlayerDirectory | null;
}

interface PlayerModel {
  players: PlayerDirectory | null;
  spreadCalibration: number;
}

interface TeamWeek {
  roster: TeamRoster;
  weekProjections: PlayerProjections;
  projectedMiss: number;
}

interface ProjectedWeek extends TeamWeek {
  usesInjuryStatus: boolean;
}

export function getUpcomingForecastWeeks({ isCurrentSeason, liveWeek }: Season, completedWeeks: number[]): number[] {
  if (!isCurrentSeason) return [];
  const firstUpcomingWeek = (liveWeek ?? Math.max(0, ...completedWeeks)) + 1;
  const lastForecastWeek = Math.min(firstUpcomingWeek + FORECAST_HORIZON_WEEKS - 1, DEFAULT_WEEK_COUNT);
  return firstUpcomingWeek > lastForecastWeek ? [] : range(firstUpcomingWeek, lastForecastWeek);
}

export function createScoreForecaster(inputs: ScoreForecastInputs): ForecastTeamScore {
  const { liveMatchups, liveWeek, teamIds, projections, players } = inputs;
  const finishedMatchups = inputs.completedMatchups.filter(m => m.isFinal);
  const historyModels = getTeamScoringModels(finishedMatchups, teamIds);
  const missModels = getProjectionMissModels(finishedMatchups, teamIds);
  const playerModel: PlayerModel = { players, spreadCalibration: getSpreadCalibration(finishedMatchups, players) };
  const injuryStatusWeek = liveWeek ?? Math.max(0, ...finishedMatchups.map(m => m.week)) + 1;
  const latestRosters = getLatestRosters([...finishedMatchups, ...liveMatchups]);
  const liveTeams = new Map(liveMatchups.filter(m => m.week === liveWeek).map(m => [m.team.user.id, m.team]));

  const forecast = (userId: UserId, week: number): ScoreForecast => {
    const historyForecast: ScoreForecast = { kind: 'teamTotal', ...historyModels.get(userId)! };
    const projectedMiss = missModels?.get(userId)?.mean ?? NO_MISS;
    const weekProjections = projections?.get(week);
    if (!weekProjections) return historyForecast;

    const liveTeam = week === liveWeek ? liveTeams.get(userId) : undefined;
    if (liveTeam?.roster) {
      return toLiveForecast(liveTeam.points, { roster: liveTeam.roster, weekProjections, projectedMiss }, playerModel, inputs);
    }

    const roster = latestRosters.get(userId);
    if (!roster) return historyForecast;
    const usesInjuryStatus = week === injuryStatusWeek;
    return toProjectedForecast({ roster, weekProjections, projectedMiss, usesInjuryStatus }, playerModel, inputs.bestLineupContext);
  };

  return withMemo(forecast, (userId, week) => `${week}:${userId}`);
}

export function createTeamScoreDrawer(forecastScore: ForecastTeamScore, random: Random): DrawTeamScore {
  return (userId, week) => {
    const forecast = forecastScore(userId, week);
    const points = forecast.kind === 'teamTotal'
      ? drawNormal(random, forecast.mean, forecast.spread)
      : forecast.baseline + sumBy(forecast.players, player => drawPlayerPoints(player, random));
    return Math.max(0, points);
  };
}

function getLatestRosters(matchups: Matchup[]): Map<UserId, TeamRoster> {
  const latestFirst = [...matchups].sort((a, b) => b.week - a.week);
  const rosters = new Map<UserId, TeamRoster>();
  latestFirst.forEach(({ team }) => {
    if (team.roster && !rosters.has(team.user.id)) rosters.set(team.user.id, team.roster);
  });
  return rosters;
}

function toProjectedForecast(
  { roster, weekProjections, projectedMiss, usesInjuryStatus }: ProjectedWeek,
  { players, spreadCalibration }: PlayerModel,
  bestLineupContext: BestLineupContext | null
): ScoreForecast {
  const getPlayChanceOf = (id: PlayerId) => (usesInjuryStatus ? getPlayChance(players?.get(id)) : CERTAIN_TO_PLAY);
  const lineup = getProjectedLineup(roster, id => (weekProjections[id] ?? 0) * getPlayChanceOf(id), bestLineupContext);
  return {
    kind: 'players',
    baseline: projectedMiss,
    players: lineup.map(id => toPlayerOutlook({
      expectedPoints: weekProjections[id] ?? 0,
      spreadRatio: getSpreadRatio(players?.get(id)) * spreadCalibration,
      playChance: getPlayChanceOf(id)
    }))
  };
}

function getProjectedLineup(roster: TeamRoster, getExpectedPoints: (id: PlayerId) => number, bestLineupContext: BestLineupContext | null): PlayerId[] {
  if (!bestLineupContext) return getFilledStarters(roster.starters);
  const playerPoints = Object.fromEntries([...roster.players, ...roster.starters].map(id => [id, getExpectedPoints(id)]));
  return [...getBestLineup(bestLineupContext.startingSlots, { ...roster, playerPoints }, bestLineupContext.players).playerIds];
}

function toLiveForecast(
  pointsSoFar: number,
  { roster, weekProjections, projectedMiss }: TeamWeek,
  { players, spreadCalibration }: PlayerModel,
  { remainingGameShares }: ForecastSources
): ScoreForecast {
  const starters = getFilledStarters(roster.starters);
  const getShareLeft = (id: PlayerId) => {
    const nflTeam = players?.get(id)?.nflTeam;
    if (remainingGameShares && nflTeam) return remainingGameShares(nflTeam);
    return roster.playerPoints[id] ? NO_GAME_LEFT : WHOLE_GAME_LEFT;
  };

  const fullProjection = sumBy(starters, id => weekProjections[id] ?? 0);
  const remainingProjection = sumBy(starters, id => (weekProjections[id] ?? 0) * getShareLeft(id));
  const remainingShare = fullProjection > 0 ? remainingProjection / fullProjection : NO_GAME_LEFT;

  return {
    kind: 'players',
    baseline: pointsSoFar + projectedMiss * remainingShare,
    players: starters.flatMap(id => {
      const shareLeft = getShareLeft(id);
      const projected = weekProjections[id] ?? 0;
      if (shareLeft <= NO_GAME_LEFT || projected <= 0) return [];
      const player = players?.get(id);
      return [toPlayerOutlook({
        expectedPoints: projected * shareLeft,
        spreadRatio: getSpreadRatio(player) * spreadCalibration / Math.sqrt(shareLeft),
        playChance: shareLeft === WHOLE_GAME_LEFT ? getPlayChance(player) : CERTAIN_TO_PLAY
      })];
    })
  };
}
