import { SEASON_PHASES, SeasonPhase } from '../constants/seasonPhases';
import { Matchup, Season } from '../types/models';
import { getPlayoffMatchups, getRegularSeasonMatchups } from './matchups';

export type MatchupsByPhase = Record<Exclude<SeasonPhase, 'combined'>, Matchup[]>;

export function isSeasonPhase(value: string | null): value is SeasonPhase {
  return SEASON_PHASES.some(phase => phase === value);
}

export function splitMatchupsByPhase(matchups: Matchup[], lastRegularSeasonWeek: number): MatchupsByPhase {
  return {
    regular: getRegularSeasonMatchups(matchups, lastRegularSeasonWeek),
    playoffs: getPlayoffMatchups(matchups, lastRegularSeasonWeek)
  };
}

export function getPhaseMatchups(matchupsByPhase: MatchupsByPhase, phase: SeasonPhase): Matchup[] {
  return phase === 'combined' ? [...matchupsByPhase.regular, ...matchupsByPhase.playoffs] : matchupsByPhase[phase];
}

export function withSeasonPhase(season: Season, completedByPhase: MatchupsByPhase, phase: SeasonPhase): Season {
  if (phase === 'regular') return season;
  return { ...season, completedMatchups: getPhaseMatchups(completedByPhase, phase), officialStandings: new Map() };
}
