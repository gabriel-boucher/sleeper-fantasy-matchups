import { CSSProperties, ReactNode } from 'react';
import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { getPlayedMatchups } from '../../domain/matchups';
import { Section } from '../common/Section';
import { MatchupCard } from './MatchupCard';
import { getMatchupGroups, MatchupGroup } from './matchupGroups';
import './MatchupList.css';

const COLUMN_COUNT = 2;

interface MatchupListProps {
  splitAfterWeek: number | null;
  headerContent: ReactNode;
}

export function MatchupList({ splitAfterWeek, headerContent }: MatchupListProps) {
  const { matchups, liveMatchup } = useSeasonSelectionContext().teamSeason;
  const groups = getMatchupGroups(getPlayedMatchups(matchups), liveMatchup, splitAfterWeek);

  return (
    <Section title="Weekly matchups" actions={headerContent}>
      {groups.length > 0 ? (
        <div className="matchup-groups">
          {groups.map(group => (
            <div key={group.title ?? 'all'} className="matchup-group">
              {group.title && <h4 className="matchup-group-title">{group.title}</h4>}
              <MatchupGrid group={group} />
            </div>
          ))}
        </div>
      ) : (
        <p className="empty-state">No games played yet this season.</p>
      )}
    </Section>
  );
}

function MatchupGrid({ group: { matchups, liveMatchup } }: { group: MatchupGroup }) {
  const cardCount = matchups.length + (liveMatchup ? 1 : 0);
  const rowsFilledColumnByColumn = { '--matchup-rows': Math.ceil(cardCount / COLUMN_COUNT) } as CSSProperties;

  return (
    <div className="matchup-list" style={rowsFilledColumnByColumn}>
      {matchups.map(matchup => <MatchupCard key={`${matchup.week}-${matchup.team.user.id}`} matchup={matchup} />)}
      {liveMatchup && <MatchupCard matchup={liveMatchup} isLive />}
    </div>
  );
}
