import { BracketMatchSpec, BracketSource, RosterId } from '../../types/models';
import { BracketMatchDto, BracketSourceDto } from './sleeperDto';

export function toBracketMatchSpecs(matchDtos: BracketMatchDto[]): BracketMatchSpec[] {
  return matchDtos.map(matchDto => ({
    id: matchDto.m,
    round: matchDto.r,
    place: matchDto.p ?? null,
    sources: [
      toSource(matchDto.t1_from, matchDto.t1, matchDto.r, matchDtos),
      toSource(matchDto.t2_from, matchDto.t2, matchDto.r, matchDtos)
    ],
    recordedEntrants: [matchDto.t1, matchDto.t2],
    recordedWinner: matchDto.w ?? null
  }));
}

function toSource(
  from: BracketSourceDto | null | undefined,
  rosterId: RosterId | null,
  round: number,
  matchDtos: BracketMatchDto[]
): BracketSource | null {
  if (from?.w !== undefined) return { kind: 'winner', matchId: from.w };
  if (from?.l !== undefined) return { kind: 'loser', matchId: from.l };
  if (rosterId === null) return null;
  return findPreviousMatchSource(rosterId, round, matchDtos) ?? { kind: 'seed', rosterId };
}

function findPreviousMatchSource(rosterId: RosterId, round: number, matchDtos: BracketMatchDto[]): BracketSource | null {
  const [previousMatch] = matchDtos
    .filter(({ r, w, l }) => r < round && (w === rosterId || l === rosterId))
    .sort((a, b) => b.r - a.r);
  if (!previousMatch) return null;
  return { kind: previousMatch.w === rosterId ? 'winner' : 'loser', matchId: previousMatch.m };
}
