import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { formatPoints } from '../../utils/format';
import './SeasonStats.css';

export function SeasonStats() {
  const { shownScheduleRecord, shownScheduleProjection } = useSeasonSelectionContext().teamSeason;

  return (
    <dl className="season-stats">
      <Stat label="PF" value={formatPoints(shownScheduleRecord.pointsFor)} />
      <Stat label="PA" value={formatPoints(shownScheduleRecord.pointsAgainst)} />
      {shownScheduleProjection !== null && <Stat label="PROJ" value={formatPoints(shownScheduleProjection)} />}
    </dl>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="season-stat">
      <dt className="season-stat-label">{label}</dt>
      <dd className="season-stat-value">{value}</dd>
    </div>
  );
}
