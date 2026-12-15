export const SPREAD_RATIO_BY_POSITION: Record<string, number> = {
  QB: 0.4,
  RB: 0.6,
  WR: 0.7,
  TE: 0.75,
  K: 0.5,
  DEF: 0.8
};

export const DEFAULT_SPREAD_RATIO = 0.65;

export const PLAY_CHANCE_BY_INJURY_STATUS: Record<string, number> = {
  Questionable: 0.8,
  Doubtful: 0.2,
  Out: 0,
  IR: 0,
  PUP: 0,
  Sus: 0,
  NA: 0,
  COV: 0
};

export const MIN_SPREAD_CALIBRATION = 0.5;
export const MAX_SPREAD_CALIBRATION = 2;
