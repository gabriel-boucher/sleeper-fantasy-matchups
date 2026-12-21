import { BENCH_SLOT, LineupPlayer, WeekLineup } from '../../domain/lineup';

export interface LineupRow {
  slot: string;
  left: LineupPlayer | null;
  right: LineupPlayer | null;
}

export function getStarterRows(left: WeekLineup | null, right: WeekLineup | null): LineupRow[] {
  const leftStarters = left?.starters ?? [];
  const rightStarters = right?.starters ?? [];
  return pairSideBySide(leftStarters, rightStarters, i => leftStarters[i]?.slot ?? rightStarters[i]?.slot ?? '');
}

export function getBenchRows(left: WeekLineup | null, right: WeekLineup | null): LineupRow[] {
  return pairSideBySide(left?.bench ?? [], right?.bench ?? [], () => BENCH_SLOT);
}

function pairSideBySide(left: LineupPlayer[], right: LineupPlayer[], getSlot: (index: number) => string): LineupRow[] {
  return Array.from({ length: Math.max(left.length, right.length) }, (_, i) => ({
    slot: getSlot(i),
    left: left[i] ?? null,
    right: right[i] ?? null
  }));
}
