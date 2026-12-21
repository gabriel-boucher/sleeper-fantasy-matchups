import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { RecordTile } from './RecordTile';
import { ScheduleRangeSummary } from './ScheduleRangeSummary';
import './RecordTiles.css';

export function RecordTiles() {
  const { ownScheduleRecord, scheduleRange } = useSeasonSelectionContext().teamSeason;

  return (
    <div className="record-row">
      <RecordTile label="Current record" variant="current" record={ownScheduleRecord} />
      {scheduleRange && <ScheduleRangeSummary range={scheduleRange} />}
    </div>
  );
}
