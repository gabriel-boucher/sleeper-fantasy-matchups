import { GameResult, Matchup, UserId, WeeklyInjuries } from '../types/models';
import { formatPoints, formatSignedTenths, formatTally } from '../utils/format';
import { getAverage, getMedian } from '../utils/math';
import { getInjuryLoss } from './injuries';
import { getResult, groupByWeek, hasAnyPoints } from './matchups';

export interface WeeklyScore {
  week: number;
  team: number;
  opponent: number;
  average: number;
  median: number;
}

export interface WeekContext {
  scores: number[];
  hasMedianGame: boolean;
  injuries: WeeklyInjuries | null;
}

export interface WeeklyMetric {
  label: string;
  format: (value: number) => string;
  valueOf: (matchup: Matchup, week: WeekContext) => number | null;
}

interface WeeklyMetricOptions extends Omit<WeekContext, 'scores'> {
  lastMedianGameWeek: number;
}

type ScoreComparison = (points: number, otherPoints: number) => boolean;

const isHigher: ScoreComparison = (points, otherPoints) => points > otherPoints;
const isEqual: ScoreComparison = (points, otherPoints) => points === otherPoints;
const OWN_SCORE_COUNT = 1;

function toCount(isCounted: boolean): number {
  return isCounted ? 1 : 0;
}

function pointsMetric(label: string, valueOf: WeeklyMetric['valueOf']): WeeklyMetric {
  return { label, format: formatPoints, valueOf };
}

function allPlayMetric(label: string, counts: ScoreComparison): WeeklyMetric {
  return {
    label,
    format: formatTally,
    valueOf: ({ team }, { scores }) => scores.filter(score => counts(team.points, score)).length
  };
}

function headToHeadMetric(label: string, result: GameResult, countsAgainstMedian: ScoreComparison): WeeklyMetric {
  return {
    label,
    format: formatTally,
    valueOf: (m, { scores, hasMedianGame }) => {
      const medianGameCount = hasMedianGame ? toCount(countsAgainstMedian(m.team.points, getMedian(scores))) : 0;
      return toCount(getResult(m) === result) + medianGameCount;
    }
  };
}

export const DEFAULT_WEEKLY_METRIC_KEY = 'allPlayWins';

export const WEEKLY_METRICS_BY_COLUMN_KEY: Record<string, WeeklyMetric> = {
  allPlayWins: allPlayMetric('All-Play Wins', isHigher),
  allPlayTies: {
    label: 'All-Play Ties',
    format: formatTally,
    valueOf: ({ team }, { scores }) => scores.filter(score => isEqual(team.points, score)).length - OWN_SCORE_COUNT
  },
  wins: headToHeadMetric('Wins', 'win', isHigher),
  ties: {
    label: 'Ties',
    format: formatTally,
    valueOf: m => toCount(getResult(m) === 'tie')
  },
  pointsFor: pointsMetric('Points For', m => m.team.points),
  projected: pointsMetric('Projected Points', m => m.team.projectedPoints),
  bench: pointsMetric('Bench Points', ({ team }) => (team.bestPoints === null ? null : team.bestPoints - team.points)),
  injuries: pointsMetric('Points Lost to Injuries', (m, { injuries }) => (injuries ? getInjuryLoss([m], injuries)?.pointsLost ?? null : null)),
  scheduleStrength: {
    label: 'Schedule Strength',
    format: formatSignedTenths,
    valueOf: ({ opponent }, { scores }) => (opponent ? opponent.points - getAverage(scores) : null)
  }
};

export function toCumulativeScores(scores: WeeklyScore[]): WeeklyScore[] {
  const totals = { team: 0, opponent: 0, average: 0, median: 0 };
  return scores.map(({ week, team, opponent, average, median }) => {
    totals.team += team;
    totals.opponent += opponent;
    totals.average += average;
    totals.median += median;
    return { week, ...totals };
  });
}

export function getWeeklyMetricScores(
  matchups: Matchup[],
  userId: UserId,
  metric: WeeklyMetric,
  { hasMedianGame, lastMedianGameWeek, injuries }: WeeklyMetricOptions
): WeeklyScore[] {
  return [...groupByWeek(matchups)]
    .flatMap(([week, weekMatchups]) => {
      const scores = weekMatchups.map(m => m.team.points);
      const own = weekMatchups.find(m => m.team.user.id === userId);
      if (!own || !hasAnyPoints(scores)) return [];

      const context = { scores, hasMedianGame: hasMedianGame && week <= lastMedianGameWeek, injuries };
      const ownOpponent = own.opponent;
      const opponentMatchup = ownOpponent && weekMatchups.find(m => m.team.user.id === ownOpponent.user.id);
      const leagueValues = weekMatchups.map(m => metric.valueOf(m, context)).filter((value): value is number => value !== null);
      const team = metric.valueOf(own, context);
      const opponent = opponentMatchup ? metric.valueOf(opponentMatchup, context) : null;
      if (team === null || opponent === null || leagueValues.length === 0) return [];

      return [{ week, team, opponent, average: getAverage(leagueValues), median: getMedian(leagueValues) }];
    })
    .sort((a, b) => a.week - b.week);
}
