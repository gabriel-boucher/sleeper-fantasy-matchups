import { loadByeWeekCheck, toNflWeekKey } from '../services/nflGameService';
import { ByeWeekCheck, Season } from '../types/models';
import { useAsync } from './useAsync';

export function useByeWeekCheck({ nflSeason }: Season, week: number | null, isEnabled: boolean): ByeWeekCheck | null {
  const nflWeekKey = isEnabled && week !== null ? toNflWeekKey(nflSeason, week) : null;
  return useAsync(nflWeekKey, loadByeWeekCheck).data;
}
