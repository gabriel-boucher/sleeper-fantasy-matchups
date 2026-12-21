import { FIRST_ROUND } from '../constants/playoffs';
import { BracketMatchSpec, Brackets, ByeResults, GameResult, LosersBracketType, PlayoffRoundType, RosterId } from '../types/models';
import { groupBy, range } from '../utils/collections';
import { getLastRound } from './bracketPlay';
import { getEntryRounds } from './bracketSeeding';
import { getRoundWeeks } from './playoffs';

interface ByeFormat {
  firstPlayoffWeek: number;
  roundType: PlayoffRoundType;
  losersBracketType: LosersBracketType;
}

interface ByeWeek {
  week: number;
  rosterId: RosterId;
  result: GameResult;
}

const WINNERS_BYE_RESULT: GameResult = 'win';
const LOSERS_BYE_RESULTS: Record<LosersBracketType, GameResult> = { toiletBowl: 'loss', consolation: 'win' };

export function getByeResults({ winners, losers }: Brackets, format: ByeFormat): ByeResults {
  const byeWeeks = [
    ...getBracketByeWeeks(winners, WINNERS_BYE_RESULT, format),
    ...getBracketByeWeeks(losers, LOSERS_BYE_RESULTS[format.losersBracketType], format)
  ];
  return new Map([...groupBy(byeWeeks, bye => bye.week)].map(([week, byes]) => [week, new Map(byes.map(bye => [bye.rosterId, bye.result]))]));
}

function getBracketByeWeeks(specs: BracketMatchSpec[], result: GameResult, { firstPlayoffWeek, roundType }: ByeFormat): ByeWeek[] {
  const lastRound = getLastRound(specs);

  return [...getEntryRounds(specs)].flatMap(([rosterId, entryRound]) =>
    range(FIRST_ROUND, entryRound - 1)
      .flatMap(round => getRoundWeeks(round, lastRound, firstPlayoffWeek, roundType))
      .map(week => ({ week, rosterId, result }))
  );
}
