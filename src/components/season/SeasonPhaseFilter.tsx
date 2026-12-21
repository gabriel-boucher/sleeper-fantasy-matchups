import { SEASON_PHASE_LABELS, SEASON_PHASES, SeasonPhase } from '../../constants/seasonPhases';
import { Segment, SegmentedControl } from '../common/SegmentedControl';
import { FilterPortal } from '../league/FilterPortal';

const PHASES: Segment<SeasonPhase>[] = SEASON_PHASES.map(phase => ({ value: phase, label: SEASON_PHASE_LABELS[phase] }));

interface SeasonPhaseFilterProps {
  phase: SeasonPhase;
  onChange: (phase: SeasonPhase) => void;
}

export function SeasonPhaseFilter({ phase, onChange }: SeasonPhaseFilterProps) {
  return (
    <FilterPortal name="seasonPhase">
      <SegmentedControl label="Weeks counted" segments={PHASES} value={phase} onChange={onChange} />
    </FilterPortal>
  );
}
