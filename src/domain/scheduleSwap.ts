import { Matchup, Season, Team, User, UserId } from '../types/models';
import { getStandings } from './leaderboard';
import { groupByWeek, replaceTeams } from './matchups';
import { isOwnSchedule } from './schedules';

export interface ScheduleSwap {
  user: User;
  scheduleOwner: User;
}

type SlotOccupantFinder = (slotUserId: UserId) => UserId;

export function getScheduleSwap(users: User[], userId: UserId, scheduleOwnerId: UserId): ScheduleSwap | null {
  if (isOwnSchedule(userId, scheduleOwnerId)) return null;
  const user = users.find(candidate => candidate.id === userId);
  const scheduleOwner = users.find(candidate => candidate.id === scheduleOwnerId);
  return user && scheduleOwner ? { user, scheduleOwner } : null;
}

export function withSwappedSchedule(season: Season, { user, scheduleOwner }: ScheduleSwap): Season {
  const getSlotOccupant: SlotOccupantFinder = slotUserId => {
    if (slotUserId === scheduleOwner.id) return user.id;
    return slotUserId === user.id ? scheduleOwner.id : slotUserId;
  };
  const completedMatchups = swapScheduleSlots(season.completedMatchups, getSlotOccupant);
  const hasOfficialStandings = season.officialStandings.size > 0;

  return {
    ...season,
    completedMatchups,
    upcomingMatchups: swapScheduleSlots(season.upcomingMatchups, getSlotOccupant),
    officialStandings: hasOfficialStandings
      ? getStandings(completedMatchups, season.teamUsers, season.hasMedianGame, season.lastRegularSeasonWeek)
      : season.officialStandings
  };
}

function swapScheduleSlots(matchups: Matchup[], getSlotOccupant: SlotOccupantFinder): Matchup[] {
  return [...groupByWeek(matchups).values()].flatMap(weekMatchups => {
    const teamsByUserId = new Map(weekMatchups.map(m => [m.team.user.id, m.team]));
    const getOccupantTeam = (slotTeam: Team) => teamsByUserId.get(getSlotOccupant(slotTeam.user.id)) ?? slotTeam;
    return weekMatchups.map(m => replaceTeams(m, getOccupantTeam));
  });
}
