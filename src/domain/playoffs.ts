import { CHAMPIONSHIP_PLACE } from '../constants/playoffs';
import { BracketMatchSpec, BracketSource, LosersBracketType, PlayoffRoundType, RosterId, Season, User, UserId, WeeklyPoints } from '../types/models';
import { BracketLayout, getBracketLayout, RowSpan } from './bracketLayout';
import { findFinal, getLastRound, isFirstAdvancing, isOnChampionshipPath, Pair, sortSpecsByRound } from './bracketPlay';
import { getSeedRosterIds } from './bracketSeeding';
import { getPointsOverWeeks, hasPointsFromWeek } from './weeklyPoints';

export type PlayoffSeeding = 'real' | 'allPlay';

export type BracketKind = 'winners' | LosersBracketType;
export type BracketMode = 'recorded' | 'projected' | 'resimulated';

export interface PlayoffTeam {
  user: User;
  seed: number;
  realSeed: number | null;
  points: number | null;
}

export interface PlayoffMatch {
  id: number;
  place: number | null;
  bestPlaceAtStake: number | null;
  teams: [PlayoffTeam | null, PlayoffTeam | null];
  winnerIndex: 0 | 1 | null;
  isLive: boolean;
  rows: RowSpan | null;
}

export interface PlayoffBye {
  team: PlayoffTeam;
  round: number;
  row: number;
}

export interface PlayoffRound {
  round: number;
  weeks: number[];
  matches: PlayoffMatch[];
}

export interface FinalPlace {
  place: number;
  team: PlayoffTeam | null;
}

export interface PlayoffBracket {
  rounds: PlayoffRound[];
  finalStandings: FinalPlace[];
  byes: PlayoffBye[];
  rowCount: number;
  champion: PlayoffTeam | null;
  championPlace: number;
}

export interface PlayoffInputs {
  kind: BracketKind;
  seeding: PlayoffSeeding;
  specs: BracketMatchSpec[];
  seedOffset: number;
  weeklyPoints: WeeklyPoints;
  liveWeek: number | null;
  rosterOwners: Map<RosterId, User>;
  firstPlayoffWeek: number;
  roundType: PlayoffRoundType;
  realOrder: UserId[];
  allPlayOrder: UserId[];
}

type WinnerIndex = 0 | 1 | null;

export interface BracketSlot {
  rosterId: RosterId;
  seed: number;
}

export interface BracketSeats {
  toSlot: (realRosterId: RosterId) => BracketSlot;
  isAllPlay: boolean;
}

interface Seeding {
  realSeeds: RosterId[];
  seeds: RosterId[];
  isAllPlay: boolean;
}

interface ResolvedMatch {
  spec: BracketMatchSpec;
  weeks: number[];
  slots: Pair<BracketSlot | null>;
  points: Pair<number | null>;
  winnerIndex: WinnerIndex;
  isLive: boolean;
}

interface PlacesAtStake {
  winner: number;
  loser: number;
}

type TeamFactory = (slot: BracketSlot, points?: number | null) => PlayoffTeam;

export function canProjectPlayoffs({ playoffTeamCount, completedMatchups }: Season): boolean {
  return playoffTeamCount !== null && completedMatchups.length > 0;
}

export function hasPlayoffsStarted(completedWeeklyPoints: WeeklyPoints, liveWeek: number | null, firstPlayoffWeek: number): boolean {
  const isPlayoffWeekLive = liveWeek !== null && liveWeek >= firstPlayoffWeek;
  return isPlayoffWeekLive || hasPointsFromWeek(completedWeeklyPoints, firstPlayoffWeek);
}

export function buildPlayoffBracket(inputs: PlayoffInputs): PlayoffBracket | null {
  const seeding = getSeeding(inputs);
  if (!seeding) return null;

  const specs = sortSpecsByRound(inputs.specs);
  const lastRound = getLastRound(specs);
  const final = findFinal(specs);
  const layout = getBracketLayout(specs, final);
  const matches = resolveMatches(specs, lastRound, inputs, seeding);
  const toTeam: TeamFactory = (slot, points = null) => toPlayoffTeam(slot, points, seeding, inputs);
  const championSlot = final ? getWinner(matches.get(final.id)!) : null;

  return {
    rounds: groupIntoRounds([...matches.values()], layout, inputs, toTeam),
    byes: layout.byes.map(bye => ({ team: toTeam(getSeededSlot(bye.rosterId, seeding)), round: bye.round, row: bye.row })),
    rowCount: layout.rowCount,
    finalStandings: getFinalStandings([...matches.values()], inputs, toTeam),
    champion: championSlot && toTeam(championSlot),
    championPlace: getPlacesAtStake(CHAMPIONSHIP_PLACE, inputs).winner
  };
}

function getSeeding({ specs, seeding, seedOffset, rosterOwners, realOrder, allPlayOrder }: PlayoffInputs): Seeding | null {
  const rosterIdsByUserId = new Map([...rosterOwners].map(([rosterId, user]) => [user.id, rosterId]));
  const toRosterIds = (order: UserId[]) => order.flatMap(userId => rosterIdsByUserId.get(userId) ?? []);
  const bracketRosterIds = new Set(getSeedRosterIds(specs));
  const realSeeds = toRosterIds(realOrder).filter(rosterId => bracketRosterIds.has(rosterId));
  if (realSeeds.length === 0) return null;

  const allPlaySeeds = toRosterIds(allPlayOrder).slice(seedOffset, seedOffset + realSeeds.length);
  const isAllPlay = seeding === 'allPlay' && allPlaySeeds.length === realSeeds.length;
  return { realSeeds, seeds: isAllPlay ? allPlaySeeds : realSeeds, isAllPlay };
}

export function getBracketSeats(inputs: PlayoffInputs): BracketSeats | null {
  const seeding = getSeeding(inputs);
  return seeding && { toSlot: realRosterId => getSeededSlot(realRosterId, seeding), isAllPlay: seeding.isAllPlay };
}

function getSeededSlot(realRosterId: RosterId, { realSeeds, seeds }: Seeding): BracketSlot {
  const seed = realSeeds.indexOf(realRosterId) + 1;
  return { rosterId: seeds[seed - 1], seed };
}

function toPlayoffTeam(slot: BracketSlot, points: number | null, { realSeeds }: Seeding, { rosterOwners, seedOffset }: PlayoffInputs): PlayoffTeam {
  const realSeedIndex = realSeeds.indexOf(slot.rosterId);
  return {
    user: rosterOwners.get(slot.rosterId)!,
    seed: slot.seed + seedOffset,
    realSeed: realSeedIndex === -1 ? null : realSeedIndex + 1 + seedOffset,
    points
  };
}

function getRoundLength(round: number, lastRound: number, roundType: PlayoffRoundType): number {
  return roundType === 'two-week' || (roundType === 'two-week-final' && round === lastRound) ? 2 : 1;
}

export function isLowerScoreAdvancing(kind: BracketKind): boolean {
  return kind === 'toiletBowl';
}

function getPlacesAtStake(place: number, { kind, seedOffset, rosterOwners }: PlayoffInputs): PlacesAtStake {
  if (isLowerScoreAdvancing(kind)) return { winner: rosterOwners.size + 1 - place, loser: rosterOwners.size - place };
  return { winner: seedOffset + place, loser: seedOffset + place + 1 };
}

function getBestPlaceAtStake(spec: BracketMatchSpec, inputs: PlayoffInputs): number | null {
  if (spec.place === null || isOnChampionshipPath(spec)) return null;
  const { winner, loser } = getPlacesAtStake(spec.place, inputs);
  return Math.min(winner, loser);
}

export function getRoundWeeks(round: number, lastRound: number, firstPlayoffWeek: number, roundType: PlayoffRoundType): number[] {
  let start = firstPlayoffWeek;
  for (let r = 1; r < round; r++) start += getRoundLength(r, lastRound, roundType);
  return Array.from({ length: getRoundLength(round, lastRound, roundType) }, (_, i) => start + i);
}

function resolveMatches(specs: BracketMatchSpec[], lastRound: number, inputs: PlayoffInputs, seeding: Seeding): Map<number, ResolvedMatch> {
  const { firstPlayoffWeek, roundType, liveWeek, weeklyPoints, rosterOwners, kind } = inputs;
  const resolved = new Map<number, ResolvedMatch>();

  const resolveSource = (source: BracketSource | null): BracketSlot | null => {
    if (!source) return null;
    if (source.kind === 'seed') return getSeededSlot(source.rosterId, seeding);
    const feeder = resolved.get(source.matchId);
    if (!feeder) return null;
    return source.kind === 'winner' ? getWinner(feeder) : getLoser(feeder);
  };
  const getSlotPoints = (slot: BracketSlot | null, weeks: number[]) =>
    slot && getPointsOverWeeks(weeklyPoints, rosterOwners.get(slot.rosterId)!.id, weeks);

  specs.forEach(spec => {
    const weeks = getRoundWeeks(spec.round, lastRound, firstPlayoffWeek, roundType);
    const isLive = liveWeek !== null && weeks.includes(liveWeek);
    const slots: Pair<BracketSlot | null> = [resolveSource(spec.sources[0]), resolveSource(spec.sources[1])];
    const points: Pair<number | null> = [getSlotPoints(slots[0], weeks), getSlotPoints(slots[1], weeks)];
    const recordedWinner = seeding.isAllPlay ? null : spec.recordedWinner;
    const winnerIndex = isLive ? null : pickWinner(slots, points, recordedWinner, isLowerScoreAdvancing(kind));
    resolved.set(spec.id, { spec, weeks, slots, points, winnerIndex, isLive });
  });

  return resolved;
}

function pickWinner(slots: Pair<BracketSlot | null>, points: Pair<number | null>, recordedWinner: RosterId | null, lowerScoreAdvances: boolean): WinnerIndex {
  const [a, b] = slots;
  if (!a || !b) return null;
  if (recordedWinner === a.rosterId) return 0;
  if (recordedWinner === b.rosterId) return 1;

  const [pointsA, pointsB] = points;
  const isUnplayed = pointsA === null || pointsB === null || (pointsA === 0 && pointsB === 0);
  if (isUnplayed) return null;

  return isFirstAdvancing([pointsA, pointsB], a.seed <= b.seed, lowerScoreAdvances) ? 0 : 1;
}

function getWinner({ slots, winnerIndex }: ResolvedMatch): BracketSlot | null {
  return winnerIndex === null ? null : slots[winnerIndex];
}

function getLoser({ slots, winnerIndex }: ResolvedMatch): BracketSlot | null {
  return winnerIndex === null ? null : slots[1 - winnerIndex];
}

function groupIntoRounds(matches: ResolvedMatch[], layout: BracketLayout, inputs: PlayoffInputs, toTeam: TeamFactory): PlayoffRound[] {
  const rounds = new Map<number, PlayoffRound>();
  matches.forEach(match => {
    const { spec, weeks } = match;
    const round = rounds.get(spec.round) ?? { round: spec.round, weeks, matches: [] };
    round.matches.push(toPlayoffMatch(match, layout, inputs, toTeam));
    rounds.set(spec.round, round);
  });
  return [...rounds.values()].map(round => ({ ...round, matches: sortMainMatchesFirst(round.matches) }));
}

function toPlayoffMatch(
  { spec, slots, points, winnerIndex, isLive }: ResolvedMatch,
  layout: BracketLayout,
  inputs: PlayoffInputs,
  toTeam: TeamFactory
): PlayoffMatch {
  return {
    id: spec.id,
    place: spec.place,
    bestPlaceAtStake: getBestPlaceAtStake(spec, inputs),
    teams: [slots[0] && toTeam(slots[0], points[0]), slots[1] && toTeam(slots[1], points[1])],
    winnerIndex,
    isLive,
    rows: layout.rowsByMatchId.get(spec.id) ?? null
  };
}

function sortMainMatchesFirst(matches: PlayoffMatch[]): PlayoffMatch[] {
  const getRank = (match: PlayoffMatch) => (match.place === null || match.place === CHAMPIONSHIP_PLACE ? 0 : match.place);
  return [...matches].sort((a, b) => getRank(a) - getRank(b) || a.id - b.id);
}

function getFinalStandings(matches: ResolvedMatch[], inputs: PlayoffInputs, toTeam: TeamFactory): FinalPlace[] {
  return matches
    .flatMap(match => {
      const { place } = match.spec;
      if (place === null) return [];
      const places = getPlacesAtStake(place, inputs);
      const winner = getWinner(match);
      const loser = getLoser(match);
      return [
        { place: places.winner, team: winner && toTeam(winner) },
        { place: places.loser, team: loser && toTeam(loser) }
      ];
    })
    .sort((a, b) => a.place - b.place);
}
