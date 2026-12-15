import { Matchup, UserId } from '../types/models';
import { groupBy } from '../utils/collections';
import { getEffectiveSampleSize, getWeightedAverage, getWeightedVariance, WeightedValue } from '../utils/math';

const PRIOR_WEEKS = 3;
const RECENCY_HALF_LIFE_WEEKS = 6;

export interface ScoringModel {
  mean: number;
  spread: number;
}

interface TeamSample {
  teamId: UserId;
  week: number;
  value: number;
}

function shrinkTowardLeague(teamValue: number, leagueValue: number, effectiveWeekCount: number): number {
  return (effectiveWeekCount * teamValue + PRIOR_WEEKS * leagueValue) / (effectiveWeekCount + PRIOR_WEEKS);
}

export function getTeamScoringModels(completedMatchups: Matchup[], teamIds: UserId[]): Map<UserId, ScoringModel> {
  return getShrunkTeamModels(completedMatchups.map(({ week, team }) => ({ teamId: team.user.id, week, value: team.points })), teamIds);
}

export function getProjectionMissModels(completedMatchups: Matchup[], teamIds: UserId[]): Map<UserId, ScoringModel> | null {
  const misses = completedMatchups.flatMap(({ week, team }): TeamSample[] =>
    team.projectedPoints === null ? [] : [{ teamId: team.user.id, week, value: team.points - team.projectedPoints }]
  );
  return misses.length === 0 ? null : getShrunkTeamModels(misses, teamIds);
}

function getShrunkTeamModels(samples: TeamSample[], teamIds: UserId[]): Map<UserId, ScoringModel> {
  const latestWeek = Math.max(...samples.map(sample => sample.week));
  const toWeighted = ({ week, value }: TeamSample): WeightedValue => ({ value, weight: getRecencyWeight(latestWeek - week) });
  const samplesByTeam = groupBy(samples, sample => sample.teamId);
  const leagueValues = samples.map(toWeighted);
  const leagueMean = getWeightedAverage(leagueValues);
  const leagueVariance = getWeightedVariance(leagueValues);

  return new Map(teamIds.map(teamId => {
    const values = (samplesByTeam.get(teamId) ?? []).map(toWeighted);
    if (values.length === 0) return [teamId, { mean: leagueMean, spread: Math.sqrt(leagueVariance) }];
    const effectiveWeekCount = getEffectiveSampleSize(values);
    return [teamId, {
      mean: shrinkTowardLeague(getWeightedAverage(values), leagueMean, effectiveWeekCount),
      spread: Math.sqrt(shrinkTowardLeague(getWeightedVariance(values), leagueVariance, effectiveWeekCount))
    }];
  }));
}

function getRecencyWeight(weeksAgo: number): number {
  return 0.5 ** (weeksAgo / RECENCY_HALF_LIFE_WEEKS);
}
