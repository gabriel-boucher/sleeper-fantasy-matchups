import { SEASON_PHASE_LABELS } from '../../constants/seasonPhases';
import { MatchupsByPhase, splitMatchupsByPhase } from '../../domain/seasonPhase';
import { Matchup } from '../../types/models';

export interface MatchupGroup {
  title: string | null;
  matchups: Matchup[];
  liveMatchup: Matchup | null;
}

export function getMatchupGroups(matchups: Matchup[], liveMatchup: Matchup | null, splitAfterWeek: number | null): MatchupGroup[] {
  return splitIntoGroups(matchups, liveMatchup, splitAfterWeek).filter(hasCards);
}

function splitIntoGroups(matchups: Matchup[], liveMatchup: Matchup | null, splitAfterWeek: number | null): MatchupGroup[] {
  if (splitAfterWeek === null) return [{ title: null, matchups, liveMatchup }];

  const matchupsByPhase = splitMatchupsByPhase(matchups, splitAfterWeek);
  const liveMatchupsByPhase = splitMatchupsByPhase(liveMatchup ? [liveMatchup] : [], splitAfterWeek);
  const toGroup = (phase: keyof MatchupsByPhase): MatchupGroup => ({
    title: SEASON_PHASE_LABELS[phase],
    matchups: matchupsByPhase[phase],
    liveMatchup: liveMatchupsByPhase[phase][0] ?? null
  });
  return [toGroup('regular'), toGroup('playoffs')];
}

function hasCards({ matchups, liveMatchup }: MatchupGroup): boolean {
  return matchups.length > 0 || liveMatchup !== null;
}
