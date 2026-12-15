import { useMemo } from 'react';
import { PLAYOFF_ODDS_RANDOM_SEED, PLAYOFF_ODDS_RUN_COUNT } from '../constants/playoffs';
import { PlayoffOdds, simulatePlayoffOdds } from '../domain/playoffOdds';
import { canProjectPlayoffs, PlayoffSeeding } from '../domain/playoffs';
import { ForecastTeamScore } from '../domain/scoreForecast';
import { Season } from '../types/models';
import { createRandom } from '../utils/random';

export interface PlayoffSimulationState {
  real: PlayoffOdds[];
  allPlay: PlayoffOdds[] | null;
}

function useSimulatedOdds(season: Season, seeding: PlayoffSeeding, forecastScore: ForecastTeamScore, isEnabled: boolean): PlayoffOdds[] | null {
  return useMemo(() => {
    if (!isEnabled) return null;
    return simulatePlayoffOdds({
      season,
      seeding,
      forecastScore,
      runCount: PLAYOFF_ODDS_RUN_COUNT,
      random: createRandom(PLAYOFF_ODDS_RANDOM_SEED)
    });
  }, [season, seeding, forecastScore, isEnabled]);
}

export function usePlayoffSimulation(
  season: Season,
  seeding: PlayoffSeeding,
  forecastScore: ForecastTeamScore,
  isEnabled: boolean
): PlayoffSimulationState | null {
  const canSimulate = isEnabled && canProjectPlayoffs(season);
  const real = useSimulatedOdds(season, 'real', forecastScore, canSimulate);
  const allPlay = useSimulatedOdds(season, 'allPlay', forecastScore, canSimulate && seeding === 'allPlay');
  return real && { real, allPlay };
}
