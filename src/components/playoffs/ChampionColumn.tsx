import { FinalPlace, PlayoffTeam } from '../../domain/playoffs';
import { TeamIdentity } from '../common/TeamIdentity';
import { BracketDisplay } from './bracketDisplay';
import { getBracketCell, getHeaderCell } from './bracketGrid';
import { FinalStandings } from './FinalStandings';
import { BRACKET_TROPHIES, getChampionTitle, TO_BE_DECIDED } from './playoffLabels';

const PLACEMENT_ROW_COUNT = 1;

interface ChampionColumnProps {
  champion: PlayoffTeam | null;
  championPlace: number;
  finalStandings: FinalPlace[];
  column: number;
  rowCount: number;
  display: BracketDisplay;
}

export function ChampionColumn({ champion, championPlace, finalStandings, column, rowCount, display }: ChampionColumnProps) {
  const { kind } = display;
  const hasDecidedPlaces = finalStandings.some(place => place.team);
  const rows = { start: 0, end: champion ? rowCount + PLACEMENT_ROW_COUNT : rowCount };

  return (
    <>
      <h3 className="playoff-round-title" style={getHeaderCell(column)}>
        {getChampionTitle(kind, championPlace)}
      </h3>
      <div className="playoff-cell playoff-end" style={getBracketCell(column, rows)}>
        <div className={`playoff-champion ${kind} ${champion ? '' : 'pending'}`}>
          <span className="playoff-trophy" aria-hidden="true">{BRACKET_TROPHIES[kind]}</span>
          {champion ? (
            <>
              <TeamIdentity user={champion.user} nameClassName="playoff-champion-name" />
              <span className="playoff-champion-seed">Seed {champion.seed}</span>
            </>
          ) : (
            <span className="playoff-champion-seed">{TO_BE_DECIDED}</span>
          )}
        </div>
        {hasDecidedPlaces && <FinalStandings places={finalStandings} display={display} />}
      </div>
    </>
  );
}
