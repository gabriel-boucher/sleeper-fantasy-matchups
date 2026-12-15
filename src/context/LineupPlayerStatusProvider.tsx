import { ReactNode } from 'react';
import { useLineupPlayerStatus } from '../hooks/useLineupPlayerStatus';
import { Season } from '../types/models';
import { LineupPlayerStatusContext } from './lineupPlayerStatusContext';

interface LineupPlayerStatusProviderProps {
  season: Season;
  week: number;
  children: ReactNode;
}

export function LineupPlayerStatusProvider({ season, week, children }: LineupPlayerStatusProviderProps) {
  const status = useLineupPlayerStatus(season, week);
  return <LineupPlayerStatusContext.Provider value={status}>{children}</LineupPlayerStatusContext.Provider>;
}
