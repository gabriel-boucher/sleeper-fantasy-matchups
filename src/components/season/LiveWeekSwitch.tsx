import { Toggle } from '../common/Toggle';
import { FilterPortal } from '../league/FilterPortal';

interface LiveWeekSwitchProps {
  liveWeek: number;
  isCounted: boolean;
  onChange: (isCounted: boolean) => void;
}

export function LiveWeekSwitch({ liveWeek, isCounted, onChange }: LiveWeekSwitchProps) {
  return (
    <FilterPortal name="liveWeek">
      <Toggle label={`Week ${liveWeek}`} shortLabel={`W${liveWeek}`} checked={isCounted} onChange={onChange} />
    </FilterPortal>
  );
}
