import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { ScheduleRange, ScheduleRecord } from '../../domain/schedules';
import { getTeamName } from '../../domain/teams';
import { RecordTile } from './RecordTile';
import './ScheduleRangeSummary.css';

interface ScheduleRangeSummaryProps {
  range: ScheduleRange;
}

export function ScheduleRangeSummary({ range: { best, worst } }: ScheduleRangeSummaryProps) {
  const { userId } = useSeasonSelectionContext();
  const getScheduleOwnerName = ({ scheduleOwner }: ScheduleRecord) => (scheduleOwner.id === userId ? undefined : getTeamName(scheduleOwner));

  return (
    <div className="schedule-range">
      <RecordTile label="Best record" variant="best" record={best.record} scheduleOwnerName={getScheduleOwnerName(best)} />
      <RecordTile label="Worst record" variant="worst" record={worst.record} scheduleOwnerName={getScheduleOwnerName(worst)} />
    </div>
  );
}
