import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { NO_TEAM } from '../../domain/teams';
import { Panel } from '../common/Panel';
import { Section } from '../common/Section';
import { MatchupList } from '../matchups/MatchupList';
import { RecordTiles } from '../record/RecordTiles';
import { SeasonStats } from '../record/SeasonStats';

interface SeasonPanelProps {
  splitAfterWeek: number | null;
}

export function SeasonPanel({ splitAfterWeek }: SeasonPanelProps) {
  const { userId } = useSeasonSelectionContext();
  const hasTeam = userId !== NO_TEAM;

  return (
    <Panel label="Season">
      <Section title="Season record">
        {hasTeam ? <RecordTiles /> : <p className="empty-state">Pick a team to see its season.</p>}
      </Section>
      {hasTeam && (
        <Section title="Weekly matchups" actions={<SeasonStats />}>
          <MatchupList splitAfterWeek={splitAfterWeek} />
        </Section>
      )}
    </Panel>
  );
}
