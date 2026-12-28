import { Series, SeriesKey } from '../../constants/weeklyChartSeries';
import { WeeklyScore } from '../../domain/weeklyMetrics';
import { getReadableAxisScale } from '../../utils/chartScale';

export const CHART_HEIGHT = 300;
export const CHART_MARGIN = { top: 12, right: 16, bottom: 24, left: 40 };
const Y_TICK_COUNT = 6;
const MIN_WEEK_LABEL_GAP = 28;

export interface WeeklyChartGeometry {
  plotWidth: number;
  plotHeight: number;
  plotRight: number;
  plotBottom: number;
  ticks: number[];
  lastIndex: number;
  getX: (index: number) => number;
  getY: (value: number) => number;
  getLinePath: (key: SeriesKey) => string;
  isWeekLabeled: (week: number, index: number) => boolean;
}

function getShownValues(scores: WeeklyScore[], shownSeries: Series[]): number[] {
  const shownValues = scores.flatMap(score => shownSeries.flatMap(series => score[series.key] ?? []));
  return shownValues.length > 0 ? shownValues : scores.map(score => score.team);
}

export function getWeeklyChartGeometry(scores: WeeklyScore[], shownSeries: Series[], width: number): WeeklyChartGeometry {
  const plotWidth = Math.max(width - CHART_MARGIN.left - CHART_MARGIN.right, 0);
  const plotHeight = CHART_HEIGHT - CHART_MARGIN.top - CHART_MARGIN.bottom;
  const plotBottom = CHART_MARGIN.top + plotHeight;

  const shownValues = getShownValues(scores, shownSeries);
  const { min, max, ticks } = getReadableAxisScale(Math.min(...shownValues), Math.max(...shownValues), Y_TICK_COUNT);

  const lastIndex = scores.length - 1;
  const firstWeek = scores[0].week;
  const lastWeek = scores[lastIndex].week;
  const weekSpan = lastWeek - firstWeek;

  const getX = (index: number) =>
    CHART_MARGIN.left + (weekSpan === 0 ? plotWidth / 2 : ((scores[index].week - firstWeek) * plotWidth) / weekSpan);
  const getY = (value: number) => plotBottom - ((value - min) / (max - min)) * plotHeight;

  const weekWidth = plotWidth / Math.max(weekSpan, 1);
  const weeksPerLabel = Math.max(1, Math.ceil(MIN_WEEK_LABEL_GAP / weekWidth));

  return {
    plotWidth,
    plotHeight,
    plotRight: CHART_MARGIN.left + plotWidth,
    plotBottom,
    ticks,
    lastIndex,
    getX,
    getY,
    getLinePath: key =>
      scores
        .flatMap((score, i) => {
          const value = score[key];
          if (value === null) return [];
          const isLineStart = i === 0 || scores[i - 1][key] === null;
          return [`${isLineStart ? 'M' : 'L'}${getX(i)},${getY(value)}`];
        })
        .join(' '),
    isWeekLabeled: (week, index) => {
      const isOnLabelStep = (week - firstWeek) % weeksPerLabel === 0;
      const isClearOfLastLabel = lastWeek - week >= weeksPerLabel;
      return index === lastIndex || (isOnLabelStep && isClearOfLastLabel);
    }
  };
}
