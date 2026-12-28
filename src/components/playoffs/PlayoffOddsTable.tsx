import { ConfirmedOutcome } from '../../domain/playoffClinching';
import { PlayoffOdds } from '../../domain/playoffOdds';
import { UserId } from '../../types/models';
import { getColumnLabel, getSeedHeader, getShownColumns, OddsFormat } from './playoffOddsColumns';
import { PlayoffOddsRow } from './PlayoffOddsRow';
import './PlayoffOddsTable.css';

interface PlayoffOddsTableProps {
  odds: PlayoffOdds[];
  format: OddsFormat;
  confirmedOutcomes: Map<UserId, ConfirmedOutcome> | null;
}

export function PlayoffOddsTable({ odds, format, confirmedOutcomes }: PlayoffOddsTableProps) {
  const columns = getShownColumns(odds, format);
  const headers = [...columns.map(column => ({ label: getColumnLabel(column), hint: column.hint })), getSeedHeader(format.stage)];

  return (
    <div className="data-table-scroll">
      <table className="data-table playoff-odds-table">
        <thead>
          <tr>
            <th scope="col" className="rank">#</th>
            <th scope="col" className="team">Team</th>
            {headers.map(column => (
              <th key={column.label} scope="col" title={column.hint}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {odds.map((teamOdds, i) => (
            <PlayoffOddsRow
              key={teamOdds.user.id}
              odds={teamOdds}
              position={i + 1}
              columns={columns}
              losersBracketType={format.losersBracketType}
              confirmedOutcome={confirmedOutcomes?.get(teamOdds.user.id) ?? null}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
