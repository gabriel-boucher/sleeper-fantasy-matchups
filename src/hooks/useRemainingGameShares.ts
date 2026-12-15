import { loadRemainingGameShares } from '../services/nflGameService';
import { RemainingGameShare, Season } from '../types/models';
import { useAsync } from './useAsync';
import { useLiveRefresh } from './useLiveRefresh';

export function useRemainingGameShares(season: Season): RemainingGameShare | null {
  const firstLoad = useAsync(season.liveWeek === null ? null : season, loadRemainingGameShares).data ?? null;
  return useLiveRefresh(season, loadRemainingGameShares, firstLoad);
}
