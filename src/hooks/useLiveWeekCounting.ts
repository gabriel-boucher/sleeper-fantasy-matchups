import { useMemo, useState } from 'react';
import { getCountableLiveWeek, withLiveWeekCounted } from '../domain/liveWeek';
import { Matchup, Season } from '../types/models';
import { readUrlParam } from '../utils/urlParams';
import { useUrlParamsSync } from './useUrlParamsSync';

const LIVE_WEEK_COUNTED_PARAM = '1';

export interface LiveWeekCountingState {
  liveWeek: number | null;
  isLiveWeekCounted: boolean;
  countedSeason: Season;
  setWantsLiveWeekCounted: (isCounted: boolean) => void;
}

export function useLiveWeekCounting(season: Season, liveMatchups: Matchup[]): LiveWeekCountingState {
  const liveWeek = getCountableLiveWeek(season, liveMatchups);
  const [wantsLiveWeekCounted, setWantsLiveWeekCounted] = useState(() => readUrlParam('live') === LIVE_WEEK_COUNTED_PARAM);
  const isLiveWeekCounted = wantsLiveWeekCounted && liveWeek !== null;

  useUrlParamsSync({ live: isLiveWeekCounted ? LIVE_WEEK_COUNTED_PARAM : null });

  const countedSeason = useMemo(
    () => (isLiveWeekCounted ? withLiveWeekCounted(season, liveMatchups) : season),
    [isLiveWeekCounted, season, liveMatchups]
  );

  return { liveWeek, isLiveWeekCounted, countedSeason, setWantsLiveWeekCounted };
}
