import { useMemo, useState } from 'react';
import {
  COLUMN_GROUP_KEYS,
  COLUMN_GROUPS_HIDDEN_BY_DEFAULT,
  HIDDEN_COLUMN_GROUPS_STORAGE_KEY
} from '../../constants/leaderboardColumnGroups';
import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { getAllPlayLeaderboard } from '../../domain/leaderboard';
import { DEFAULT_SORT } from '../../domain/leaderboardSort';
import { getWeeks } from '../../domain/matchups';
import { LeaderboardView, useLeaderboardView } from '../../hooks/useLeaderboardView';
import { useMidGameInjuries } from '../../hooks/useMidGameInjuries';
import { useScheduleSwappedSeason } from '../../hooks/useScheduleSwappedSeason';
import { useStoredSet } from '../../hooks/useStoredSet';
import { Season } from '../../types/models';
import { Panel } from '../common/Panel';
import { Segment, SegmentedControl } from '../common/SegmentedControl';
import { WeekNavigator } from '../common/WeekNavigator';
import { Leaderboard } from './Leaderboard';
import { getColumnState } from './leaderboardColumns';
import { WeeklyTrend } from './WeeklyTrend';

const VIEWS: Segment<LeaderboardView>[] = [
  { value: 'season', label: 'Season' },
  { value: 'week', label: 'Week by week' }
];

interface LeaderboardPanelProps {
  season: Season;
}

export function LeaderboardPanel({ season }: LeaderboardPanelProps) {
  const { userId, scheduleSwap } = useSeasonSelectionContext();
  const swappedSeason = useScheduleSwappedSeason(season, scheduleSwap);
  const { completedMatchups, teamUsers, lastRegularSeasonWeek, officialStandings, hasMedianGame } = swappedSeason;

  const weeks = useMemo(() => getWeeks(completedMatchups), [completedMatchups]);
  const { view, week, weekRange, setView, setWeek } = useLeaderboardView(weeks);

  const hiddenGroups = useStoredSet(HIDDEN_COLUMN_GROUPS_STORAGE_KEY, COLUMN_GROUP_KEYS, COLUMN_GROUPS_HIDDEN_BY_DEFAULT);
  const { data: injuries, loading: isLoadingInjuries } = useMidGameInjuries(season, weeks, !hiddenGroups.keys.has('injuries'));
  const [sort, setSort] = useState(DEFAULT_SORT);

  const entries = useMemo(
    () => getAllPlayLeaderboard(completedMatchups, teamUsers, weekRange, {
      officialStandings: view === 'season' ? officialStandings : undefined,
      hasMedianGame,
      lastMedianGameWeek: lastRegularSeasonWeek,
      injuries
    }),
    [completedMatchups, teamUsers, weekRange, view, officialStandings, hasMedianGame, lastRegularSeasonWeek, injuries]
  );

  const columnState = useMemo(
    () => getColumnState(entries, { isLoadingInjuries }, hiddenGroups.keys, sort),
    [entries, isLoadingInjuries, hiddenGroups.keys, sort]
  );
  const selectedUser = teamUsers.find(user => user.id === userId);

  if (weeks.length === 0) return null;

  return (
    <Panel label="Leaderboard">
      <Leaderboard
        entries={entries}
        viewControls={<SegmentedControl label="Leaderboard view" segments={VIEWS} value={view} onChange={setView} />}
        weekNavigator={view === 'week' && <WeekNavigator weeks={weeks} week={week} onChange={setWeek} />}
        hiddenGroups={hiddenGroups}
        columnState={columnState}
        onSortChange={setSort}
      />
      {selectedUser && (
        <WeeklyTrend season={swappedSeason} user={selectedUser} columns={columnState.availableColumns} injuries={injuries} />
      )}
    </Panel>
  );
}
