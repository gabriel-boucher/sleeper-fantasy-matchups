import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { getTeamName } from '../../domain/teams';
import { Matchup } from '../../types/models';
import { CloseButton } from '../common/CloseButton';
import { WeekNavigator } from '../common/WeekNavigator';
import { getOpponentName } from '../matchups/opponentLabels';

interface LineupDialogHeaderProps {
  titleId: string;
  matchup: Matchup;
}

export function LineupDialogHeader({ titleId, matchup }: LineupDialogHeaderProps) {
  const { teamSeason, showLineup, closeLineup } = useSeasonSelectionContext();
  const { week, team } = matchup;

  return (
    <header className="lineup-dialog-header">
      <h2 id={titleId} className="visually-hidden">
        Week {week}: {getTeamName(team.user)} vs {getOpponentName(matchup)}
      </h2>
      <div className="lineup-dialog-week">
        <WeekNavigator weeks={teamSeason.weeksWithMatchupCard} week={week} onChange={showLineup} />
        {matchup === teamSeason.liveMatchup && <span className="live-chip">Live</span>}
      </div>
      <CloseButton onClick={closeLineup} />
    </header>
  );
}
