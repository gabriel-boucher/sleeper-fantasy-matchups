import { ReactNode } from 'react';
import { ColumnGroupKey } from '../../constants/leaderboardColumnGroups';
import { LeaderboardEntry } from '../../domain/leaderboard';
import { byRecord, byValue, DEFAULT_SORT, Sort, SortableColumn, SortOrder } from '../../domain/leaderboardSort';
import { formatPoints } from '../../utils/format';
import { BenchValue, InjuryLossValue, ProjectedPointsValue, ScheduleStrengthValue } from './LeaderboardCells';

export interface Column extends SortableColumn {
  key: string;
  group: ColumnGroupKey;
  label: ReactNode;
  title: string;
  render: (entry: LeaderboardEntry) => ReactNode;
}

const ALL_PLAY_RECORD_ORDERS = byRecord(e => e.allPlayRecord.wins, e => e.allPlayRecord.losses, e => e.allPlayRecord.pointsFor);
const ACTUAL_RECORD_ORDERS = byRecord(e => e.actualRecord.wins, e => e.actualRecord.losses, e => e.actualRecord.pointsFor);

function sortedByOwnValue(key: string, value: SortOrder['value']): SortableColumn {
  return { sortKey: key, sortOrders: byValue(value), showsSortArrows: true };
}

export interface ColumnLoadingState {
  isLoadingInjuries: boolean;
}

export interface ColumnState {
  availableColumns: Column[];
  columns: Column[];
  activeSort: Sort;
  isEveryAvailableColumnHidden: boolean;
}

export function getColumnState(
  entries: LeaderboardEntry[],
  loadingState: ColumnLoadingState,
  hiddenGroups: ReadonlySet<ColumnGroupKey>,
  sort: Sort
): ColumnState {
  const availableColumns = getColumns(entries, loadingState);
  const columnsLeftShown = availableColumns.filter(column => !hiddenGroups.has(column.group));
  const isEveryAvailableColumnHidden = columnsLeftShown.length === 0;
  const columns = isEveryAvailableColumnHidden ? availableColumns : columnsLeftShown;
  const isSortColumnShown = columns.some(column => column.sortKey === sort.key);
  return { availableColumns, columns, activeSort: isSortColumnShown ? sort : DEFAULT_SORT, isEveryAvailableColumnHidden };
}

function getColumns(entries: LeaderboardEntry[], { isLoadingInjuries }: ColumnLoadingState): Column[] {
  const hasAllPlayTies = entries.some(e => e.allPlayRecord.ties > 0);
  const hasActualTies = entries.some(e => e.actualRecord.ties > 0);
  const hasBench = entries.some(e => e.bench !== null);
  const hasProjections = entries.some(e => e.projectedPoints !== null);

  const columns: (Column | false)[] = [
    {
      key: 'allPlayWins',
      group: 'allPlayRecord',
      label: <>W<sub>T</sub></>,
      title: "All-play wins: against every team's score, every week. Sorts most wins (▼) or most losses (▲) first",
      sortKey: 'allPlayRecord',
      sortOrders: ALL_PLAY_RECORD_ORDERS,
      showsSortArrows: true,
      render: e => e.allPlayRecord.wins
    },
    {
      key: 'allPlayLosses',
      group: 'allPlayRecord',
      label: <>L<sub>T</sub></>,
      title: "All-play losses: against every team's score, every week. Sorts with all-play wins",
      sortKey: 'allPlayRecord',
      sortOrders: ALL_PLAY_RECORD_ORDERS,
      showsSortArrows: false,
      render: e => e.allPlayRecord.losses
    },
    hasAllPlayTies && {
      key: 'allPlayTies',
      group: 'allPlayRecord',
      label: <>T<sub>T</sub></>,
      title: 'All-play ties',
      ...sortedByOwnValue('allPlayTies', e => e.allPlayRecord.ties),
      render: e => e.allPlayRecord.ties
    },
    {
      key: 'wins',
      group: 'actualRecord',
      label: 'W',
      title: 'Actual wins (median wins included where the league uses them). Sorts most wins (▼) or most losses (▲) first',
      sortKey: 'actualRecord',
      sortOrders: ACTUAL_RECORD_ORDERS,
      showsSortArrows: true,
      render: e => e.actualRecord.wins
    },
    {
      key: 'losses',
      group: 'actualRecord',
      label: 'L',
      title: 'Actual losses (median losses included where the league uses them). Sorts with actual wins',
      sortKey: 'actualRecord',
      sortOrders: ACTUAL_RECORD_ORDERS,
      showsSortArrows: false,
      render: e => e.actualRecord.losses
    },
    hasActualTies && {
      key: 'ties',
      group: 'actualRecord',
      label: 'T',
      title: 'Actual ties',
      ...sortedByOwnValue('ties', e => e.actualRecord.ties),
      render: e => e.actualRecord.ties
    },
    {
      key: 'pointsFor',
      group: 'pointsFor',
      label: 'PF',
      title: 'Points for',
      ...sortedByOwnValue('pointsFor', e => e.allPlayRecord.pointsFor),
      render: e => formatPoints(e.allPlayRecord.pointsFor)
    },
    {
      key: 'pointsAgainst',
      group: 'pointsAgainst',
      label: 'PA',
      title: 'Points against',
      ...sortedByOwnValue('pointsAgainst', e => e.allPlayRecord.pointsAgainst),
      render: e => formatPoints(e.allPlayRecord.pointsAgainst)
    },
    hasProjections && {
      key: 'projected',
      group: 'projected',
      label: 'Proj',
      title: 'Projected points: what the starting lineups were projected to score',
      ...sortedByOwnValue('projected', e => e.projectedPoints),
      render: e => <ProjectedPointsValue projectedPoints={e.projectedPoints} />
    },
    hasBench && {
      key: 'bench',
      group: 'bench',
      label: 'Bench',
      title: 'Points left on the bench: best possible lineup minus points actually scored',
      ...sortedByOwnValue('bench', e => e.bench?.pointsLeft ?? null),
      render: e => <BenchValue bench={e.bench} />
    },
    {
      key: 'injuries',
      group: 'injuries',
      label: 'Inj',
      title: 'Points lost to injuries: projection minus points scored, for starters who got hurt mid-game and did not return (from ESPN play-by-play)',
      ...sortedByOwnValue('injuries', e => e.injuryLoss?.pointsLost ?? null),
      render: e => <InjuryLossValue injuryLoss={e.injuryLoss} isLoading={isLoadingInjuries} />
    },
    {
      key: 'scheduleStrength',
      group: 'scheduleStrength',
      label: 'SOS',
      title: "Strength of schedule: opponents' points per game vs. the league average",
      ...sortedByOwnValue('scheduleStrength', e => e.scheduleStrength?.difference ?? null),
      render: e => <ScheduleStrengthValue strength={e.scheduleStrength} />
    }
  ];

  return columns.filter((column): column is Column => column !== false);
}
