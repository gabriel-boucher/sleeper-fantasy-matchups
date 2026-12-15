import {
  DEFAULT_SPREAD_RATIO,
  MAX_SPREAD_CALIBRATION,
  MIN_SPREAD_CALIBRATION,
  PLAY_CHANCE_BY_INJURY_STATUS,
  SPREAD_RATIO_BY_POSITION
} from '../constants/playerOutlook';
import { Matchup, PlayerDirectory, PlayerInfo } from '../types/models';
import { clamp, getAverage, sumBy } from '../utils/math';
import { drawNormal, Random } from '../utils/random';
import { getFilledStarters } from './lineup';

export const CERTAIN_TO_PLAY = 1;
const UNCALIBRATED = 1;

export interface PlayerOutlook {
  expectedPoints: number;
  playChance: number;
  logMean: number;
  logSpread: number;
}

interface OutlookOptions {
  expectedPoints: number;
  spreadRatio: number;
  playChance: number;
}

export function getPlayChance(player: PlayerInfo | undefined): number {
  const status = player?.injuryStatus;
  return status ? PLAY_CHANCE_BY_INJURY_STATUS[status] ?? CERTAIN_TO_PLAY : CERTAIN_TO_PLAY;
}

export function getSpreadRatio(player: PlayerInfo | undefined): number {
  const position = player?.positions.find(p => p in SPREAD_RATIO_BY_POSITION);
  return position ? SPREAD_RATIO_BY_POSITION[position] : DEFAULT_SPREAD_RATIO;
}

export function toPlayerOutlook({ expectedPoints, spreadRatio, playChance }: OutlookOptions): PlayerOutlook {
  const logVariance = Math.log(1 + spreadRatio ** 2);
  return { expectedPoints, playChance, logMean: -logVariance / 2, logSpread: Math.sqrt(logVariance) };
}

export function drawPlayerPoints({ expectedPoints, playChance, logMean, logSpread }: PlayerOutlook, random: Random): number {
  if (playChance < CERTAIN_TO_PLAY && random() >= playChance) return 0;
  return expectedPoints * Math.exp(drawNormal(random, logMean, logSpread));
}

export function getSpreadCalibration(finishedMatchups: Matchup[], players: PlayerDirectory | null): number {
  const samples = finishedMatchups.flatMap(({ team }) => {
    const projections = team.roster?.playerProjections;
    if (!team.roster || !projections || team.projectedPoints === null) return [];
    const predictedVariance = sumBy(getFilledStarters(team.roster.starters), id =>
      ((projections[id] ?? 0) * getSpreadRatio(players?.get(id))) ** 2
    );
    return [{ miss: team.points - team.projectedPoints, predictedVariance }];
  });
  const totalPredictedVariance = sumBy(samples, sample => sample.predictedVariance);
  if (totalPredictedVariance === 0) return UNCALIBRATED;

  const averageMiss = getAverage(samples.map(sample => sample.miss));
  const observedVariance = sumBy(samples, sample => (sample.miss - averageMiss) ** 2);
  return clamp(Math.sqrt(observedVariance / totalPredictedVariance), MIN_SPREAD_CALIBRATION, MAX_SPREAD_CALIBRATION);
}
