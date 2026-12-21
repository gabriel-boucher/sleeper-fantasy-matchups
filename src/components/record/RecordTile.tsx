import { RecordTileVariant } from '../../constants/recordTiles';
import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { formatRecord } from '../../domain/records';
import { TeamRecord } from '../../types/models';
import './RecordTile.css';

interface RecordTileProps {
  label: string;
  record: TeamRecord;
  scheduleOwnerName?: string;
  variant: RecordTileVariant;
}

export function RecordTile({ label, record, scheduleOwnerName, variant }: RecordTileProps) {
  const { activeTile, selectTile } = useSeasonSelectionContext();
  const isActive = activeTile === variant;

  return (
    <button
      type="button"
      className={`record-tile ${variant} ${isActive ? 'active' : ''}`}
      aria-pressed={isActive}
      onClick={() => selectTile(variant)}
      title="Show these matchups"
    >
      <span className="record-tile-label">{label}</span>
      <span className="record-tile-value">{formatRecord(record)}</span>
      <span className="record-tile-schedule">
        {scheduleOwnerName ? `${scheduleOwnerName}'s schedule` : 'Own schedule'}
      </span>
    </button>
  );
}
