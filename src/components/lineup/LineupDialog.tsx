import { KeyboardEvent } from 'react';
import { useLineupPlayerStatusContext } from '../../context/lineupPlayerStatusContext';
import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { getResult, isHeadToHead } from '../../domain/matchups';
import { useWeekLineup } from '../../hooks/useWeekLineup';
import { Matchup, Season } from '../../types/models';
import { Modal } from '../common/Modal';
import { ModalBody } from '../common/ModalBody';
import { LineupDialogHeader } from './LineupDialogHeader';
import { getBenchRows, getStarterRows } from './lineupRows';
import { LineupSection } from './LineupSection';
import { MatchupStats } from './MatchupStats';
import { TeamScore } from './TeamScore';
import { UnopposedScore } from './UnopposedScore';
import './LineupDialog.css';

const TITLE_ID = 'lineup-dialog-title';

interface LineupDialogProps {
  season: Season;
  matchup: Matchup;
}

export function LineupDialog({ season, matchup }: LineupDialogProps) {
  const { teamSeason, showLineup, closeLineup } = useSeasonSelectionContext();
  const { injuredStarterIds } = useLineupPlayerStatusContext();
  const { week, team, opponent } = matchup;
  const teamLineup = useWeekLineup(team, season);
  const opponentLineup = useWeekLineup(opponent, season);
  const starterRows = getStarterRows(teamLineup, opponentLineup);
  const benchRows = getBenchRows(teamLineup, opponentLineup);
  const result = getResult(matchup);

  function stepWeekWithArrowKeys(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const step = e.key === 'ArrowLeft' ? -1 : 1;
    const weeks = teamSeason.weeksWithMatchupCard;
    const nextWeek = weeks[weeks.indexOf(week) + step];
    if (nextWeek === undefined) return;
    e.preventDefault();
    showLineup(nextWeek);
  }

  return (
    <Modal className="lineup-dialog" labelledBy={TITLE_ID} onClose={closeLineup} onKeyDown={stepWeekWithArrowKeys}>
      <LineupDialogHeader titleId={TITLE_ID} matchup={matchup} />

      <ModalBody>
        <div className="h2h-row h2h-scores">
          <TeamScore team={team} side="left" isAhead={result === 'win'} />
          <span className="h2h-vs" aria-hidden="true">vs</span>
          {isHeadToHead(matchup)
            ? <TeamScore team={matchup.opponent} side="right" isAhead={result === 'loss'} />
            : <UnopposedScore reason={matchup.unopposedWeek.reason} side="right" isAhead={result === 'loss'} />}
        </div>

        <MatchupStats
          team={team}
          opponent={opponent}
          teamLineup={teamLineup}
          opponentLineup={opponentLineup}
          median={result === 'unplayed' ? undefined : teamSeason.weeklyMedians.get(week)}
        />

        {starterRows.length > 0 && (
          <LineupSection title="Starters" rows={starterRows} injuredPlayerIds={injuredStarterIds} />
        )}
        {benchRows.length > 0 && <LineupSection title="Bench" rows={benchRows} />}
      </ModalBody>
    </Modal>
  );
}
