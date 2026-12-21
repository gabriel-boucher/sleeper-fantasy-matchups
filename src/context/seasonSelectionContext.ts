import { createContext, useContext } from 'react';
import { SeasonSelectionState } from '../hooks/useSeasonSelection';

export const SeasonSelectionContext = createContext<SeasonSelectionState | null>(null);

export function useSeasonSelectionContext(): SeasonSelectionState {
  const selection = useContext(SeasonSelectionContext);
  if (!selection) throw new Error('useSeasonSelectionContext must be used inside a SeasonSelectionProvider');
  return selection;
}
