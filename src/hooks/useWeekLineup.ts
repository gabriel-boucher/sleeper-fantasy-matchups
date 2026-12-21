import { useMemo } from 'react';
import { getWeekLineup, WeekLineup } from '../domain/lineup';
import { Season, Team } from '../types/models';

type LineupSources = Pick<Season, 'startingSlotNames' | 'bestLineupContext' | 'players'>;

export function useWeekLineup(team: Team | null, { startingSlotNames, bestLineupContext, players }: LineupSources): WeekLineup | null {
  const roster = team?.roster ?? null;
  return useMemo(
    () => (roster ? getWeekLineup(roster, startingSlotNames, bestLineupContext, players) : null),
    [roster, startingSlotNames, bestLineupContext, players]
  );
}
