import { FIRST_ROUND } from '../constants/playoffs';
import { BracketMatchSpec, Brackets, GameResult, LosersBracketType, PlayoffRoundType, RosterId, UnopposedWeek, UnopposedWeeks } from '../types/models';
import { range } from '../utils/collections';
import { getLastRound } from './bracketPlay';
import { getEntryRounds } from './bracketSeeding';
import { getRoundWeeks } from './playoffs';

interface PlayoffFormat {
  firstPlayoffWeek: number;
  roundType: PlayoffRoundType;
  losersBracketType: LosersBracketType;
}

const WINNERS_BYE_RESULT: GameResult = 'win';
const LOSERS_BYE_RESULTS: Record<LosersBracketType, GameResult> = { toiletBowl: 'loss', consolation: 'win' };
const ELIMINATED_WEEK: UnopposedWeek = { reason: 'eliminated', result: 'loss' };

export function getUnopposedWeeks({ winners, losers }: Brackets, rosterIds: RosterId[], format: PlayoffFormat): UnopposedWeeks {
  const winnersByes = getByeWeeksByRoster(winners, format);
  const losersByes = getByeWeeksByRoster(losers, format);

  const getUnopposedWeek = (rosterId: RosterId, week: number): UnopposedWeek => {
    if (winnersByes.get(rosterId)?.includes(week)) return { reason: 'bye', result: WINNERS_BYE_RESULT };
    if (losersByes.get(rosterId)?.includes(week)) return { reason: 'bye', result: LOSERS_BYE_RESULTS[format.losersBracketType] };
    return ELIMINATED_WEEK;
  };

  return new Map(
    range(format.firstPlayoffWeek, getLastPlayoffWeek([winners, losers], format)).map(week => [
      week,
      new Map(rosterIds.map(rosterId => [rosterId, getUnopposedWeek(rosterId, week)]))
    ])
  );
}

function getByeWeeksByRoster(specs: BracketMatchSpec[], format: PlayoffFormat): Map<RosterId, number[]> {
  return new Map([...getEntryRounds(specs)].map(([rosterId, entryRound]) => [
    rosterId,
    range(FIRST_ROUND, entryRound - 1).flatMap(round => getBracketRoundWeeks(specs, round, format))
  ]));
}

function getLastPlayoffWeek(brackets: BracketMatchSpec[][], format: PlayoffFormat): number {
  const finalWeeks = brackets
    .filter(specs => specs.length > 0)
    .flatMap(specs => getBracketRoundWeeks(specs, getLastRound(specs), format));
  return Math.max(format.firstPlayoffWeek - 1, ...finalWeeks);
}

function getBracketRoundWeeks(specs: BracketMatchSpec[], round: number, { firstPlayoffWeek, roundType }: PlayoffFormat): number[] {
  return getRoundWeeks(round, getLastRound(specs), firstPlayoffWeek, roundType);
}
