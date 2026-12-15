import { loadLiveMatchups } from '../services/seasonService';
import { Matchup, Season } from '../types/models';
import { useLiveRefresh } from './useLiveRefresh';

export function useLiveMatchups(season: Season): Matchup[] {
  return useLiveRefresh(season, loadLiveMatchups, season.liveMatchups);
}
