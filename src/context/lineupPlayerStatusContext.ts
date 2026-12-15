import { createContext, useContext } from 'react';
import { LineupPlayerStatusState } from '../hooks/useLineupPlayerStatus';

export const LineupPlayerStatusContext = createContext<LineupPlayerStatusState | null>(null);

export function useLineupPlayerStatusContext(): LineupPlayerStatusState {
  const status = useContext(LineupPlayerStatusContext);
  if (!status) throw new Error('useLineupPlayerStatusContext must be used inside a LineupPlayerStatusProvider');
  return status;
}
