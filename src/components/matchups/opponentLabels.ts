import { getTeamName } from '../../domain/teams';
import { Matchup } from '../../types/models';

export const BYE_LABEL = 'Bye';

export function getOpponentName({ opponent }: Matchup): string {
  return opponent ? getTeamName(opponent.user) : BYE_LABEL;
}
