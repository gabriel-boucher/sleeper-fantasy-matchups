import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { NO_TEAM } from '../../domain/teams';
import { Panel } from '../common/Panel';
import { MatchupList } from '../matchups/MatchupList';
import { RecordTiles } from './RecordTiles';
import { SeasonStats } from './SeasonStats';

interface RecordSummaryProps {
  splitAfterWeek: number | null;
}

export function RecordSummary({ splitAfterWeek }: RecordSummaryProps) {
  const { userId } = useSeasonSelectionContext();

  return (
    <Panel title="Season record">
      {userId === NO_TEAM ? (
        <p className="empty-state">Pick a team to see its season.</p>
      ) : (
        <>
          <RecordTiles />
          <MatchupList splitAfterWeek={splitAfterWeek} headerContent={<SeasonStats />} />
        </>
      )}
    </Panel>
  );
}
