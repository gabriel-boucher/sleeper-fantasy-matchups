import { PLAYOFF_ODDS_RUN_COUNT } from '../../constants/playoffs';
import { PlayoffOdds } from '../../domain/playoffOdds';
import { BracketMode } from '../../domain/playoffs';
import { SCORE_FORECAST_HINT } from './playoffLabels';

export type OddsStage = 'regularSeason' | 'playoffs';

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

const CHAMPION: OddsOutcome = { label: 'Champion', getChance: odds => odds.championChance };
const LAST: OddsOutcome = { label: 'Last', getChance: odds => odds.lastPlaceChance };

const COLUMNS_BY_STAGE: Record<OddsStage, PlayoffOddsColumn[]> = {
  regularSeason: [
    {
      good: { label: 'Playoffs', getChance: odds => odds.playoffChance },
      bad: { label: 'Toilet bowl', getChance: odds => odds.toiletBowlChance },
      hint: 'Chance of finishing the regular season in a playoff spot, or in the toilet bowl'
    },
    {
      good: { label: 'Bye', getChance: odds => odds.byeChance },
      bad: { label: 'Toilet bye', getChance: odds => odds.toiletBowlByeChance },
      hint: 'Chance of a first-round bye in the playoffs, or in the toilet bowl'
    },
    {
      good: CHAMPION,
      bad: LAST,
      hint: 'Chance of winning the championship, or of finishing the regular season in last place'
    }
  ],
  playoffs: [
    {
      good: CHAMPION,
      bad: LAST,
      hint:
        `Chance of winning the championship, or of losing the toilet bowl, from ${PLAYOFF_ODDS_RUN_COUNT.toLocaleString()} ` +
        `simulations of the remaining playoff games. ${SCORE_FORECAST_HINT}`
    }
  ]
};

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

export function getShownColumns(odds: PlayoffOdds[], stage: OddsStage): PlayoffOddsColumn[] {
  return COLUMNS_BY_STAGE[stage].filter(({ good, bad }) => odds.some(teamOdds => good.getChance(teamOdds) > 0 || bad.getChance(teamOdds) > 0));
}
