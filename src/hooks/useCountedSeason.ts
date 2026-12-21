import { DEFAULT_SEASON_PHASE } from '../constants/seasonPhases';
import { Season } from '../types/models';
import { LiveWeekCountingState, useLiveWeekCounting } from './useLiveWeekCounting';
import { SeasonPhaseOptions, SeasonPhaseState, useSeasonPhase } from './useSeasonPhase';

export interface CountedSeasonState {
  seasonPhase: SeasonPhaseState;
  liveWeekCounting: LiveWeekCountingState;
  countedRegularSeason: Season;
}

export function useCountedSeason(options: SeasonPhaseOptions): CountedSeasonState {
  const seasonPhase = useSeasonPhase(options);
  const liveWeekCounting = useLiveWeekCounting(seasonPhase.phaseSeason, seasonPhase.phaseLiveMatchups);
  const isRegularSeasonShown = seasonPhase.phase === DEFAULT_SEASON_PHASE;

  return {
    seasonPhase,
    liveWeekCounting,
    countedRegularSeason: isRegularSeasonShown ? liveWeekCounting.countedSeason : options.season
  };
}
