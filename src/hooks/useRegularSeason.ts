import { useMemo } from 'react';
import { withProjections } from '../domain/projections';
import { ForecastSources } from '../domain/scoreForecast';
import { MatchupsByPhase, splitMatchupsByPhase } from '../domain/seasonPhase';
import { Matchup, Season, WeeklyProjections } from '../types/models';
import { useLiveMatchups } from './useLiveMatchups';
import { useProjections } from './useProjections';
import { useRemainingGameShares } from './useRemainingGameShares';

export interface RegularSeasonState {
  season: Season;
  completedByPhase: MatchupsByPhase;
  liveByPhase: MatchupsByPhase;
  allLiveMatchups: Matchup[];
  forecastSources: ForecastSources;
}

function useProjectedMatchupsByPhase(
  matchups: Matchup[],
  projections: WeeklyProjections | null,
  lastRegularSeasonWeek: number
): MatchupsByPhase {
  return useMemo(
    () => splitMatchupsByPhase(projections ? withProjections(matchups, projections) : matchups, lastRegularSeasonWeek),
    [matchups, projections, lastRegularSeasonWeek]
  );
}

export function useRegularSeason(loadedSeason: Season): RegularSeasonState {
  const projections = useProjections(loadedSeason);
  const remainingGameShares = useRemainingGameShares(loadedSeason);
  const allLiveMatchups = useLiveMatchups(loadedSeason);
  const { completedMatchups, lastRegularSeasonWeek } = loadedSeason;

  const completedByPhase = useProjectedMatchupsByPhase(completedMatchups, projections, lastRegularSeasonWeek);
  const liveByPhase = useProjectedMatchupsByPhase(allLiveMatchups, projections, lastRegularSeasonWeek);

  const season = useMemo(() => ({ ...loadedSeason, completedMatchups: completedByPhase.regular }), [loadedSeason, completedByPhase]);
  const forecastSources = useMemo(() => ({ projections, remainingGameShares }), [projections, remainingGameShares]);

  return { season, completedByPhase, liveByPhase, allLiveMatchups, forecastSources };
}
