import { getBestLineup } from '../../domain/lineup';
import {
  BestLineupContext,
  HeadToHeadMatchup,
  Matchup,
  RosterId,
  Team,
  TeamRoster,
  UnopposedMatchup,
  UnopposedWeeks,
  User,
  UserId,
  WeeklyPoints,
  WeeklyRosters
} from '../../types/models';
import { groupBy } from '../../utils/collections';
import { isScheduled } from './leagueFormat';
import { MatchupDto, MatchupDtosByWeek } from './sleeperDto';

type MatchupWeek = Pick<Matchup, 'week' | 'isFinal'>;

interface MatchupContext {
  rosterOwners: Map<RosterId, User>;
  bestLineupContext: BestLineupContext | null;
  unopposedWeeks: UnopposedWeeks;
}

function toRoster(matchupDto: MatchupDto): TeamRoster | null {
  if (!matchupDto.players || !matchupDto.players_points) return null;
  return {
    starters: matchupDto.starters ?? [],
    players: matchupDto.players,
    playerPoints: matchupDto.players_points,
    playerProjections: null
  };
}

function toBestPoints(roster: TeamRoster | null, scoredPoints: number, context: BestLineupContext | null): number | null {
  if (!context || !roster) return null;
  const best = getBestLineup(context.startingSlots, roster, context.players);
  return Math.max(best.points, scoredPoints);
}

function toTeam(user: User, matchupDto: MatchupDto, context: BestLineupContext | null): Team {
  const roster = toRoster(matchupDto);
  return {
    user,
    points: matchupDto.points,
    bestPoints: toBestPoints(roster, matchupDto.points, context),
    roster,
    projectedPoints: null
  };
}

export function toMatchups(matchupDtos: MatchupDto[], matchupWeek: MatchupWeek, context: MatchupContext): Matchup[] {
  return [...toHeadToHeadMatchups(matchupDtos, matchupWeek, context), ...toUnopposedMatchups(matchupDtos, matchupWeek, context)];
}

function toHeadToHeadMatchups(
  matchupDtos: MatchupDto[],
  { week, isFinal }: MatchupWeek,
  { rosterOwners, bestLineupContext }: MatchupContext
): HeadToHeadMatchup[] {
  const scheduledTeams = matchupDtos.flatMap(matchupDto => {
    const user = rosterOwners.get(matchupDto.roster_id);
    const matchupId = matchupDto.matchup_id;
    return user && matchupId !== null ? [{ matchupId, team: toTeam(user, matchupDto, bestLineupContext) }] : [];
  });
  const teamsByMatchupId = groupBy(scheduledTeams, scheduled => scheduled.matchupId);

  return [...teamsByMatchupId.values()].flatMap(scheduled => {
    const teams = scheduled.map(({ team }) => team);
    return teams.flatMap(team => {
      const opponent = teams.find(other => other.user.id !== team.user.id);
      return opponent ? [{ week, isFinal, team, opponent }] : [];
    });
  });
}

function toUnopposedMatchups(
  matchupDtos: MatchupDto[],
  { week, isFinal }: MatchupWeek,
  { rosterOwners, bestLineupContext, unopposedWeeks }: MatchupContext
): UnopposedMatchup[] {
  const isWeekPaired = matchupDtos.some(isScheduled);
  if (!isWeekPaired) return [];

  const unopposedWeeksByRoster = unopposedWeeks.get(week);
  return matchupDtos.flatMap(matchupDto => {
    const user = rosterOwners.get(matchupDto.roster_id);
    const unopposedWeek = unopposedWeeksByRoster?.get(matchupDto.roster_id);
    return user && unopposedWeek && !isScheduled(matchupDto)
      ? [{ week, isFinal, team: toTeam(user, matchupDto, bestLineupContext), opponent: null, unopposedWeek }]
      : [];
  });
}

function mapCompletedWeeks<T>(
  rosterOwners: Map<RosterId, User>,
  matchupDtosByWeek: MatchupDtosByWeek,
  lastCompletedWeek: number,
  getValue: (matchupDto: MatchupDto) => T | null
): Map<number, Map<UserId, T>> {
  const completedWeeks = [...matchupDtosByWeek].filter(([week]) => week <= lastCompletedWeek);
  return new Map(completedWeeks.map(([week, matchupDtos]) => [
    week,
    new Map(matchupDtos.flatMap(matchupDto => {
      const user = rosterOwners.get(matchupDto.roster_id);
      const value = getValue(matchupDto);
      return user && value !== null ? [[user.id, value] as const] : [];
    }))
  ]));
}

export function toWeeklyRosters(rosterOwners: Map<RosterId, User>, matchupDtosByWeek: MatchupDtosByWeek, lastCompletedWeek: number): WeeklyRosters {
  return mapCompletedWeeks(rosterOwners, matchupDtosByWeek, lastCompletedWeek, toRoster);
}

export function toWeeklyPoints(rosterOwners: Map<RosterId, User>, matchupDtosByWeek: MatchupDtosByWeek, lastCompletedWeek: number): WeeklyPoints {
  return mapCompletedWeeks(rosterOwners, matchupDtosByWeek, lastCompletedWeek, matchupDto => matchupDto.points);
}
