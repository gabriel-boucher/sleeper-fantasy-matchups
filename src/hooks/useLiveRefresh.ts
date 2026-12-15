import { useEffect, useState } from 'react';
import { Season } from '../types/models';

const REFRESH_INTERVAL_MS = 60_000;

interface Refreshed<T> {
  season: Season;
  value: T;
}

const keepLastValue = () => undefined;

export function useLiveRefresh<T>(season: Season, loadWithStableIdentity: (season: Season) => Promise<T>, beforeFirstRefresh: T): T {
  const [refreshed, setRefreshed] = useState<Refreshed<T> | null>(null);

  useEffect(() => {
    if (season.liveWeek === null) return;
    let isStale = false;

    const interval = setInterval(() => {
      if (document.hidden) return;
      loadWithStableIdentity(season).then(
        value => { if (!isStale) setRefreshed({ season, value }); },
        keepLastValue
      );
    }, REFRESH_INTERVAL_MS);

    return () => {
      isStale = true;
      clearInterval(interval);
    };
  }, [season, loadWithStableIdentity]);

  return refreshed?.season === season ? refreshed.value : beforeFirstRefresh;
}
