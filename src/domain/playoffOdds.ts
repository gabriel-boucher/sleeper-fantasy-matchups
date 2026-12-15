import { BracketMatchSpec, PlayoffPairing, PlayoffRoundType, RosterId, Season, User } from '../types/models';
import { groupBy, range } from '../utils/collections';
import { Random } from '../utils/random';
import { findFinal, getLastRound, isFirstAdvancing, isOnChampionshipPath, playBracket, toOutcome } from './bracketPlay';
import { getByeRosterIds, getSeedRosterIds, sortRosterIdsByStandings } from './bracketSeeding';
import { getRoundWeeks, PlayoffSeeding } from './playoffs';
import { buildBracket } from './projectedBracket';
import { createTeamScoreDrawer, ForecastTeamScore } from './scoreForecast';
import { getStartingStandings, getWeekScorer, simulateStandings } from './simulatedStandings';

export interface PlayoffOdds {
  user: User;
  rosterId: RosterId;
  playoffChance: number;
  toiletBowlChance: number;
  byeChance: number;
  toiletBowlByeChance: number;
  championChance: number;
  lastPlaceChance: number;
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
  toiletBowls: number;
  byes: number;
  toiletBowlByes: number;
  titles: number;
  lastPlaces: number;
  seedTotal: number;
  seedCounts: number[];
}

interface PlayoffFormat {
  firstPlayoffWeek: number;
  roundType: PlayoffRoundType;
  pairing: PlayoffPairing;
}

interface ToiletBowlSeeds {
  all: Set<number>;
  byes: Set<number>;
}

export function simulatePlayoffOdds({ season, seeding, forecastScore, runCount, random }: PlayoffOddsInputs): PlayoffOdds[] {
  const { rosterOwners, playoffTeamCount, upcomingMatchups, hasMedianGame, playoffRoundType, playoffPairing, lastRegularSeasonWeek } = season;
  if (playoffTeamCount === null || runCount <= 0) return [];

  const rosterIds = [...rosterOwners.keys()];
  const drawTeamScore = createTeamScoreDrawer(forecastScore, random);
  const drawRosterScore = (rosterId: RosterId, week: number) => drawTeamScore(rosterOwners.get(rosterId)!.id, week);
  const playoffFormat: PlayoffFormat = { firstPlayoffWeek: lastRegularSeasonWeek + 1, roundType: playoffRoundType, pairing: playoffPairing };

  const startingStandings = getStartingStandings(season, seeding);
  const scoreWeek = getWeekScorer(seeding, hasMedianGame);
  const remainingWeeks = [...groupBy(upcomingMatchups, m => m.week).values()];
  const seedBracket = buildBracket(range(1, Math.min(playoffTeamCount, rosterIds.length)));
  const championshipPath = seedBracket.filter(isOnChampionshipPath);
  const byeSeeds = getByeRosterIds(seedBracket);
  const toiletBowlSeeds = getToiletBowlSeeds(rosterIds.length, playoffTeamCount);
  const tallies = new Map(rosterIds.map(rosterId => [rosterId, createTally(rosterIds.length)]));

  for (let run = 0; run < runCount; run++) {
    const standings = simulateStandings(startingStandings, remainingWeeks, drawTeamScore, scoreWeek);
    const rosterIdsBestFirst = sortRosterIdsByStandings(rosterIds, rosterOwners, standings);
    const champion = simulateChampion(championshipPath, rosterIdsBestFirst, playoffFormat, drawRosterScore);

    rosterIdsBestFirst.forEach((rosterId, index) => {
      const tally = tallies.get(rosterId)!;
      const seed = index + 1;
      tally.seedCounts[index]++;
      tally.seedTotal += seed;
      if (seed <= playoffTeamCount) tally.playoffs++;
      if (byeSeeds.has(seed)) tally.byes++;
      if (toiletBowlSeeds.all.has(seed)) tally.toiletBowls++;
      if (toiletBowlSeeds.byes.has(seed)) tally.toiletBowlByes++;
      if (seed === rosterIds.length) tally.lastPlaces++;
      if (rosterId === champion) tally.titles++;
    });
  }

  return [...tallies]
    .map(([rosterId, tally]) => toPlayoffOdds(rosterId, rosterOwners.get(rosterId)!, tally, runCount))
    .sort((a, b) => a.averageSeed - b.averageSeed || b.playoffChance - a.playoffChance || b.championChance - a.championChance);
}

function createTally(teamCount: number): Tally {
  return {
    playoffs: 0,
    toiletBowls: 0,
    byes: 0,
    toiletBowlByes: 0,
    titles: 0,
    lastPlaces: 0,
    seedTotal: 0,
    seedCounts: new Array(teamCount).fill(0)
  };
}

function getToiletBowlSeeds(teamCount: number, playoffTeamCount: number): ToiletBowlSeeds {
  const toiletBowlBracket = buildBracket(range(1, teamCount - playoffTeamCount));
  const toOverallSeeds = (toiletBowlSeeds: Iterable<number>) => new Set([...toiletBowlSeeds].map(seed => teamCount + 1 - seed));
  return {
    all: toOverallSeeds(getSeedRosterIds(toiletBowlBracket)),
    byes: toOverallSeeds(getByeRosterIds(toiletBowlBracket))
  };
}

function simulateChampion(
  championshipPath: BracketMatchSpec[],
  rosterIdsBestFirst: RosterId[],
  { firstPlayoffWeek, roundType, pairing }: PlayoffFormat,
  drawRosterScore: (rosterId: RosterId, week: number) => number
): RosterId | null {
  const lastRound = getLastRound(championshipPath);
  const drawRoundScore = (seed: number, weeks: number[]) =>
    weeks.reduce((total, week) => total + drawRosterScore(rosterIdsBestFirst[seed - 1], week), 0);

  const outcomes = playBracket(championshipPath, {
    pairing,
    toEntrant: seed => seed,
    getSeed: seed => seed,
    playMatch: (spec, [seedA, seedB]) => {
      const weeks = getRoundWeeks(spec.round, lastRound, firstPlayoffWeek, roundType);
      const points: [number, number] = [drawRoundScore(seedA, weeks), drawRoundScore(seedB, weeks)];
      return toOutcome([seedA, seedB], isFirstAdvancing(points, seedA < seedB, false));
    }
  });

  const final = findFinal(championshipPath);
  const championSeed = final && outcomes.get(final.id)?.winner;
  return championSeed ? rosterIdsBestFirst[championSeed - 1] : null;
}

function toPlayoffOdds(rosterId: RosterId, user: User, tally: Tally, runCount: number): PlayoffOdds {
  const mostLikelySeedIndex = tally.seedCounts.indexOf(Math.max(...tally.seedCounts));
  return {
    user,
    rosterId,
    playoffChance: tally.playoffs / runCount,
    toiletBowlChance: tally.toiletBowls / runCount,
    byeChance: tally.byes / runCount,
    toiletBowlByeChance: tally.toiletBowlByes / runCount,
    championChance: tally.titles / runCount,
    lastPlaceChance: tally.lastPlaces / runCount,
    averageSeed: tally.seedTotal / runCount,
    mostLikelySeed: mostLikelySeedIndex + 1
  };
}
