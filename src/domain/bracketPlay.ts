import { CHAMPIONSHIP_PLACE } from '../constants/playoffs';
import { BracketMatchSpec, BracketSource, PlayoffPairing, RosterId } from '../types/models';
import { groupBy, partition } from '../utils/collections';

export type Pair<T> = [T, T];

export interface MatchOutcome<T> {
  winner: T;
  loser: T;
}

type FeedKind = 'winner' | 'loser';

export interface BracketPlayRules<T> {
  pairing: PlayoffPairing;
  toEntrant: (seedRosterId: RosterId) => T;
  getSeed: (entrant: T) => number;
  playMatch: (spec: BracketMatchSpec, entrants: Pair<T>) => MatchOutcome<T>;
}

const TEAMS_PER_MATCH = 2;

export function sortSpecsByRound(specs: BracketMatchSpec[]): BracketMatchSpec[] {
  return [...specs].sort((a, b) => a.round - b.round || a.id - b.id);
}

export function withInferredSources(specs: BracketMatchSpec[]): BracketMatchSpec[] {
  const specsByRound = sortSpecsByRound(specs);
  const claimedFeeds = new Set(specsByRound.flatMap(spec => spec.sources.flatMap(source => (source && source.kind !== 'seed' ? [toFeedKey(source.kind, source.matchId)] : []))));
  specsByRound
    .filter(spec => spec.recordedWinner !== null && isSeededAfter(specsByRound, spec.recordedWinner, spec.round))
    .forEach(spec => claimedFeeds.add(toFeedKey('winner', spec.id)));

  const claimNextFeed = (kind: FeedKind, round: number): BracketSource | null => {
    const feeder = specsByRound.find(spec => spec.round === round - 1 && spec.place === null && !claimedFeeds.has(toFeedKey(kind, spec.id)));
    if (!feeder) return null;
    claimedFeeds.add(toFeedKey(kind, feeder.id));
    return { kind, matchId: feeder.id };
  };

  return specsByRound.map(spec => {
    const kind: FeedKind = isOnChampionshipPath(spec) ? 'winner' : 'loser';
    const [first, second] = spec.sources;
    return { ...spec, sources: [first ?? claimNextFeed(kind, spec.round), second ?? claimNextFeed(kind, spec.round)] };
  });
}

export function isOnChampionshipPath({ place }: BracketMatchSpec): boolean {
  return place === null || place === CHAMPIONSHIP_PLACE;
}

function toFeedKey(kind: FeedKind, matchId: number): string {
  return `${kind}:${matchId}`;
}

function isSeededAfter(specsByRound: BracketMatchSpec[], rosterId: RosterId, round: number): boolean {
  return specsByRound.some(spec => spec.round > round && spec.sources.some(source => source?.kind === 'seed' && source.rosterId === rosterId));
}

export function getLastRound(specs: BracketMatchSpec[]): number {
  return Math.max(...specs.map(spec => spec.round));
}

export function findFinal(specs: BracketMatchSpec[]): BracketMatchSpec | undefined {
  const lastRound = getLastRound(specs);
  return specs.find(spec => spec.place === CHAMPIONSHIP_PLACE) ?? specs.find(spec => spec.round === lastRound);
}

export function isFirstAdvancing([pointsA, pointsB]: Pair<number>, isFirstSeededHigher: boolean, lowerScoreAdvances: boolean): boolean {
  const isFirstAhead = pointsA !== pointsB ? pointsA > pointsB : isFirstSeededHigher;
  return isFirstAhead !== lowerScoreAdvances;
}

export function toOutcome<T>([a, b]: Pair<T>, isFirstWinner: boolean): MatchOutcome<T> {
  return isFirstWinner ? { winner: a, loser: b } : { winner: b, loser: a };
}

export function playBracket<T>(specsInPlayOrder: BracketMatchSpec[], rules: BracketPlayRules<T>): Map<number, MatchOutcome<T>> {
  const outcomes = new Map<number, MatchOutcome<T>>();
  const resolveSource = (source: BracketSource | null): T | null => {
    if (!source) return null;
    if (source.kind === 'seed') return rules.toEntrant(source.rosterId);
    const outcome = outcomes.get(source.matchId);
    if (!outcome) return null;
    return source.kind === 'winner' ? outcome.winner : outcome.loser;
  };
  const play = (spec: BracketMatchSpec, [a = null, b = null]: (T | null)[]) => {
    if (a !== null && b !== null) outcomes.set(spec.id, rules.playMatch(spec, [a, b]));
  };

  if (rules.pairing === 'fixed') {
    specsInPlayOrder.forEach(spec => play(spec, spec.sources.map(resolveSource)));
    return outcomes;
  }

  const firstRound = Math.min(...specsInPlayOrder.map(spec => spec.round));
  groupByRound(specsInPlayOrder).forEach((roundSpecs, round) => {
    const [mainSpecs, placementSpecs] = partition(roundSpecs, isOnChampionshipPath);
    if (round === firstRound) {
      mainSpecs.forEach(spec => play(spec, spec.sources.map(resolveSource)));
    } else {
      const advancing = specsInPlayOrder
        .filter(spec => spec.round === round - 1 && isOnChampionshipPath(spec))
        .flatMap(spec => outcomes.get(spec.id)?.winner ?? []);
      getReseededEntrants(mainSpecs, advancing, rules, resolveSource).forEach((entrants, spec) => play(spec, entrants));
    }
    placementSpecs.forEach(spec => play(spec, spec.sources.map(resolveSource)));
  });

  return outcomes;
}

function getReseededEntrants<T>(
  mainSpecs: BracketMatchSpec[],
  advancing: T[],
  { getSeed }: BracketPlayRules<T>,
  resolveSource: (source: BracketSource | null) => T | null
): Map<BracketMatchSpec, T[]> {
  const placed = new Map(mainSpecs.map(spec => [spec, spec.sources.flatMap(source => (source?.kind === 'seed' ? resolveSource(source) ?? [] : []))]));
  const placedSeeds = new Set([...placed.values()].flat().map(getSeed));
  const waitingBestFirst = advancing.filter(entrant => !placedSeeds.has(getSeed(entrant))).sort((a, b) => getSeed(a) - getSeed(b));
  const getBestPlacedSeed = (spec: BracketMatchSpec) => Math.min(...placed.get(spec)!.map(getSeed));

  [...mainSpecs]
    .sort((a, b) => getBestPlacedSeed(a) - getBestPlacedSeed(b) || a.id - b.id)
    .forEach(spec => {
      const entrants = placed.get(spec)!;
      while (entrants.length < TEAMS_PER_MATCH && waitingBestFirst.length > 0) {
        entrants.push(entrants.length === 0 ? waitingBestFirst.shift()! : waitingBestFirst.pop()!);
      }
    });

  return placed;
}

function groupByRound(specs: BracketMatchSpec[]): Map<number, BracketMatchSpec[]> {
  return new Map([...groupBy(specs, spec => spec.round)].sort(([a], [b]) => a - b));
}
