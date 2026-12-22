import { ReactNode } from 'react';
import { Panel } from '../common/Panel';
import { Section } from '../common/Section';
import { FilterSlot } from './FilterSlot';
import './FiltersPanel.css';

interface FiltersPanelProps {
  label: string;
  identity: ReactNode;
  leagueFields: ReactNode;
}

export function FiltersPanel({ label, identity, leagueFields }: FiltersPanelProps) {
  return (
    <Panel label={label}>
      {identity}
      <div className="filters-fields">
        <Section title="League">
          <div className="filters-section-fields">{leagueFields}</div>
        </Section>
        <Section title="Team" className="filters-team-section">
          <FilterSlot name="teamFields" className="filters-section-fields" />
        </Section>
        <Section title="Weeks" className="filters-weeks-section">
          <div className="filters-weeks-fields">
            <FilterSlot name="seasonPhase" className="filters-season-phase" />
            <FilterSlot name="liveWeek" className="filters-live-week" />
          </div>
        </Section>
      </div>
    </Panel>
  );
}
