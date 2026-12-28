import { ConfirmedOutcome } from '../../domain/playoffClinching';
import { LosersBracketType } from '../../types/models';
import { CheckCircleIcon } from '../icons/CheckCircleIcon';
import { DashCircleIcon } from '../icons/DashCircleIcon';
import './ConfirmedOutcomeBadge.css';

const CLINCHED_DESCRIPTION = 'Clinched a playoff spot';
const ELIMINATED_DESCRIPTIONS: Record<LosersBracketType, string> = {
  toiletBowl: 'Out of the playoffs: headed to the toilet bowl',
  consolation: 'Out of the playoffs: headed to the consolation bracket'
};

interface ConfirmedOutcomeBadgeProps {
  outcome: ConfirmedOutcome;
  losersBracketType: LosersBracketType;
}

export function ConfirmedOutcomeBadge({ outcome, losersBracketType }: ConfirmedOutcomeBadgeProps) {
  const description = outcome === 'playoffs' ? CLINCHED_DESCRIPTION : ELIMINATED_DESCRIPTIONS[losersBracketType];
  return (
    <span className={`confirmed-outcome-badge ${outcome}`} role="img" title={description} aria-label={description}>
      {outcome === 'playoffs' ? <CheckCircleIcon /> : <DashCircleIcon />}
    </span>
  );
}
