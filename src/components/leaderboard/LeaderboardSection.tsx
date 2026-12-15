import { useMemo, useState } from 'react';
import {
  COLUMN_GROUP_KEYS,
  COLUMN_GROUPS_HIDDEN_BY_DEFAULT,
  HIDDEN_COLUMN_GROUPS_STORAGE_KEY
} from '../../constants/leaderboardColumnGroups';
import { FIRST_WEEK } from '../../constants/weeks';
import { useTeamSelectionContext } from '../../context/teamSelectionContext';
import { getAllPlayLeaderboard, getLeaderboardWeeks } from '../../domain/leaderboard';
import { DEFAULT_SORT } from '../../domain/leaderboardSort';
import { useMidGameInjuries } from '../../hooks/useMidGameInjuries';
import { useStoredSet } from '../../hooks/useStoredSet';
import { useUrlParamsSync } from '../../hooks/useUrlParamsSync';
import { Season } from '../../types/models';
import { readUrlParam } from '../../utils/urlParams';
import { Segment, SegmentedControl } from '../common/SegmentedControl';
import { WeekNavigator } from '../common/WeekNavigator';
import { Leaderboard } from './Leaderboard';
import { getColumnState } from './leaderboardColumns';
import { WeeklyTrend } from './WeeklyTrend';

type LeaderboardView = 'season' | 'week';

const VIEWS: Segment<LeaderboardView>[] = [
  { value: 'season', label: 'Season' },
  { value: 'week', label: 'Week by week' }
];

const NO_WEEK = 0;

interface LeaderboardSectionProps {
  season: Season;
}

function readWeekFromUrl(weeks: number[]): number | null {
  const linkedWeek = Number(readUrlParam('week'));
  return weeks.includes(linkedWeek) ? linkedWeek : null;
}

export function LeaderboardSection({ season }: LeaderboardSectionProps) {
  const { completedMatchups: matchups, teamUsers, lastRegularSeasonWeek, officialStandings, hasMedianGame } = season;

  const weeks = useMemo(() => getLeaderboardWeeks(matchups, lastRegularSeasonWeek), [matchups, lastRegularSeasonWeek]);
  const latestWeek = weeks[weeks.length - 1] ?? NO_WEEK;

  const [linkedWeek] = useState(() => readWeekFromUrl(weeks));
  const [view, setView] = useState<LeaderboardView>(linkedWeek ? 'week' : 'season');
  const [selectedWeek, setSelectedWeek] = useState(linkedWeek ?? latestWeek);
  const week = weeks.includes(selectedWeek) ? selectedWeek : latestWeek;

  useUrlParamsSync({ week: view === 'week' ? String(week) : null });

  const hiddenGroups = useStoredSet(HIDDEN_COLUMN_GROUPS_STORAGE_KEY, COLUMN_GROUP_KEYS, COLUMN_GROUPS_HIDDEN_BY_DEFAULT);
  const { data: injuries, loading: isLoadingInjuries } = useMidGameInjuries(season, weeks, !hiddenGroups.keys.has('injuries'));
  const [sort, setSort] = useState(DEFAULT_SORT);

  const entries = useMemo(() => {
    if (view === 'week') {
      return getAllPlayLeaderboard(matchups, teamUsers, { from: week, to: week }, { hasMedianGame, injuries });
    }
    return getAllPlayLeaderboard(
      matchups,
      teamUsers,
      { from: FIRST_WEEK, to: lastRegularSeasonWeek },
      { officialStandings, hasMedianGame, injuries }
    );
  }, [view, week, matchups, teamUsers, lastRegularSeasonWeek, officialStandings, hasMedianGame, injuries]);

  const columnState = useMemo(
    () => getColumnState(entries, { isLoadingInjuries }, hiddenGroups.keys, sort),
    [entries, isLoadingInjuries, hiddenGroups.keys, sort]
  );
  const { selectedUserId } = useTeamSelectionContext();
  const selectedUser = teamUsers.find(user => user.id === selectedUserId) ?? null;

  if (weeks.length === 0) return null;

  return (
    <Leaderboard
      entries={entries}
      viewControls={<SegmentedControl label="Leaderboard view" segments={VIEWS} value={view} onChange={setView} />}
      weekNavigator={view === 'week' && <WeekNavigator weeks={weeks} week={week} onChange={setSelectedWeek} />}
      hiddenGroups={hiddenGroups}
      columnState={columnState}
      onSortChange={setSort}
      footer={selectedUser && (
        <WeeklyTrend
          matchups={matchups}
          user={selectedUser}
          columns={columnState.availableColumns}
          hasMedianGame={hasMedianGame}
          injuries={injuries}
        />
      )}
    />
  );
}
