export const SEASON_PHASES = ['regular', 'playoffs', 'combined'] as const;

export type SeasonPhase = typeof SEASON_PHASES[number];

export const DEFAULT_SEASON_PHASE: SeasonPhase = 'regular';

export const SEASON_PHASE_LABELS: Record<SeasonPhase, string> = {
  regular: 'Season',
  playoffs: 'Playoffs',
  combined: 'Combined'
};
