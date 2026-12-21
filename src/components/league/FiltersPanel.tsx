import { ReactNode } from 'react';
import { FilterSlot } from './FilterSlot';
import { FiltersGroup } from './FiltersGroup';
import './FiltersPanel.css';

interface FiltersPanelProps {
  label: string;
  identity: ReactNode;
  leagueFields: ReactNode;
}

export function FiltersPanel({ label, identity, leagueFields }: FiltersPanelProps) {
  return (
    <section className="panel filters-panel" aria-label={label}>
      {identity}
      <div className="filters-fields">
        <FiltersGroup title="League">
          <div className="filters-group-fields">{leagueFields}</div>
        </FiltersGroup>
        <FiltersGroup title="Team" className="filters-team-group">
          <FilterSlot name="teamFields" className="filters-group-fields" />
        </FiltersGroup>
        <FiltersGroup title="Weeks" className="filters-weeks-group">
          <div className="filters-weeks-fields">
            <FilterSlot name="seasonPhase" className="filters-season-phase" />
            <FilterSlot name="liveWeek" className="filters-live-week" />
          </div>
        </FiltersGroup>
      </div>
    </section>
  );
}
