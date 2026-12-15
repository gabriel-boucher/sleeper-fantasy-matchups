import { Matchup, Season } from '../types/models';
import { withLiveResults } from './leaderboard';
import { withLivePoints } from './weeklyPoints';

export function getCountableLiveWeek({ liveWeek, lastRegularSeasonWeek }: Season, liveMatchups: Matchup[]): number | null {
  const isRegularSeasonWeekInProgress = liveWeek !== null && liveWeek <= lastRegularSeasonWeek && liveMatchups.length > 0;
  return isRegularSeasonWeekInProgress ? liveWeek : null;
}

export function withLiveWeekCounted(season: Season, liveMatchups: Matchup[]): Season {
  return {
    ...season,
    completedMatchups: [...season.completedMatchups, ...liveMatchups],
    upcomingMatchups: season.upcomingMatchups.filter(m => m.week !== season.liveWeek),
    completedWeeklyPoints: withLivePoints(season.completedWeeklyPoints, liveMatchups),
    officialStandings: withLiveResults(season.officialStandings, liveMatchups, season.hasMedianGame)
  };
}
