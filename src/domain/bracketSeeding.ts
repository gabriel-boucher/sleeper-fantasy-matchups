import { BracketMatchSpec, RosterId, TeamRecord, User, UserId } from '../types/models';
import { compareStandings } from './records';

const FIRST_ROUND = 1;

export function getSeedRosterIds(specs: BracketMatchSpec[]): RosterId[] {
  const ids = specs.flatMap(spec => spec.sources.flatMap(source => (source?.kind === 'seed' ? [source.rosterId] : [])));
  return [...new Set(ids)];
}

export function getByeRosterIds(specs: BracketMatchSpec[]): Set<RosterId> {
  const firstRoundRosterIds = new Set(getSeedRosterIds(specs.filter(spec => spec.round === FIRST_ROUND)));
  return new Set(getSeedRosterIds(specs.filter(spec => spec.round > FIRST_ROUND)).filter(rosterId => !firstRoundRosterIds.has(rosterId)));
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
