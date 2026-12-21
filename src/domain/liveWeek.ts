import { Matchup, Season } from '../types/models';
import { withLiveResults } from './leaderboard';
import { withLivePoints } from './weeklyPoints';

export function getCountableLiveWeek({ liveWeek }: Season, liveMatchups: Matchup[]): number | null {
  return liveMatchups.length > 0 ? liveWeek : null;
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
