import { GameResult, HeadToHeadMatchup, Matchup, Team, TeamRecord, UserId } from '../types/models';
import { groupBy } from '../utils/collections';
import { getMedian } from '../utils/math';
import { addGame, addRecords, addResult, createEmptyRecord, getGameResult } from './records';

export type MatchupResult = GameResult | 'unplayed';

export function getMatchupsFor(matchups: Matchup[], userId: UserId): Matchup[] {
  return matchups
    .filter(m => m.team.user.id === userId)
    .sort((a, b) => a.week - b.week);
}

export function getRegularSeasonMatchups(matchups: Matchup[], lastRegularSeasonWeek: number): Matchup[] {
  return matchups.filter(m => m.week <= lastRegularSeasonWeek);
}

export function getPlayoffMatchups(matchups: Matchup[], lastRegularSeasonWeek: number): Matchup[] {
  return matchups.filter(m => m.week > lastRegularSeasonWeek);
}

export function getWeeks(matchups: Matchup[]): number[] {
  return [...new Set(matchups.map(m => m.week))].sort((a, b) => a - b);
}

export function groupByWeek(matchups: Matchup[]): Map<number, Matchup[]> {
  return groupBy(matchups, m => m.week);
}

function getScoresByWeek(matchups: Matchup[]): Map<number, number[]> {
  return new Map([...groupByWeek(matchups)].map(([week, weekMatchups]) => [week, weekMatchups.map(m => m.team.points)]));
}

export function hasAnyPoints(scores: number[]): boolean {
  return scores.some(points => points > 0);
}

export function isHeadToHead(matchup: Matchup): matchup is HeadToHeadMatchup {
  return matchup.opponent !== null;
}

function isUnplayed({ isFinal, team, opponent }: Matchup): boolean {
  return !isFinal && team.points === 0 && (opponent?.points ?? 0) === 0;
}

function getPlayedResult(matchup: Matchup): GameResult {
  return isHeadToHead(matchup) ? getGameResult(matchup.team.points, matchup.opponent.points) : matchup.unopposedWeek.result;
}

export function getResult(matchup: Matchup): MatchupResult {
  return isUnplayed(matchup) ? 'unplayed' : getPlayedResult(matchup);
}

export function getPlayedMatchups(matchups: Matchup[]): Matchup[] {
  return matchups.filter(m => !isUnplayed(m));
}

export function getRecord(matchups: Matchup[]): TeamRecord {
  return getPlayedMatchups(matchups).reduce(addMatchup, createEmptyRecord());
}

export function addMatchup(record: TeamRecord, matchup: Matchup): TeamRecord {
  if (isHeadToHead(matchup)) return addGame(record, matchup.team.points, matchup.opponent.points);
  addResult(record, matchup.unopposedWeek.result);
  record.pointsFor += matchup.team.points;
  return record;
}

export function getWeeklyMedians(matchups: Matchup[], lastRegularSeasonWeek: number): Map<number, number> {
  const scoresByWeek = getScoresByWeek(getRegularSeasonMatchups(matchups, lastRegularSeasonWeek));
  return new Map([...scoresByWeek].map(([week, scores]) => [week, getMedian(scores)]));
}

export function getMedianRecord(matchups: Matchup[], userId: UserId, lastRegularSeasonWeek: number): TeamRecord {
  const medians = getWeeklyMedians(matchups, lastRegularSeasonWeek);

  return getPlayedMatchups(getMatchupsFor(matchups, userId)).reduce((record, m) => {
    const median = medians.get(m.week);
    return median === undefined ? record : addResult(record, getGameResult(m.team.points, median));
  }, createEmptyRecord());
}

export function getRecordWithMedianGames(matchups: Matchup[], userId: UserId, hasMedianGame: boolean, lastWeek: number): TeamRecord {
  const headToHead = getRecord(getMatchupsFor(matchups, userId));
  return hasMedianGame ? addRecords(headToHead, getMedianRecord(matchups, userId, lastWeek)) : headToHead;
}

export function replaceTeams(matchup: Matchup, getReplacement: (team: Team) => Team): Matchup {
  const team = getReplacement(matchup.team);
  return isHeadToHead(matchup) ? { ...matchup, team, opponent: getReplacement(matchup.opponent) } : { ...matchup, team };
}

export function mapMatchupTeams(matchups: Matchup[], transform: (team: Team, week: number) => Team): Matchup[] {
  const transformedTeams = new Map<Team, Team>();
  const transformOnce = (team: Team, week: number): Team => {
    if (!transformedTeams.has(team)) transformedTeams.set(team, transform(team, week));
    return transformedTeams.get(team)!;
  };
  return matchups.map(m => replaceTeams(m, team => transformOnce(team, m.week)));
}
