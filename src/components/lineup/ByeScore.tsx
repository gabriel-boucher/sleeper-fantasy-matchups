import { BYE_LABEL } from '../matchups/opponentLabels';
import { ScoreSide } from './ScoreSide';
import { Side } from './side';

interface ByeScoreProps {
  side: Side;
  isAhead: boolean;
}

export function ByeScore({ side, isAhead }: ByeScoreProps) {
  return (
    <ScoreSide side={side} isAhead={isAhead}>
      <span className="h2h-team-name h2h-bye">{BYE_LABEL}</span>
    </ScoreSide>
  );
}
