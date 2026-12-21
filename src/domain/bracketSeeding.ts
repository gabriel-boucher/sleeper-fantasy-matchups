import { FIRST_ROUND } from '../constants/playoffs';
import { BracketMatchSpec, RosterId, TeamRecord, User, UserId } from '../types/models';
import { toMapKeepingFirst } from '../utils/collections';
import { compareStandings } from './records';

export function getSeedRosterIds(specs: BracketMatchSpec[]): RosterId[] {
  const ids = specs.flatMap(spec => spec.sources.flatMap(source => (source?.kind === 'seed' ? [source.rosterId] : [])));
  return [...new Set(ids)];
}

export function getEntryRounds(specs: BracketMatchSpec[]): Map<RosterId, number> {
  const specsByRound = [...specs].sort((a, b) => a.round - b.round);
  return toMapKeepingFirst(specsByRound.flatMap(spec => getSeedRosterIds([spec]).map(rosterId => [rosterId, spec.round] as const)));
}

export function getByeRosterIds(specs: BracketMatchSpec[]): Set<RosterId> {
  return new Set([...getEntryRounds(specs)].filter(([, round]) => round > FIRST_ROUND).map(([rosterId]) => rosterId));
}

export function sortRosterIdsByStandings(
  rosterIds: RosterId[],
  rosterOwners: Map<RosterId, User>,
  standings: Map<UserId, TeamRecord>
): RosterId[] {
  const getRecord = (rosterId: RosterId) => standings.get(rosterOwners.get(rosterId)?.id ?? '');
  return [...rosterIds].sort((a, b) => {
    const recordA = getRecord(a);
    const recordB = getRecord(b);
    if (!recordA || !recordB) return Number(!recordA) - Number(!recordB);
    return compareStandings(recordA, recordB);
  });
}
