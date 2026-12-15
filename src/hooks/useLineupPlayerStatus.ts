import { useMemo } from 'react';
import { PlayerId, PlayerInfo, Season } from '../types/models';
import { useByeWeekCheck } from './useByeWeekCheck';
import { useMidGameInjuries } from './useMidGameInjuries';

export interface LineupPlayerStatusState {
  showNflTeams: boolean;
  injuredStarterIds: ReadonlySet<PlayerId> | null;
  isOnBye: (player: PlayerInfo | null) => boolean;
}

export function useLineupPlayerStatus(season: Season, week: number): LineupPlayerStatusState {
  const { isCurrentSeason } = season;
  const weeks = useMemo(() => [week], [week]);
  const { data: injuries } = useMidGameInjuries(season, weeks, true);
  const isTeamOnBye = useByeWeekCheck(season, week, isCurrentSeason);

  return useMemo(() => ({
    showNflTeams: isCurrentSeason,
    injuredStarterIds: injuries?.get(week) ?? null,
    isOnBye: player => !!player?.nflTeam && !!isTeamOnBye?.(player.nflTeam)
  }), [isCurrentSeason, injuries, week, isTeamOnBye]);
}
