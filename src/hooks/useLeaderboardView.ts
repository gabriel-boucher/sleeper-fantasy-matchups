import { useMemo, useState } from 'react';
import { FIRST_WEEK } from '../constants/weeks';
import { WeekRange } from '../domain/leaderboard';
import { readUrlParam } from '../utils/urlParams';
import { useUrlParamsSync } from './useUrlParamsSync';

export type LeaderboardView = 'season' | 'week';

export interface LeaderboardViewState {
  view: LeaderboardView;
  week: number;
  weekRange: WeekRange;
  setView: (view: LeaderboardView) => void;
  setWeek: (week: number) => void;
}

const NO_WEEK = 0;

function readWeekFromUrl(weeks: number[]): number | null {
  const linkedWeek = Number(readUrlParam('week'));
  return weeks.includes(linkedWeek) ? linkedWeek : null;
}

export function useLeaderboardView(weeks: number[]): LeaderboardViewState {
  const latestWeek = weeks[weeks.length - 1] ?? NO_WEEK;
  const [linkedWeek] = useState(() => readWeekFromUrl(weeks));
  const [view, setView] = useState<LeaderboardView>(linkedWeek ? 'week' : 'season');
  const [selectedWeek, setSelectedWeek] = useState(linkedWeek ?? latestWeek);
  const week = weeks.includes(selectedWeek) ? selectedWeek : latestWeek;

  useUrlParamsSync({ week: view === 'week' ? String(week) : null });

  const weekRange = useMemo(
    () => (view === 'week' ? { from: week, to: week } : { from: FIRST_WEEK, to: latestWeek }),
    [view, week, latestWeek]
  );

  return { view, week, weekRange, setView, setWeek: setSelectedWeek };
}
