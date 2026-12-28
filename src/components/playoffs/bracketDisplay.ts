import { BracketKind, PlayoffTeam } from '../../domain/playoffs';
import { UserId } from '../../types/models';

export interface BracketDisplay {
  kind: BracketKind;
  showsSeedChanges: boolean;
  selectedUserId?: UserId;
}

export function getSelectedClass(team: PlayoffTeam | null, { selectedUserId }: BracketDisplay): string {
  return team?.user.id === selectedUserId ? 'selected' : '';
}
