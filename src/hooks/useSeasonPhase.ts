import { useMemo, useState } from 'react';
import { DEFAULT_SEASON_PHASE, SeasonPhase } from '../constants/seasonPhases';
import { getPhaseMatchups, isSeasonPhase, MatchupsByPhase, withSeasonPhase } from '../domain/seasonPhase';
import { Matchup, Season } from '../types/models';
import { readUrlParam } from '../utils/urlParams';
import { useUrlParamsSync } from './useUrlParamsSync';

export interface SeasonPhaseOptions {
  season: Season;
  completedByPhase: MatchupsByPhase;
  liveByPhase: MatchupsByPhase;
}

export interface SeasonPhaseState {
  phase: SeasonPhase;
  hasPlayoffGames: boolean;
  phaseSeason: Season;
  phaseLiveMatchups: Matchup[];
  setWantedPhase: (phase: SeasonPhase) => void;
}

function readPhaseFromUrl(): SeasonPhase {
  const linkedPhase = readUrlParam('phase');
  return isSeasonPhase(linkedPhase) ? linkedPhase : DEFAULT_SEASON_PHASE;
}

export function useSeasonPhase({ season, completedByPhase, liveByPhase }: SeasonPhaseOptions): SeasonPhaseState {
  const hasPlayoffGames = completedByPhase.playoffs.length > 0 || liveByPhase.playoffs.length > 0;
  const [wantedPhase, setWantedPhase] = useState(readPhaseFromUrl);
  const phase = hasPlayoffGames ? wantedPhase : DEFAULT_SEASON_PHASE;

  useUrlParamsSync({ phase: phase === DEFAULT_SEASON_PHASE ? null : phase });

  const phaseSeason = useMemo(() => withSeasonPhase(season, completedByPhase, phase), [season, completedByPhase, phase]);
  const phaseLiveMatchups = useMemo(() => getPhaseMatchups(liveByPhase, phase), [liveByPhase, phase]);

  return { phase, hasPlayoffGames, phaseSeason, phaseLiveMatchups, setWantedPhase };
}
