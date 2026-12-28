import { BracketMatchSpec, PlayoffPairing, PlayoffRoundType, RosterId, Season, User } from '../types/models';
import { groupBy, range } from '../utils/collections';
import { Random } from '../utils/random';
import { findFinal, getLastRound, isFirstAdvancing, isOnChampionshipPath, playBracket, toOutcome } from './bracketPlay';
import { getByeRosterIds, getSeedRosterIds, sortRosterIdsByStandings } from './bracketSeeding';
import { getRoundWeeks, PlayoffSeeding } from './playoffs';
import { getProjectedBrackets } from './projectedBracket';
import { createTeamScoreDrawer, ForecastTeamScore } from './scoreForecast';
import { getStartingStandings, getWeekScorer, simulateStandings } from './simulatedStandings';

export interface PlayoffOdds {
  user: User;
  rosterId: RosterId;
  playoffChance: number;
  losersBracketChance: number;
  byeChance: number;
  losersBracketByeChance: number;
  championChance: number;
  lastPlaceChance: number;
  consolationWinnerChance: number;
  averageSeed: number;
  mostLikelySeed: number;
}

interface PlayoffOddsInputs {
  season: Season;
  seeding: PlayoffSeeding;
  forecastScore: ForecastTeamScore;
  runCount: number;
  random: Random;
}

interface Tally {
  playoffs: number;
  losersBrackets: number;
  byes: number;
  losersBracketByes: number;
  titles: number;
  lastPlaces: number;
  consolationWins: number;
  seedTotal: number;
  seedCounts: number[];
}

interface PlayoffFormat {
  firstPlayoffWeek: number;
  roundType: PlayoffRoundType;
  pairing: PlayoffPairing;
}

export function simulatePlayoffOdds({ season, seeding, forecastScore, runCount, random }: PlayoffOddsInputs): PlayoffOdds[] {
  const { rosterOwners, playoffTeamCount, upcomingMatchups, hasMedianGame, playoffRoundType, playoffPairing, losersBracketType, lastRegularSeasonWeek } = season;
  if (playoffTeamCount === null || runCount <= 0) return [];

  const rosterIds = [...rosterOwners.keys()];
  const drawTeamScore = createTeamScoreDrawer(forecastScore, random);
  const drawRosterScore = (rosterId: RosterId, week: number) => drawTeamScore(rosterOwners.get(rosterId)!.id, week);
  const playoffFormat: PlayoffFormat = { firstPlayoffWeek: lastRegularSeasonWeek + 1, roundType: playoffRoundType, pairing: playoffPairing };

  const startingStandings = getStartingStandings(season, seeding);
  const scoreWeek = getWeekScorer(seeding, hasMedianGame);
  const remainingWeeks = [...groupBy(upcomingMatchups, m => m.week).values()];
  const seedBrackets = getProjectedBrackets(range(1, rosterIds.length), playoffTeamCount, losersBracketType);
  const championshipPath = seedBrackets.winners.filter(isOnChampionshipPath);
  const consolationPath = losersBracketType === 'consolation' ? seedBrackets.losers.filter(isOnChampionshipPath) : [];
  const byeSeeds = getByeRosterIds(seedBrackets.winners);
  const losersBracketSeeds = new Set(getSeedRosterIds(seedBrackets.losers));
  const losersBracketByeSeeds = getByeRosterIds(seedBrackets.losers);
  const tallies = new Map(rosterIds.map(rosterId => [rosterId, createTally(rosterIds.length)]));

  for (let run = 0; run < runCount; run++) {
    const standings = simulateStandings(startingStandings, remainingWeeks, drawTeamScore, scoreWeek);
    const rosterIdsBestFirst = sortRosterIdsByStandings(rosterIds, rosterOwners, standings);
    const champion = simulateBracketWinner(championshipPath, rosterIdsBestFirst, playoffFormat, drawRosterScore);
    const consolationWinner = simulateBracketWinner(consolationPath, rosterIdsBestFirst, playoffFormat, drawRosterScore);

    rosterIdsBestFirst.forEach((rosterId, index) => {
      const tally = tallies.get(rosterId)!;
      const seed = index + 1;
      tally.seedCounts[index]++;
      tally.seedTotal += seed;
      if (seed <= playoffTeamCount) tally.playoffs++;
      if (byeSeeds.has(seed)) tally.byes++;
      if (losersBracketSeeds.has(seed)) tally.losersBrackets++;
      if (losersBracketByeSeeds.has(seed)) tally.losersBracketByes++;
      if (seed === rosterIds.length) tally.lastPlaces++;
      if (rosterId === champion) tally.titles++;
      if (rosterId === consolationWinner) tally.consolationWins++;
    });
  }

  return [...tallies]
    .map(([rosterId, tally]) => toPlayoffOdds(rosterId, rosterOwners.get(rosterId)!, tally, runCount))
    .sort((a, b) => a.averageSeed - b.averageSeed || b.playoffChance - a.playoffChance || b.championChance - a.championChance);
}

function createTally(teamCount: number): Tally {
  return {
    playoffs: 0,
    losersBrackets: 0,
    byes: 0,
    losersBracketByes: 0,
    titles: 0,
    lastPlaces: 0,
    consolationWins: 0,
    seedTotal: 0,
    seedCounts: new Array(teamCount).fill(0)
  };
}

function simulateBracketWinner(
  titlePath: BracketMatchSpec[],
  rosterIdsBestFirst: RosterId[],
  { firstPlayoffWeek, roundType, pairing }: PlayoffFormat,
  drawRosterScore: (rosterId: RosterId, week: number) => number
): RosterId | null {
  if (titlePath.length === 0) return null;
  const lastRound = getLastRound(titlePath);
  const drawRoundScore = (seed: number, weeks: number[]) =>
    weeks.reduce((total, week) => total + drawRosterScore(rosterIdsBestFirst[seed - 1], week), 0);

  const outcomes = playBracket(titlePath, {
    pairing,
    toEntrant: seed => seed,
    getSeed: seed => seed,
    isRecordedEntrant: () => false,
    playMatch: (spec, [seedA, seedB]) => {
      const weeks = getRoundWeeks(spec.round, lastRound, firstPlayoffWeek, roundType);
      const points: [number, number] = [drawRoundScore(seedA, weeks), drawRoundScore(seedB, weeks)];
      return toOutcome([seedA, seedB], isFirstAdvancing(points, seedA < seedB, false));
    }
  });

  const final = findFinal(titlePath);
  const winningSeed = final && outcomes.get(final.id)?.winner;
  return winningSeed ? rosterIdsBestFirst[winningSeed - 1] : null;
}

function toPlayoffOdds(rosterId: RosterId, user: User, tally: Tally, runCount: number): PlayoffOdds {
  const mostLikelySeedIndex = tally.seedCounts.indexOf(Math.max(...tally.seedCounts));
  return {
    user,
    rosterId,
    playoffChance: tally.playoffs / runCount,
    losersBracketChance: tally.losersBrackets / runCount,
    byeChance: tally.byes / runCount,
    losersBracketByeChance: tally.losersBracketByes / runCount,
    championChance: tally.titles / runCount,
    lastPlaceChance: tally.lastPlaces / runCount,
    consolationWinnerChance: tally.consolationWins / runCount,
    averageSeed: tally.seedTotal / runCount,
    mostLikelySeed: mostLikelySeedIndex + 1
  };
}
