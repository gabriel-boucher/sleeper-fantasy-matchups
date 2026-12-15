import { useMemo } from 'react';
import { createScoreForecaster, ForecastSources, ForecastTeamScore } from '../domain/scoreForecast';
import { Matchup, Season } from '../types/models';

export function useScoreForecaster(season: Season, liveMatchups: Matchup[], { projections, remainingGameShares }: ForecastSources): ForecastTeamScore {
  const { completedMatchups, liveWeek, teamUsers, bestLineupContext, players } = season;
  return useMemo(
    () => createScoreForecaster({
      completedMatchups,
      liveMatchups,
      liveWeek,
      teamIds: teamUsers.map(user => user.id),
      projections,
      remainingGameShares,
      bestLineupContext,
      players
    }),
    [completedMatchups, liveMatchups, liveWeek, teamUsers, projections, remainingGameShares, bestLineupContext, players]
  );
}
