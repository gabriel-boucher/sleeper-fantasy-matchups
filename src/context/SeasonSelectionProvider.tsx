import { ReactNode } from 'react';
import { SeasonSelectionOptions, useSeasonSelection } from '../hooks/useSeasonSelection';
import { SeasonSelectionContext } from './seasonSelectionContext';
import { TeamSelectionProvider } from './TeamSelectionProvider';

interface SeasonSelectionProviderProps extends SeasonSelectionOptions {
  children: ReactNode;
}

export function SeasonSelectionProvider({ children, ...options }: SeasonSelectionProviderProps) {
  const selection = useSeasonSelection(options);
  return (
    <SeasonSelectionContext.Provider value={selection}>
      <TeamSelectionProvider selectedUserId={selection.userId} selectTeam={selection.selectTeam}>
        {children}
      </TeamSelectionProvider>
    </SeasonSelectionContext.Provider>
  );
}
