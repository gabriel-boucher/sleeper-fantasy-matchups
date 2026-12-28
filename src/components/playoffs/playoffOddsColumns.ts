import { PLAYOFF_ODDS_RUN_COUNT } from '../../constants/playoffs';
import { PlayoffOdds } from '../../domain/playoffOdds';
import { BracketMode } from '../../domain/playoffs';
import { LosersBracketType } from '../../types/models';
import { formatOrdinal } from '../../utils/format';
import { SCORE_FORECAST_HINT } from './playoffLabels';

export type OddsStage = 'regularSeason' | 'playoffs';

export interface OddsFormat {
  stage: OddsStage;
  losersBracketType: LosersBracketType;
  playoffFieldSize: number;
}

export interface OddsOutcome {
  label: string;
  getChance: (odds: PlayoffOdds) => number;
}

export interface PlayoffOddsColumn {
  good: OddsOutcome;
  bad: OddsOutcome;
  hint: string;
}

interface ColumnHeader {
  label: string;
  hint: string;
}

interface LosersBracketWording {
  label: string;
  byeLabel: string;
  name: string;
}

const CHAMPION: OddsOutcome = { label: 'Champion', getChance: odds => odds.championChance };
const LAST: OddsOutcome = { label: 'Last', getChance: odds => odds.lastPlaceChance };

const LOSERS_BRACKET_WORDINGS: Record<LosersBracketType, LosersBracketWording> = {
  toiletBowl: { label: 'Toilet bowl', byeLabel: 'Toilet bye', name: 'toilet bowl' },
  consolation: { label: 'Consolation', byeLabel: 'Consolation bye', name: 'consolation bracket' }
};

const LAST_PLACE_HINTS: Record<OddsStage, string> = {
  regularSeason: 'finishing the regular season in last place',
  playoffs: 'losing the toilet bowl'
};

const PLAYOFFS_STAGE_HINT =
  `, from ${PLAYOFF_ODDS_RUN_COUNT.toLocaleString()} simulations of the remaining playoff games. ${SCORE_FORECAST_HINT}`;

function getFinishColumn({ stage, losersBracketType, playoffFieldSize }: OddsFormat): PlayoffOddsColumn {
  const consolationPlace = formatOrdinal(playoffFieldSize + 1);
  const isConsolation = losersBracketType === 'consolation';
  const badHint = isConsolation ? `winning the consolation bracket to finish ${consolationPlace}` : LAST_PLACE_HINTS[stage];
  return {
    good: CHAMPION,
    bad: isConsolation ? { label: consolationPlace, getChance: odds => odds.consolationWinnerChance } : LAST,
    hint: `Chance of winning the championship, or of ${badHint}${stage === 'playoffs' ? PLAYOFFS_STAGE_HINT : ''}`
  };
}

function getQualifyingColumns(losersBracketType: LosersBracketType): PlayoffOddsColumn[] {
  const { label, byeLabel, name } = LOSERS_BRACKET_WORDINGS[losersBracketType];
  return [
    {
      good: { label: 'Playoffs', getChance: odds => odds.playoffChance },
      bad: { label, getChance: odds => odds.losersBracketChance },
      hint: `Chance of finishing the regular season in a playoff spot, or in the ${name}`
    },
    {
      good: { label: 'Bye', getChance: odds => odds.byeChance },
      bad: { label: byeLabel, getChance: odds => odds.losersBracketByeChance },
      hint: `Chance of a first-round bye in the playoffs, or in the ${name}`
    }
  ];
}

const SEED_HEADERS: Record<OddsStage, ColumnHeader> = {
  regularSeason: { label: 'Likely seed', hint: 'Most common final seed across the simulations' },
  playoffs: { label: 'Seed', hint: 'Seed going into the playoffs' }
};

export function getOddsStage(mode: BracketMode): OddsStage {
  return mode === 'projected' ? 'regularSeason' : 'playoffs';
}

export function getSeedHeader(stage: OddsStage): ColumnHeader {
  return SEED_HEADERS[stage];
}

export function getColumnLabel({ good, bad }: PlayoffOddsColumn): string {
  return `${good.label} / ${bad.label}`;
}

export function getShownColumns(odds: PlayoffOdds[], format: OddsFormat): PlayoffOddsColumn[] {
  const qualifyingColumns = format.stage === 'regularSeason' ? getQualifyingColumns(format.losersBracketType) : [];
  return [...qualifyingColumns, getFinishColumn(format)].filter(({ good, bad }) => odds.some(teamOdds => good.getChance(teamOdds) > 0 || bad.getChance(teamOdds) > 0));
}
