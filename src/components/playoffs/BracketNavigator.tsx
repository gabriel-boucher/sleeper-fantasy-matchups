import { BracketKind } from '../../domain/playoffs';
import { LosersBracketType } from '../../types/models';
import { StepDirection, StepNavigator } from '../common/StepNavigator';
import { BRACKET_LABELS } from './playoffLabels';

interface BracketNavigatorProps {
  kind: BracketKind;
  losersBracketType: LosersBracketType;
  onChange: (kind: BracketKind) => void;
}

function getArrowLabel(direction: StepDirection, kind: BracketKind | undefined): string {
  return kind ? `Show ${BRACKET_LABELS[kind].toLowerCase()}` : `No ${direction} bracket`;
}

export function BracketNavigator({ kind, losersBracketType, onChange }: BracketNavigatorProps) {
  const kinds: BracketKind[] = ['winners', losersBracketType];

  return (
    <StepNavigator
      steps={kinds}
      value={kind}
      onChange={onChange}
      getArrowLabel={getArrowLabel}
      labelClassName="playoff-navigator-label"
    >
      {BRACKET_LABELS[kind]}
    </StepNavigator>
  );
}
