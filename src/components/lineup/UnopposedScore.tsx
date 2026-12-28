import { UnopposedReason } from '../../types/models';
import { UNOPPOSED_LABELS } from '../matchups/opponentLabels';
import { ScoreSide } from './ScoreSide';
import { Side } from './side';

interface UnopposedScoreProps {
  reason: UnopposedReason;
  side: Side;
  isAhead: boolean;
}

export function UnopposedScore({ reason, side, isAhead }: UnopposedScoreProps) {
  return (
    <ScoreSide side={side} isAhead={isAhead}>
      <span className="h2h-team-name h2h-unopposed">{UNOPPOSED_LABELS[reason]}</span>
    </ScoreSide>
  );
}
