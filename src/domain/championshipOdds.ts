import { BracketMatchSpec, PlayoffPairing, RosterId, UserId, WeeklyPoints } from '../types/models';
import { Random } from '../utils/random';
import {
  BracketPlayRules,
  findFinal,
  getLastRound,
  isFirstAdvancing,
  MatchOutcome,
  Pair,
  playBracket,
  toOutcome,
  withInferredSources
} from './bracketPlay';
import { getByeRosterIds, getSeedRosterIds } from './bracketSeeding';
import { PlayoffOdds } from './playoffOdds';
import { BracketSeats, BracketSlot, getBracketSeats, getRoundWeeks, isLowerScoreAdvancing, PlayoffInputs } from './playoffs';
import { createTeamScoreDrawer, ForecastTeamScore } from './scoreForecast';

export interface BracketInputsByKind {
  winners: PlayoffInputs;
  losers: PlayoffInputs | null;
}

export interface ChampionshipOddsInputs extends BracketInputsByKind {
  pairing: PlayoffPairing;
  forecastScore: ForecastTeamScore;
  runCount: number;
  random: Random;
}

interface SimulatedBracket {
  specs: BracketMatchSpec[];
  seats: BracketSeats;
  final: BracketMatchSpec | undefined;
  weeksByRound: Map<number, number[]>;
  lowerScoreAdvances: boolean;
  entrantRosterIds: Set<RosterId>;
  byeRosterIds: Set<RosterId>;
}

type GetRoundPoints = (slot: BracketSlot, weeks: number[]) => number;

export function simulateChampionshipOdds({ winners, losers, pairing, forecastScore, runCount, random }: ChampionshipOddsInputs): PlayoffOdds[] {
  const winnersBracket = toSimulatedBracket(winners);
  if (!winnersBracket || runCount <= 0) return [];
  const losersBracket = losers && toSimulatedBracket(losers);

  const { rosterOwners, weeklyPoints, liveWeek } = winners;
  const drawTeamScore = createTeamScoreDrawer(forecastScore, random);
  const getRoundPoints: GetRoundPoints = (slot, weeks) => {
    const userId = rosterOwners.get(slot.rosterId)!.id;
    return weeks.reduce((total, week) => total + (getPlayedPoints(weeklyPoints, liveWeek, week, userId) ?? drawTeamScore(userId, week)), 0);
  };

  const winnersRules = toPlayRules(winnersBracket, pairing, getRoundPoints);
  const losersRules = losersBracket && toPlayRules(losersBracket, pairing, getRoundPoints);

  const titles = new Map<RosterId, number>();
  const losersBracketWins = new Map<RosterId, number>();
  for (let run = 0; run < runCount; run++) {
    countWinner(titles, simulateFinalWinner(winnersBracket, winnersRules));
    if (losersBracket && losersRules) countWinner(losersBracketWins, simulateFinalWinner(losersBracket, losersRules));
  }

  const seedOrder = winnersBracket.seats.isAllPlay ? winners.allPlayOrder : winners.realOrder;
  const toChance = (counts: Map<RosterId, number>, rosterId: RosterId) => (counts.get(rosterId) ?? 0) / runCount;
  const toCertainty = (rosterIds: Set<RosterId> | undefined, rosterId: RosterId) => Number(!!rosterIds?.has(rosterId));

  const odds = [...rosterOwners]
    .map(([rosterId, user]): PlayoffOdds => {
      const seed = seedOrder.indexOf(user.id) + 1;
      const losersBracketWinnerChance = toChance(losersBracketWins, rosterId);
      return {
        user,
        rosterId,
        playoffChance: toCertainty(winnersBracket.entrantRosterIds, rosterId),
        losersBracketChance: toCertainty(losersBracket?.entrantRosterIds, rosterId),
        byeChance: toCertainty(winnersBracket.byeRosterIds, rosterId),
        losersBracketByeChance: toCertainty(losersBracket?.byeRosterIds, rosterId),
        championChance: toChance(titles, rosterId),
        lastPlaceChance: losers?.kind === 'toiletBowl' ? losersBracketWinnerChance : 0,
        consolationWinnerChance: losers?.kind === 'consolation' ? losersBracketWinnerChance : 0,
        averageSeed: seed,
        mostLikelySeed: seed
      };
    })
    .sort(compareFinishes);
  return odds.some(hasUndecidedFinish) ? odds : [];
}

function compareFinishes(a: PlayoffOdds, b: PlayoffOdds): number {
  return (
    b.championChance - a.championChance ||
    b.playoffChance - a.playoffChance ||
    a.lastPlaceChance - b.lastPlaceChance ||
    b.consolationWinnerChance - a.consolationWinnerChance ||
    a.averageSeed - b.averageSeed
  );
}

function hasUndecidedFinish({ championChance, lastPlaceChance, consolationWinnerChance }: PlayoffOdds): boolean {
  const isUndecided = (chance: number) => chance > 0 && chance < 1;
  return [championChance, lastPlaceChance, consolationWinnerChance].some(isUndecided);
}

function toSimulatedBracket(inputs: PlayoffInputs): SimulatedBracket | null {
  const seats = getBracketSeats(inputs);
  if (!seats) return null;

  const specs = withInferredSources(inputs.specs);
  const lastRound = getLastRound(specs);
  const toEntrantRosterIds = (realRosterIds: Iterable<RosterId>) => new Set([...realRosterIds].map(rosterId => seats.toSlot(rosterId).rosterId));
  return {
    specs,
    seats,
    final: findFinal(specs),
    weeksByRound: new Map(specs.map(spec => [spec.round, getRoundWeeks(spec.round, lastRound, inputs.firstPlayoffWeek, inputs.roundType)])),
    lowerScoreAdvances: isLowerScoreAdvancing(inputs.kind),
    entrantRosterIds: toEntrantRosterIds(getSeedRosterIds(specs)),
    byeRosterIds: toEntrantRosterIds(getByeRosterIds(specs))
  };
}

function getPlayedPoints(weeklyPoints: WeeklyPoints, liveWeek: number | null, week: number, userId: UserId): number | undefined {
  return week === liveWeek ? undefined : weeklyPoints.get(week)?.get(userId);
}

function toPlayRules(bracket: SimulatedBracket, pairing: PlayoffPairing, getRoundPoints: GetRoundPoints): BracketPlayRules<BracketSlot> {
  return {
    pairing,
    toEntrant: bracket.seats.toSlot,
    getSeed: slot => (bracket.lowerScoreAdvances ? -slot.seed : slot.seed),
    isRecordedEntrant: (spec, slot) => !bracket.seats.isAllPlay && spec.recordedEntrants.includes(slot.rosterId),
    playMatch: (spec, entrants) => playMatch(bracket, spec, entrants, getRoundPoints)
  };
}

function simulateFinalWinner({ specs, final }: SimulatedBracket, rules: BracketPlayRules<BracketSlot>): RosterId | null {
  const finalOutcome = final && playBracket(specs, rules).get(final.id);
  return finalOutcome ? finalOutcome.winner.rosterId : null;
}

function playMatch(
  { seats, weeksByRound, lowerScoreAdvances }: SimulatedBracket,
  spec: BracketMatchSpec,
  entrants: Pair<BracketSlot>,
  getRoundPoints: GetRoundPoints
): MatchOutcome<BracketSlot> {
  const recordedWinnerIndex = seats.isAllPlay ? -1 : entrants.findIndex(slot => slot.rosterId === spec.recordedWinner);
  if (recordedWinnerIndex !== -1) return toOutcome(entrants, recordedWinnerIndex === 0);

  const weeks = weeksByRound.get(spec.round)!;
  const points: Pair<number> = [getRoundPoints(entrants[0], weeks), getRoundPoints(entrants[1], weeks)];
  return toOutcome(entrants, isFirstAdvancing(points, entrants[0].seed <= entrants[1].seed, lowerScoreAdvances));
}

function countWinner(counts: Map<RosterId, number>, rosterId: RosterId | null): void {
  if (rosterId !== null) counts.set(rosterId, (counts.get(rosterId) ?? 0) + 1);
}
