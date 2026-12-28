import { isHeadToHead } from '../../domain/matchups';
import { getTeamName } from '../../domain/teams';
import { Matchup, UnopposedReason } from '../../types/models';

export const UNOPPOSED_LABELS: Record<UnopposedReason, string> = {
  bye: 'Bye',
  eliminated: 'Eliminated'
};

export function getOpponentName(matchup: Matchup): string {
  return isHeadToHead(matchup) ? getTeamName(matchup.opponent.user) : UNOPPOSED_LABELS[matchup.unopposedWeek.reason];
}
