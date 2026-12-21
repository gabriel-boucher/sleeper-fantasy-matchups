import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { getResult, MatchupResult } from '../../domain/matchups';
import { getGameResult } from '../../domain/records';
import { getTeamName } from '../../domain/teams';
import { GameResult, Matchup, Team } from '../../types/models';
import { formatPoints } from '../../utils/format';
import { TickingPoints } from '../common/TickingPoints';
import { BYE_LABEL, getOpponentName } from './opponentLabels';
import { RESULT_LABELS } from './resultLabels';
import './MatchupCard.css';

const MEDIAN_OUTCOMES: Record<GameResult, string> = {
  win: 'won',
  loss: 'lost',
  tie: 'tied'
};

interface MatchupCardProps {
  matchup: Matchup;
  isLive?: boolean;
}

export function MatchupCard({ matchup, isLive = false }: MatchupCardProps) {
  const { teamSeason, showLineup } = useSeasonSelectionContext();
  const { week, team, opponent } = matchup;
  const result = getResult(matchup);
  const hasStarted = result !== 'unplayed';
  const median = teamSeason.weeklyMedians.get(week);

  return (
    <div className={`matchup-card ${isLive ? 'live' : result}`}>
      <button
        type="button"
        className="matchup-card-open"
        onClick={() => showLineup(week)}
        title="Show lineup"
        aria-label={`Show week ${week} lineups: ${getTeamName(team.user)} vs ${getOpponentName(matchup)}`}
      />
      <span className="matchup-week">
        <span className="matchup-week-label">Week</span>
        <span className="matchup-week-number">{week}</span>
      </span>
      <span className="matchup-teams">
        <TeamRow team={team} isAhead={result === 'win'} />
        {opponent ? <TeamRow team={opponent} isAhead={result === 'loss'} /> : <ByeRow />}
      </span>
      <span className="matchup-result">
        {isLive ? <LiveBadge hasStarted={hasStarted} /> : <ResultBadge result={result} />}
        {median !== undefined && hasStarted && <MedianValue median={median} points={team.points} />}
      </span>
    </div>
  );
}

function ResultBadge({ result }: { result: MatchupResult }) {
  return <span className="result-badge" aria-label={result}>{RESULT_LABELS[result]}</span>;
}

function LiveBadge({ hasStarted }: { hasStarted: boolean }) {
  const status = hasStarted ? 'Live' : 'Upcoming';
  return (
    <span className={hasStarted ? 'live-chip' : 'result-badge'} aria-label={status} title={status}>
      {hasStarted ? 'Live' : RESULT_LABELS.unplayed}
    </span>
  );
}

function MedianValue({ median, points }: { median: number; points: number }) {
  const result = getGameResult(points, median);
  const outcome = MEDIAN_OUTCOMES[result];
  return (
    <span className={`matchup-median ${result}`} title={`League median this week (${outcome} against it)`}>
      <span className="visually-hidden">Median </span>
      {formatPoints(median)}
      <span className="visually-hidden"> ({outcome})</span>
    </span>
  );
}

function ByeRow() {
  return (
    <span className="matchup-team matchup-bye">
      <span className="team-name">{BYE_LABEL}</span>
    </span>
  );
}

function TeamRow({ team, isAhead }: { team: Team; isAhead: boolean }) {
  return (
    <span className={`matchup-team ${isAhead ? 'winner' : ''}`}>
      <span className="team-name">{getTeamName(team.user)}</span>
      <TickingPoints className="team-points" points={team.points} />
    </span>
  );
}
