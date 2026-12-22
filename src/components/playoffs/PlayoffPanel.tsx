import { useState } from 'react';
import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { BracketKind, PlayoffSeeding } from '../../domain/playoffs';
import { ForecastSources } from '../../domain/scoreForecast';
import { usePlayoffs } from '../../hooks/usePlayoffs';
import { Matchup, Season } from '../../types/models';
import { Panel } from '../common/Panel';
import { Section } from '../common/Section';
import { Segment, SegmentedControl } from '../common/SegmentedControl';
import { BracketDisplay } from './bracketDisplay';
import { BracketNavigator } from './BracketNavigator';
import { PlayoffBracketGrid } from './PlayoffBracketGrid';
import { getPlayoffSectionHint, getPlayoffSectionTitle } from './playoffLabels';
import { getOddsStage } from './playoffOddsColumns';
import { PlayoffOddsTable } from './PlayoffOddsTable';
import './PlayoffPanel.css';

const SEEDINGS: Segment<PlayoffSeeding>[] = [
  { value: 'real', label: 'Real bracket' },
  { value: 'allPlay', label: 'All-play seeds' }
];

interface PlayoffPanelProps {
  season: Season;
  liveMatchups: Matchup[];
  forecastSources: ForecastSources;
}

export function PlayoffPanel({ season, liveMatchups, forecastSources }: PlayoffPanelProps) {
  const { userId, scheduleSwap } = useSeasonSelectionContext();
  const [seeding, setSeeding] = useState<PlayoffSeeding>('real');
  const [requestedKind, setRequestedKind] = useState<BracketKind>('winners');
  const { bracket, kind, hasToiletBowl, mode, odds, confirmedOutcomes } =
    usePlayoffs({ season, liveMatchups, forecastSources, seeding, requestedKind, scheduleSwap });

  if (!bracket) return null;

  const display: BracketDisplay = {
    isToiletBowl: kind === 'toiletBowl',
    showsSeedChanges: seeding === 'allPlay',
    selectedUserId: userId,
    teamCount: season.rosterOwners.size
  };

  return (
    <Panel label="Playoffs">
      <Section
        title={getPlayoffSectionTitle(mode, season, scheduleSwap)}
        titleHint={getPlayoffSectionHint(mode, season, scheduleSwap)}
        actions={<SegmentedControl label="Playoff seeding" segments={SEEDINGS} value={seeding} onChange={setSeeding} />}
      >
        <div className="playoff-section-body">
          {hasToiletBowl && <BracketNavigator kind={kind} onChange={setRequestedKind} />}
          <PlayoffBracketGrid bracket={bracket} display={display} />
        </div>
      </Section>
      {odds && odds.length > 0 && (
        <Section title="Playoff odds">
          <PlayoffOddsTable odds={odds} stage={getOddsStage(mode)} confirmedOutcomes={confirmedOutcomes} />
        </Section>
      )}
    </Panel>
  );
}
