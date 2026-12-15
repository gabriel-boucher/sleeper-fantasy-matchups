import { getScoreboard } from '../api/espn/espnApi';
import { toEspnGames } from '../api/espn/espnMappers';
import { EspnGame } from '../api/espn/espnModels';
import { toEspnTeamCode } from '../api/espn/espnTeamCodes';
import { LEAGUE_DATA_CACHE_DURATION_MS } from '../constants/cache';
import { getRemainingGameShare, NO_GAME_LEFT } from '../domain/nflGameClock';
import { ByeWeekCheck, RemainingGameShare, Season } from '../types/models';
import { withExpiringCache } from '../utils/expiringCache';

const KEY_SEPARATOR = ':';

export function toNflWeekKey(nflSeason: string, week: number): string {
  return `${nflSeason}${KEY_SEPARATOR}${week}`;
}

async function fetchWeekGames(nflSeason: string, week: number): Promise<EspnGame[]> {
  return toEspnGames(await getScoreboard(nflSeason, week));
}

async function fetchByeWeekCheck(nflWeekKey: string): Promise<ByeWeekCheck> {
  const [nflSeason, week] = nflWeekKey.split(KEY_SEPARATOR);
  const games = await fetchWeekGames(nflSeason, Number(week));
  const playingTeamCodes = new Set(games.flatMap(game => game.teamCodes));
  const hasSchedule = playingTeamCodes.size > 0;
  return nflTeam => hasSchedule && !playingTeamCodes.has(toEspnTeamCode(nflTeam));
}

export async function loadRemainingGameShares({ nflSeason, liveWeek }: Season): Promise<RemainingGameShare | null> {
  if (liveWeek === null) return null;
  const games = await fetchWeekGames(nflSeason, liveWeek);
  const shareByTeamCode = new Map(games.flatMap(game => game.teamCodes.map(teamCode => [teamCode, getRemainingGameShare(game.clock)] as const)));
  return nflTeam => shareByTeamCode.get(toEspnTeamCode(nflTeam)) ?? NO_GAME_LEFT;
}

export const loadByeWeekCheck = withExpiringCache(fetchByeWeekCheck, LEAGUE_DATA_CACHE_DURATION_MS);
