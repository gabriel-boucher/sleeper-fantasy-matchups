import { PLAYOFF_ODDS_RUN_COUNT } from '../../constants/playoffs';
import { BracketKind, BracketMode } from '../../domain/playoffs';
import { ScheduleSwap } from '../../domain/scheduleSwap';
import { getTeamName } from '../../domain/teams';
import { LosersBracketType, Season } from '../../types/models';
import { formatOrdinal } from '../../utils/format';

export const SCORE_FORECAST_HINT =
  'For the next few weeks, scores are built player by player around each team\'s best projected lineup: steadier for ' +
  'quarterbacks and kickers, swingier for receivers and defenses, with Questionable and Doubtful players sometimes sitting out. ' +
  'Beyond that, scores follow each team\'s scoring so far, with recent weeks counting more. ' +
  'Games in progress keep the points already scored.';

const ROUND_NAMES_FROM_LAST = ['Championship', 'Semifinals', 'Quarterfinals'];
const LOSERS_FINAL_NAMES: Record<LosersBracketType, string> = { toiletBowl: 'Toilet bowl', consolation: 'Consolation final' };
const CUSTOM_SETTINGS_LABEL = 'Custom settings';
const SIMULATION_HINT =
  `Estimated from ${PLAYOFF_ODDS_RUN_COUNT.toLocaleString()} simulated seasons. ${SCORE_FORECAST_HINT} ` +
  'The bracket is seeded by each team\'s average simulated finish.';

export const TO_BE_DECIDED = 'To be decided';

export const BRACKET_LABELS: Record<BracketKind, string> = {
  winners: 'Playoffs',
  toiletBowl: 'Toilet bowl',
  consolation: 'Consolation'
};

export const BRACKET_TROPHIES: Record<BracketKind, string> = {
  winners: '🏆',
  toiletBowl: '🚽',
  consolation: '🏅'
};

const SECTION_TITLES: Record<BracketMode, string> = {
  recorded: 'Playoffs',
  projected: 'Playoffs simulation',
  resimulated: 'Playoffs'
};

function getScheduleSwapLabel({ user, scheduleOwner }: ScheduleSwap): string {
  return `${getTeamName(user)} on ${getTeamName(scheduleOwner)}'s schedule`;
}

export function getPlayoffSectionTitle(mode: BracketMode, { isCustomized }: Season, scheduleSwap: ScheduleSwap | null): string {
  const qualifiers = [
    mode === 'resimulated' && isCustomized ? CUSTOM_SETTINGS_LABEL : null,
    scheduleSwap && getScheduleSwapLabel(scheduleSwap)
  ];
  return [SECTION_TITLES[mode], ...qualifiers.filter(qualifier => qualifier !== null)].join(' — ');
}

export function getPlayoffSectionHint(mode: BracketMode, season: Season, scheduleSwap: ScheduleSwap | null): string | undefined {
  const swapHint = scheduleSwap ? ` Standings use ${getScheduleSwapLabel(scheduleSwap)}.` : '';
  if (mode === 'resimulated') return getResimulatedHint(season.isCustomized) + swapHint;
  return mode === 'projected' ? getSimulationHint(season.lastRegularSeasonWeek, season.liveWeek) + swapHint : undefined;
}

function getResimulatedHint(isCustomized: boolean): string {
  return isCustomized
    ? 'Re-seeded from the standings under your custom league settings, with each game decided by the re-scored points.'
    : 'Re-seeded from the standings, with each game decided by the points scored.';
}

function getSimulationHint(lastRegularSeasonWeek: number, liveWeek: number | null): string {
  if (liveWeek === null) return SIMULATION_HINT;
  const weeksLeft = lastRegularSeasonWeek - liveWeek + 1;
  return `${SIMULATION_HINT} ${weeksLeft} regular-season ${weeksLeft === 1 ? 'week' : 'weeks'} left, including this one.`;
}

export function getRoundName(round: number, lastRound: number, kind: BracketKind): string {
  const fallbackName = `Round ${round}`;
  if (kind !== 'winners') return round === lastRound ? LOSERS_FINAL_NAMES[kind] : fallbackName;
  return ROUND_NAMES_FROM_LAST[lastRound - round] ?? fallbackName;
}

export function getPlaceLabel(place: number): string {
  return `${formatOrdinal(place)} place`;
}

export function getChampionTitle(kind: BracketKind, championPlace: number): string {
  if (kind === 'winners') return 'Champion';
  return kind === 'toiletBowl' ? 'Last place' : getPlaceLabel(championPlace);
}
