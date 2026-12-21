import { LineupPlayerStatusProvider } from '../../context/LineupPlayerStatusProvider';
import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { Season } from '../../types/models';
import { LineupDialog } from './LineupDialog';

interface SelectedLineupProps {
  season: Season;
}

export function SelectedLineup({ season }: SelectedLineupProps) {
  const { teamSeason, lineupWeek } = useSeasonSelectionContext();
  const matchup = [teamSeason.liveMatchup, ...teamSeason.matchups].find(m => m?.week === lineupWeek);
  if (!matchup) return null;

  return (
    <LineupPlayerStatusProvider season={season} week={matchup.week}>
      <LineupDialog season={season} matchup={matchup} />
    </LineupPlayerStatusProvider>
  );
}
