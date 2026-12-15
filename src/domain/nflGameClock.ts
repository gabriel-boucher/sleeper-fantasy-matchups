import { NflGameClock } from '../types/models';
import { clamp } from '../utils/math';

const REGULATION_PERIODS = 4;
const SECONDS_PER_PERIOD = 15 * 60;
const SECONDS_PER_GAME = REGULATION_PERIODS * SECONDS_PER_PERIOD;

export const NO_GAME_LEFT = 0;
export const WHOLE_GAME_LEFT = 1;

export function getRemainingGameShare({ phase, period, secondsLeftInPeriod }: NflGameClock): number {
  if (phase === 'notStarted') return WHOLE_GAME_LEFT;
  if (phase === 'final') return NO_GAME_LEFT;
  const secondsLeft = (REGULATION_PERIODS - period) * SECONDS_PER_PERIOD + secondsLeftInPeriod;
  return clamp(secondsLeft / SECONDS_PER_GAME, NO_GAME_LEFT, WHOLE_GAME_LEFT);
}
