import { useMemo } from 'react';
import { PLAYOFF_ODDS_RANDOM_SEED, PLAYOFF_ODDS_RUN_COUNT } from '../constants/playoffs';
import { BracketInputsByKind, simulateChampionshipOdds } from '../domain/championshipOdds';
import { PlayoffOdds } from '../domain/playoffOdds';
import { ForecastTeamScore } from '../domain/scoreForecast';
import { PlayoffPairing } from '../types/models';
import { createRandom } from '../utils/random';

interface ChampionshipOddsOptions {
  bracketInputs: BracketInputsByKind | null;
  pairing: PlayoffPairing;
  forecastScore: ForecastTeamScore;
  isEnabled: boolean;
}

export function useChampionshipOdds({ bracketInputs, pairing, forecastScore, isEnabled }: ChampionshipOddsOptions): PlayoffOdds[] | null {
  return useMemo(() => {
    if (!isEnabled || !bracketInputs) return null;
    return simulateChampionshipOdds({
      ...bracketInputs,
      pairing,
      forecastScore,
      runCount: PLAYOFF_ODDS_RUN_COUNT,
      random: createRandom(PLAYOFF_ODDS_RANDOM_SEED)
    });
  }, [bracketInputs, pairing, forecastScore, isEnabled]);
}
