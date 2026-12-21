import { useMemo } from 'react';
import { ScheduleSwap, withSwappedSchedule } from '../domain/scheduleSwap';
import { Season } from '../types/models';

export function useScheduleSwappedSeason(season: Season, scheduleSwap: ScheduleSwap | null): Season {
  return useMemo(() => (scheduleSwap ? withSwappedSchedule(season, scheduleSwap) : season), [season, scheduleSwap]);
}
