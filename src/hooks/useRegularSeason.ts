import { useMemo } from 'react';
import { getRegularSeasonMatchups } from '../domain/matchups';
import { withProjections } from '../domain/projections';
import { ForecastSources } from '../domain/scoreForecast';
import { Matchup, Season, WeeklyProjections } from '../types/models';
import { useLiveMatchups } from './useLiveMatchups';
import { useProjections } from './useProjections';
import { useRemainingGameShares } from './useRemainingGameShares';

function toProjectedRegularSeason(matchups: Matchup[], lastRegularSeasonWeek: number, projections: WeeklyProjections | null): Matchup[] {
  const regularSeason = getRegularSeasonMatchups(matchups, lastRegularSeasonWeek);
  return projections ? withProjections(regularSeason, projections) : regularSeason;
}

export interface RegularSeasonState {
  season: Season;
  liveMatchups: Matchup[];
  allLiveMatchups: Matchup[];
  forecastSources: ForecastSources;
}

export function useRegularSeason(loadedSeason: Season): RegularSeasonState {
  const projections = useProjections(loadedSeason);
  const remainingGameShares = useRemainingGameShares(loadedSeason);
  const refreshedLiveMatchups = useLiveMatchups(loadedSeason);
  const { lastRegularSeasonWeek } = loadedSeason;

  const season = useMemo(
    () => ({
      ...loadedSeason,
      completedMatchups: toProjectedRegularSeason(loadedSeason.completedMatchups, loadedSeason.lastRegularSeasonWeek, projections)
    }),
    [loadedSeason, projections]
  );

  const liveMatchups = useMemo(
    () => toProjectedRegularSeason(refreshedLiveMatchups, lastRegularSeasonWeek, projections),
    [refreshedLiveMatchups, lastRegularSeasonWeek, projections]
  );

  const forecastSources = useMemo(() => ({ projections, remainingGameShares }), [projections, remainingGameShares]);

  return { season, liveMatchups, allLiveMatchups: refreshedLiveMatchups, forecastSources };
}
