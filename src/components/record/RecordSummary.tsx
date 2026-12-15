import { RecordTileVariant } from '../../constants/recordTiles';
import { ScheduleRange } from '../../domain/schedules';
import { Matchup, TeamRecord, UserId } from '../../types/models';
import { formatPoints } from '../../utils/format';
import { Panel } from '../common/Panel';
import { MatchupList } from '../matchups/MatchupList';
import { RecordTile } from './RecordTile';
import { ScheduleRangeSummary } from './ScheduleRangeSummary';
import './RecordSummary.css';

interface RecordDetailsProps {
  userId: UserId;
  matchups: Matchup[];
  liveMatchup: Matchup | null;
  onSelectMatchup: (matchup: Matchup) => void;
  ownScheduleRecord: TeamRecord;
  shownScheduleRecord: TeamRecord;
  shownScheduleProjection: number | null;
  weeklyMedians: Map<number, number>;
  scheduleRange: ScheduleRange | null;
  activeTile: RecordTileVariant | null;
  onSelectTile: (tile: RecordTileVariant) => void;
}

interface RecordSummaryProps extends Omit<RecordDetailsProps, 'matchups'> {
  matchups: Matchup[] | null;
}

export function RecordSummary({ matchups, ...detailsProps }: RecordSummaryProps) {
  return (
    <Panel title="Season record">
      {matchups
        ? <RecordDetails matchups={matchups} {...detailsProps} />
        : <p className="empty-state">Pick a team to see its season.</p>}
    </Panel>
  );
}

function RecordDetails({
  userId,
  matchups,
  liveMatchup,
  onSelectMatchup,
  ownScheduleRecord,
  shownScheduleRecord,
  shownScheduleProjection,
  weeklyMedians,
  scheduleRange,
  activeTile,
  onSelectTile
}: RecordDetailsProps) {
  return (
    <>
      <div className="record-row">
        <RecordTile
          label="Current record"
          variant="current"
          record={ownScheduleRecord}
          isActive={activeTile === 'current'}
          onClick={() => onSelectTile('current')}
        />
        {scheduleRange && (
          <ScheduleRangeSummary range={scheduleRange} userId={userId} activeTile={activeTile} onSelectTile={onSelectTile} />
        )}
      </div>

      <MatchupList
        matchups={matchups}
        liveMatchup={liveMatchup}
        weeklyMedians={weeklyMedians}
        onSelectMatchup={onSelectMatchup}
        headerContent={
          <dl className="season-stats">
            <Stat label="PF" value={formatPoints(shownScheduleRecord.pointsFor)} />
            <Stat label="PA" value={formatPoints(shownScheduleRecord.pointsAgainst)} />
            {shownScheduleProjection !== null && <Stat label="PROJ" value={formatPoints(shownScheduleProjection)} />}
          </dl>
        }
      />
    </>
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
